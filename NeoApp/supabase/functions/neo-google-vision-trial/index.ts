// The user's JWT and RLS are checked before an image is sent to Google Vision.
const MAX_BODY_BYTES = 1_300_000;
const MAX_IMAGE_BYTES = 900_000;

function reply(status: number, message: string): Response {
  return Response.json({error: message}, {status});
}

async function readLimited(req: Request): Promise<string> {
  if (!req.body) throw new Error('missing body');
  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let length = 0;
  for (;;) {
    const {done, value} = await reader.read();
    if (done) break;
    length += value.length;
    if (length > MAX_BODY_BYTES) { await reader.cancel(); throw new Error('body too large'); }
    chunks.push(value);
  }
  const bytes = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
  return new TextDecoder().decode(bytes);
}

Deno.serve(async (req: Request) => {
  if (req.method !== 'POST') return reply(405, 'Method not allowed');
  const authorization = req.headers.get('authorization');
  if (!authorization?.startsWith('Bearer ')) return reply(401, 'Sign in required');
  const url = Deno.env.get('SUPABASE_URL');
  const key = Deno.env.get('SUPABASE_ANON_KEY');
  if (!url || !key) return reply(503, 'Service configuration unavailable');
  const headers = {Authorization: authorization, apikey: key};
  try {
    // Auth's user endpoint validates the session rather than trusting JWT metadata.
    const userResponse = await fetch(`${url}/auth/v1/user`, {headers});
    if (!userResponse.ok) return reply(401, 'Sign in required');
    const user = await userResponse.json();
    if (typeof user.id !== 'string' || !/^[0-9a-f-]{36}$/i.test(user.id)) return reply(401, 'Sign in required');
    const memberResponse = await fetch(`${url}/rest/v1/neo_members?select=status,access_type&id=eq.${user.id}`, {headers});
    if (!memberResponse.ok) return reply(403, 'Mobile access required');
    const members = await memberResponse.json();
    const member = Array.isArray(members) && members.length === 1 ? members[0] : null;
    if (!member || member.status !== 'Active' || !['mobile', 'web-mobile'].includes(member.access_type)) {
      return reply(403, 'Mobile access required');
    }

    // Disabled until billing and trial usage controls are configured deliberately.
    if (Deno.env.get('GOOGLE_VISION_TRIAL_ENABLED') !== 'true') return reply(503, 'Google Vision trial is disabled');
    const apiKey = Deno.env.get('GOOGLE_VISION_API_KEY');
    if (!apiKey) return reply(503, 'OCR service is not configured');
    let body: unknown;
    try { body = JSON.parse(await readLimited(req)); } catch { return reply(400, 'Invalid image request'); }
    const image = typeof body === 'object' && body !== null && 'imageBase64' in body ? body.imageBase64 : null;
    if (typeof image !== 'string' || image.length > 1_200_000 || !/^[A-Za-z0-9+/]+={0,2}$/.test(image) ||
        image.length % 4 !== 0 || Math.floor(image.length * 3 / 4) > MAX_IMAGE_BYTES || !image.startsWith('/9j/')) {
      return reply(400, 'Invalid or oversized JPEG');
    }
    const response = await fetch('https://vision.googleapis.com/v1/images:annotate', {
      method: 'POST', headers: {'x-goog-api-key': apiKey, 'content-type': 'application/json'},
      body: JSON.stringify({requests: [{image: {content: image}, features: [{type: 'TEXT_DETECTION'}]}]}),
      signal: AbortSignal.timeout(30_000),
    });
    if (!response.ok) return reply(502, 'OCR provider unavailable');
    const result = await response.json();
    if (!Array.isArray(result.responses) || result.responses.length !== 1 || result.responses[0]?.error) return reply(502, 'OCR provider failed');
    const page = result.responses[0];
    const detected = page?.fullTextAnnotation?.text ?? page?.textAnnotations?.[0]?.description ?? '';
    if (typeof detected !== 'string') return reply(502, 'OCR provider failed');
    const text = detected.slice(0, 2000);
    return Response.json({text});
  } catch {
    return reply(502, 'OCR service unavailable');
  }
});
