import {supabase} from './supabase';
import {mapSharedTenants, applyMonthlyCompletion, type BuildingRow, type UnitRow, type MeterRow, type TenantRow} from './tenantMapping';

// Fetch every page rather than silently truncating at the server's row limit.
async function readAll(table: string, columns: string): Promise<unknown[]> {
  const rows: unknown[] = [];
  const pageSize = 500;
  for (let offset = 0; ;) {
    const {data, error, count} = await supabase.from(table).select(columns, {count: 'exact'}).order('id').range(offset, offset + pageSize - 1);
    if (error) throw new Error(`Unable to load ${table}. Check your access or network connection.`);
    if (!data || count === null) throw new Error(`Unable to load ${table}.`);
    rows.push(...data);
    offset += data.length;
    if (offset >= count) return rows;
    if (!data.length) throw new Error(`${table} changed while loading; please refresh.`);
  }
}

async function readCompletedTenantIds(): Promise<string[]> {
  const ids: string[] = [];
  const pageSize = 500;
  for (let offset = 0; ;) {
    const {data, error, count} = await supabase.rpc('neo_completed_monthly_tenants', {}, {count:'exact'})
      .order('tenant_id').range(offset, offset + pageSize - 1);
    if (error || !data || count === null) throw new Error('Unable to load monthly reading status.');
    for (const row of data) {
      if (typeof row.tenant_id !== 'string') throw new Error('Invalid monthly reading status.');
      ids.push(row.tenant_id);
    }
    offset += data.length;
    if (offset >= count) return ids;
    if (!data.length) throw new Error('Monthly statuses changed while loading; please refresh.');
  }
}

export async function loadSharedTenants() {
  const {data: auth, error} = await supabase.auth.getUser();
  if (error || !auth.user) throw new Error('Your session has expired. Please sign in again.');
  const [buildings, units, meters, tenants, completed] = await Promise.all([
    readAll('buildings', 'id,building_name'),
    readAll('units', 'id,building_id,floor_label,unit_number'),
    readAll('electric_meters', 'id,building_id,meter_code,rate_per_kwh'),
    readAll('tenants', 'id,tenant_name,building_id,unit_id,electric_meter_id,current_reading,previous_reading'),
    readCompletedTenantIds()
  ]);
  return applyMonthlyCompletion(mapSharedTenants(tenants as TenantRow[], buildings as BuildingRow[], units as UnitRow[], meters as MeterRow[]), completed);
}
