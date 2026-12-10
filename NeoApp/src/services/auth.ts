import {supabase} from './supabase';
import {mobileAccessAllowed} from './access';

export async function signInMobile(email: string, password: string): Promise<string> {
  const {data, error} = await supabase.auth.signInWithPassword({email: email.trim(), password});
  if (error || !data.user) throw new Error('Unable to sign in. Check your email and password.');
  try {
    const {data: member, error: memberError} = await supabase.from('neo_members')
      .select('organization_id, access_type, status, username').eq('id', data.user.id).maybeSingle();
    if (memberError) throw new Error('Unable to verify organization access. Please try again.');
    if (!member || member.status !== 'Active') throw new Error('No active organization membership. Contact your administrator.');
    if (!mobileAccessAllowed(member)) {
      throw new Error('This account does not have Mobile access. Contact your administrator.');
    }
    const {data: organization, error: orgError} = await supabase.from('neo_organizations')
      .select('id').eq('id', member.organization_id).maybeSingle();
    if (orgError || !organization) throw new Error('Unable to verify organization access. Contact your administrator.');
    return member.username || data.user.email || 'User';
  } catch (error) {
    await supabase.auth.signOut({scope: 'local'});
    throw error;
  }
}
