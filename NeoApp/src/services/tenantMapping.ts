export type BuildingRow = {id: string; building_name: string};
export type UnitRow = {id: string; building_id: string; floor_label: string; unit_number: string};
export type MeterRow = {id: string; building_id: string; meter_code: string; rate_per_kwh: number | string | null};
export type TenantRow = {id: string; tenant_name: string; building_id: string; unit_id: string; electric_meter_id: string | null; current_reading: number | string | null; previous_reading: number | string | null};
export type SharedTenant = {id: string; name: string; building: string; floor: string; unit: string; meterId: string | null; meter: string | null; ratePerKwh: number | null; current: number | null; previous: number | null; status: 'pending' | 'completed'};

export function mapSharedTenants(tenants: TenantRow[], buildings: BuildingRow[], units: UnitRow[], meters: MeterRow[]): SharedTenant[] {
  const buildingMap = new Map(buildings.map(item => [item.id, item]));
  const unitMap = new Map(units.map(item => [item.id, item]));
  const meterMap = new Map(meters.map(item => [item.id, item]));
  return tenants.map(tenant => {
    const building = buildingMap.get(tenant.building_id);
    const unit = unitMap.get(tenant.unit_id);
    const meter = tenant.electric_meter_id ? meterMap.get(tenant.electric_meter_id) : null;
    if (!building || !unit || unit.building_id !== tenant.building_id ||
        (tenant.electric_meter_id && (!meter || meter.building_id !== tenant.building_id))) {
      throw new Error('A tenant has an invalid building, unit or meter assignment.');
    }
    const reading = (value: number | string | null): number | null => {
      if (value === null || value === '') return null;
      const parsed = Number(value);
      if (!Number.isFinite(parsed)) throw new Error('A tenant has an invalid meter reading.');
      return parsed;
    };
    return {id: tenant.id, name: tenant.tenant_name, building: building.building_name,
      floor: unit.floor_label, unit: unit.unit_number, meterId: tenant.electric_meter_id, meter: meter?.meter_code ?? null, ratePerKwh: reading(meter?.rate_per_kwh ?? null),
      current: reading(tenant.current_reading), previous: reading(tenant.previous_reading), status: 'pending' as const};
  });
}

export function applyMonthlyCompletion(tenants: SharedTenant[], completedIds: string[]): SharedTenant[] {
  const completed = new Set(completedIds);
  return tenants.map(tenant => ({...tenant, status: completed.has(tenant.id) ? 'completed' : 'pending'}));
}
