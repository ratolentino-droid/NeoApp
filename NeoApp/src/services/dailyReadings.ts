import {supabase} from './supabase';
import type {SharedTenant} from './tenantMapping';

export type DailyEntry = {request_id: string; reading: number; recorded_at: string};
export async function loadDailyReadings(tenantId: string): Promise<DailyEntry[]> {
  const {data, error} = await supabase.from('neo_daily_meter_readings')
    .select('request_id,reading,recorded_at').eq('tenant_id',tenantId).order('recorded_at',{ascending:false}).limit(100);
  if (error || !data) throw new Error('Unable to load daily readings.');
  return data.map(entry => {
    const reading = Number(entry.reading);
    if (!Number.isFinite(reading) || !entry.request_id || !entry.recorded_at) throw new Error('A daily reading is invalid.');
    return {request_id: entry.request_id, reading, recorded_at: entry.recorded_at};
  });
}
export async function submitDailyReading(tenant: SharedTenant, value: number, requestId: string): Promise<void> {
  if (!tenant.meterId || tenant.current === null || !Number.isSafeInteger(value) || value < tenant.current) throw new Error('A valid meter and reading are required.');
  const {data, error} = await supabase.rpc('neo_submit_daily_reading', {
    p_tenant:tenant.id,p_meter:tenant.meterId,p_expected_current:tenant.current,p_reading:value,p_request_id:requestId
  });
  if (error) {
    if (error.message.includes('Reading or meter changed')) throw new Error('The reading or meter changed in Neo Web. Return to the list and refresh before trying again.');
    throw new Error('Submission could not be confirmed. Retry this same draft; do not enter a new reading yet.');
  }
  if (!data || data.request_id !== requestId) throw new Error('Submission could not be confirmed. Retry this same draft.');
}
