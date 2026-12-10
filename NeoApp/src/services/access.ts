export function mobileAccessAllowed(member: {status?: string; access_type?: string} | null): boolean {
  return member?.status === 'Active' && (member.access_type === 'mobile' || member.access_type === 'web-mobile');
}
