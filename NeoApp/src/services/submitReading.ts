import {supabase} from './supabase';
import type {SharedTenant} from './tenantMapping';

export async function submitMonthlyReading(tenant: SharedTenant, value: number, requestId: string): Promise<void> {
  if (!tenant.meterId || tenant.current === null || !Number.isSafeInteger(value) || value < tenant.current) {
    throw new Error('A valid meter and reading are required.');
  }
  const {data, error} = await supabase.rpc('neo_submit_monthly_reading', {
    p_tenant: tenant.id, p_meter: tenant.meterId, p_expected_previous: tenant.previous,
    p_expected_current: tenant.current, p_new_reading: value, p_request_id: requestId
  });
  if (error) {
    if (error.message.includes('Reading or meter changed')) throw new Error('The reading or meter changed in Neo Web. Return to the list and refresh before trying again.');
    throw new Error('Submission could not be confirmed. Retry this same draft; do not enter a new reading yet.');
  }
  if (!data || data.request_id !== requestId) throw new Error('Submission could not be confirmed. Retry this same draft.');
}
