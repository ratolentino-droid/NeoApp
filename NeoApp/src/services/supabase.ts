import {createClient} from '@supabase/supabase-js';

// Expo exposes EXPO_PUBLIC_ values in the app bundle. Only use the project's
// publishable/anon key here; never place a secret or service-role key in a client.
const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!url || !key) {
  throw new Error('Missing Supabase project configuration.');
}

// Sessions stay in memory; signing in is required after an app restart.
export const supabase = createClient(url, key, {
  auth: {persistSession: false, autoRefreshToken: true, detectSessionInUrl: false}
});
