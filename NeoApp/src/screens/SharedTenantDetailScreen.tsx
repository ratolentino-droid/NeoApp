import React from 'react';
import {Pressable, ScrollView, StyleSheet, View} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import {ActionButton, Panel, ReadingTile, StatusPill, Txt} from '../components/UI';
import {C} from '../theme';
import type {SharedTenant} from '../services/tenantMapping';
import type {DailyEntry} from '../services/dailyReadings';
import {estimateCurrentCharge} from '../utils/billingEstimate';
import {formatPhp} from '../utils/format';
import {MonthlyReadingHistory} from './MonthlyReadingHistory';

export function SharedTenantDetailScreen({tenant, draft, draftKind, saving, daily, dailyLoading, dailyError, onBack, onScan, onDaily, onRetryDaily, onDiscard, onSubmit}: {
  tenant: SharedTenant; draft: number | null; draftKind: 'monthly' | 'daily' | null; saving: boolean; daily: DailyEntry[]; dailyLoading: boolean; dailyError: string;
  onBack: () => void; onScan: () => void; onDaily: () => void; onRetryDaily: () => void; onDiscard: () => void; onSubmit: () => void;
}) {
  const reading = (value: number | null) => value === null ? '—' : `${value.toLocaleString('en-US')} kWh`;
  const consumption = tenant.previous !== null && tenant.current !== null ? tenant.current - tenant.previous : null;
  const estimatedCharge = estimateCurrentCharge(tenant.previous, tenant.current, tenant.ratePerKwh);
  return <ScrollView style={{flex:1}} contentContainerStyle={styles.root}>
    <View style={styles.topbar}>
      <Pressable onPress={onBack} disabled={saving} accessibilityRole="button" accessibilityLabel="Back to subscriber list" style={styles.back}>
        <Ionicons name="chevron-back" size={16} color={C.muted}/><Txt size={12} color={C.muted}>Back to List</Txt>
      </Pressable>
      <View style={styles.route}><Txt size={10} color={C.muted}>{tenant.building}</Txt></View>
    </View>
    <Panel style={styles.profile}>
      <View style={{flex:1,gap:7}}><StatusPill status={tenant.status}/><Txt size={18} weight="700">{tenant.name}</Txt>
        <View style={styles.meter}><Ionicons name="pricetag-outline" size={12} color={C.muted}/><Txt size={12} color={C.muted}>{tenant.meter ?? 'No meter assigned'}</Txt></View>
        <Txt size={11} color={C.muted}>{tenant.floor} · {tenant.unit}</Txt>
      </View>
      <View style={styles.userAvatar}><Ionicons name="person-circle-outline" size={27} color={C.secondary}/></View>
    </Panel>
    <Panel style={styles.section}>
      <Txt size={12} weight="800" color={C.faint} style={styles.sectionHeading}>PREVIOUS BILLING RECORD</Txt>
      <View style={styles.row}><ReadingTile label="Previous Reading" value={reading(tenant.previous)}/><ReadingTile label="Reading Date" value="Not available"/></View>
      <View style={[styles.previousCost,{marginTop:10}]}><Txt size={10} color={C.muted}>Previous Month Charge (Est.)</Txt><Txt size={12} color={C.muted} style={{marginTop:6}}>Not available</Txt></View>
    </Panel>
    <Panel style={[styles.section,styles.currentSection]}>
      <View style={styles.sectionTitle}><Txt size={12} weight="800" color={C.cyan}>CURRENT READING INFORMATION</Txt><Txt size={10} color={C.muted}>--</Txt></View>
      <View style={styles.row}><ReadingTile tint="cyan" label="Current Reading" value={reading(tenant.current)}/><ReadingTile tint="cyan" label="Net Consumption" value={consumption !== null && consumption < 0 ? 'Review required' : reading(consumption)}/></View>
      <View style={styles.bill}><View><Txt size={10} color={C.green}>Estimated charge · current rate</Txt>
        <Txt size={19} weight="900" color={C.green} style={{marginTop:5}}>{estimatedCharge === null ? 'Not available' : formatPhp(estimatedCharge)}</Txt>
        <Txt size={10} color={C.muted} style={{marginTop:4}}>{tenant.ratePerKwh === null ? 'No meter rate configured' : `Current rate: ₱${tenant.ratePerKwh.toLocaleString('en-US', {maximumFractionDigits:4})}/kWh`}</Txt>
        <Txt size={9} color={C.muted} style={{marginTop:4}}>Estimate only; excludes taxes and other charges.</Txt>
      </View></View>
    </Panel>
    <MonthlyReadingHistory tenantId={tenant.id} meterId={tenant.meterId} currentRate={tenant.ratePerKwh}/>
    <Panel style={styles.section}>
      <View style={styles.logsHeader}>
        <View><Txt size={12} weight="800" color={C.secondary}>DAILY READINGS LOG</Txt><Txt size={10} color={C.faint} style={{marginTop:4}}>Latest 100 records</Txt></View>
        {tenant.meter !== null && tenant.current !== null && <Pressable onPress={onDaily} disabled={saving || draft !== null} accessibilityRole="button" accessibilityLabel="Add daily record" style={styles.addRecord}>
          <Ionicons name="add" size={17} color={C.cyan}/><Txt color={C.cyan} weight="700" size={11}>Add Record</Txt>
        </Pressable>}
      </View>
      {dailyLoading ? <Txt size={11} color={C.muted}>Loading daily readings...</Txt> : dailyError ? <Pressable onPress={onRetryDaily} accessibilityRole="button"><Txt size={11} color={C.rose}>{dailyError} Tap to retry.</Txt></Pressable> : daily.length === 0 ? <View style={{alignItems:'center',paddingVertical:18,gap:7}}><Ionicons name="calendar-outline" size={19} color={C.faint}/><Txt size={11} color={C.faint}>No daily sub-meter logs recorded for this subscriber.</Txt></View> : daily.map(log=><View key={log.request_id} style={styles.logEntry}>
        <View style={{flexDirection:'row',alignItems:'center',gap:9,flex:1}}><View style={styles.logIcon}><Ionicons name="time-outline" size={13} color={C.cyan}/></View><View><Txt size={10} color={C.faint}>{new Date(log.recorded_at).toLocaleString()}</Txt><Txt size={11} color={C.secondary} style={{marginTop:4}}>Active Reading</Txt></View></View>
        <Txt size={12} weight="800" color={C.cyan}>{reading(log.reading)}</Txt>
      </View>)}
    </Panel>
    {draft !== null && <Panel style={styles.section}><Txt color={C.cyan} weight="700">{draftKind === 'daily' ? 'Daily reading' : 'Reading'} for review: {reading(draft)}</Txt><Txt size={11} color={C.muted} style={{marginTop:8}}>Not saved. Review before submitting.</Txt><Pressable onPress={onDiscard} disabled={saving} accessibilityRole="button" style={{paddingTop:10}}><Txt color={C.cyan}>Discard</Txt></Pressable></Panel>}
    <View style={{gap:5,marginTop:7,marginBottom:20}}>
      {draft !== null ? <ActionButton label={saving ? 'Saving...' : 'Save Reading'} kind="success" icon="checkmark-circle-outline" disabled={saving} onPress={onSubmit}/>
        : tenant.status === 'completed' ? <Txt size={11} color={C.muted}>Monthly reading saved.</Txt>
        : tenant.meter !== null && tenant.current !== null ? <ActionButton label="Scan Electric Meter" icon="scan-outline" onPress={onScan}/>
        : <Txt size={11} color={C.muted}>A meter and current reading are required before recording a new reading.</Txt>}
    </View>
  </ScrollView>;
}

const styles = StyleSheet.create({
  root:{paddingHorizontal:16,paddingTop:18,paddingBottom:20},
  topbar:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:15},
  back:{flexDirection:'row',alignItems:'center',gap:4,paddingVertical:4},
  route:{borderRadius:18,backgroundColor:C.panel,borderWidth:1,borderColor:C.border,paddingHorizontal:10,paddingVertical:5},
  profile:{flexDirection:'row',backgroundColor:C.panel,marginBottom:14},
  meter:{flexDirection:'row',alignItems:'center',gap:5},
  userAvatar:{width:41,height:41,backgroundColor:'#33415585',borderRadius:10,alignItems:'center',justifyContent:'center'},
  section:{marginBottom:14},sectionHeading:{letterSpacing:0.8,marginBottom:12},
  row:{flexDirection:'row',gap:10},
  previousCost:{backgroundColor:C.bg,padding:12,borderRadius:12,borderColor:C.borderMuted,borderWidth:1},
  currentSection:{backgroundColor:'#08334425',borderColor:'#22d3ee30'},
  sectionTitle:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:15,gap:6},
  bill:{flexDirection:'row',alignItems:'center',backgroundColor:'#064e3b35',borderRadius:12,borderColor:'#10b98150',borderWidth:1,padding:12,marginTop:10},
  logsHeader:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:13},
  addRecord:{flexDirection:'row',gap:3,alignItems:'center',paddingVertical:8,paddingHorizontal:10,borderRadius:8,backgroundColor:'#06b6d41e'},
  logEntry:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',backgroundColor:C.base,borderWidth:1,borderColor:C.borderMuted,borderRadius:11,padding:11,marginBottom:9,gap:8},
  logIcon:{width:24,height:24,borderRadius:20,backgroundColor:C.panel,alignItems:'center',justifyContent:'center'}
});
