import React, {useEffect, useState} from 'react';
import {View} from 'react-native';
import {Panel, Txt} from '../components/UI';
import {supabase} from '../services/supabase';
import {C} from '../theme';
import {formatPhp} from '../utils/format';

type Entry = {request_id:string; recorded_at:string; old_reading:number | string; new_reading:number | string; historical_rate_per_kwh:number | string | null; source:string};

export function MonthlyReadingHistory({tenantId, meterId, currentRate}: {tenantId:string; meterId:string | null; currentRate:number | null}) {
  const [state,setState] = useState<{loading:boolean; error:boolean; rows:Entry[]}>({loading:true,error:false,rows:[]});
  useEffect(() => {
    let active = true;
    if (!meterId) { setState({loading:false,error:false,rows:[]}); return () => {active=false;}; }
    setState({loading:true,error:false,rows:[]});
    void (async () => {
      const {data,error} = await supabase.from('neo_meter_readings')
        .select('request_id,recorded_at,old_reading,new_reading,historical_rate_per_kwh,source')
        .eq('tenant_id',tenantId).eq('meter_id',meterId).order('recorded_at',{ascending:false}).limit(12);
      if (active) setState({loading:false,error:!!error,rows:error ? [] : (data ?? []) as Entry[]});
    })().catch(() => {if(active) setState({loading:false,error:true,rows:[]});});
    return () => {active=false;};
  },[tenantId,meterId]);
  return <Panel style={{marginBottom:14}}>
    <Txt size={12} weight="800" color={C.secondary}>MONTHLY READING HISTORY</Txt>
    <Txt size={10} color={C.faint} style={{marginTop:4,marginBottom:10}}>Latest 12 records · includes simulated history</Txt>
    {state.loading ? <Txt size={11} color={C.muted}>Loading monthly readings...</Txt> :
      state.error ? <Txt size={11} color={C.rose}>Unable to load monthly readings. Reopen to retry.</Txt> :
      state.rows.length === 0 ? <Txt size={11} color={C.muted}>No monthly history available.</Txt> :
      state.rows.map(row => {
        const oldValue=Number(row.old_reading), newValue=Number(row.new_reading);
        const consumption=newValue-oldValue;
        const rawRate=row.historical_rate_per_kwh ?? currentRate;
        const rate=rawRate === null || rawRate === '' ? null : Number(rawRate);
        const valid=Number.isFinite(consumption) && consumption>=0;
        const cost=valid && rate !== null && Number.isFinite(rate) && rate>=0 ? consumption*rate : null;
        return <View key={row.request_id} style={{borderTopWidth:1,borderColor:C.borderMuted,paddingVertical:9,gap:4}}>
          <Txt size={11} weight="700" color={C.secondary}>{new Date(row.recorded_at).toLocaleDateString('en-PH',{month:'short',year:'numeric'})}</Txt>
          <Txt size={11} color={C.muted}>{oldValue.toLocaleString('en-US')} → {newValue.toLocaleString('en-US')} kWh · {valid ? consumption.toLocaleString('en-US') : '—'} kWh used</Txt>
          <Txt size={11} color={C.muted}>Rate: {rate === null ? '—' : `₱${rate.toLocaleString('en-US')}/kWh`} · Est. cost: {cost === null ? '—' : formatPhp(cost)}</Txt>
        </View>;
      })}
  </Panel>;
}
