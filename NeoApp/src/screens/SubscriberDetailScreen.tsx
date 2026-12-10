import React from 'react';
import {Pressable, ScrollView, StyleSheet, View} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import {ActionButton, Panel, ReadingTile, StatusPill, Txt} from '../components/UI';
import {C} from '../theme';
import type {ReadingDraft, ScannerMode, Subscriber} from '../types';
import {ELECTRIC_RATE_PER_KWH, estimatedBill, formatKwh, formatPhp} from '../utils/format';

export function SubscriberDetailScreen({subscriber: sub, draft, onBack, onScan, onSubmit}: {
  subscriber: Subscriber; draft: ReadingDraft|null; onBack:()=>void;
  onScan:(mode:ScannerMode)=>void; onSubmit:()=>void;
}) {
  const isComplete=sub.status==='completed';
  const reading = isComplete ? sub.currentReading : draft?.subId===sub.id ? draft.reading : null;
  const date = isComplete ? sub.currentReadingDate : draft?.subId===sub.id ? draft.date : null;
  const hasReading=reading!==null && reading!==undefined;
  const previousCost=sub.prevConsumption * ELECTRIC_RATE_PER_KWH;

  return <ScrollView style={{flex:1}} contentContainerStyle={styles.root}>
    <View style={styles.topbar}>
      <Pressable onPress={onBack} accessibilityRole="button" accessibilityLabel="Back to subscriber list" style={styles.back}>
        <Ionicons name="chevron-back" size={16} color={C.muted}/><Txt size={12} color={C.muted}>Back to List</Txt>
      </Pressable>
      <View style={styles.route}><Txt size={10} color={C.muted}>{sub.routeCode}</Txt></View>
    </View>

    <Panel style={styles.profile}>
      <View style={{flex:1,gap:7}}>
        <StatusPill status={sub.status}/>
        <Txt size={18} weight="700">{sub.name}</Txt>
        <View style={styles.meter}><Ionicons name="pricetag-outline" size={12} color={C.muted}/>
          <Txt size={12} color={C.muted}>{sub.id}</Txt>
        </View>
      </View>
      <View style={styles.userAvatar}><Ionicons name="person-circle-outline" size={27} color={C.secondary}/></View>
    </Panel>

    <Panel style={styles.section}>
      <Txt size={12} weight="800" color={C.faint} style={styles.sectionHeading}>PREVIOUS BILLING RECORD</Txt>
      <View style={styles.row}>
        <ReadingTile label="Previous Reading" value={formatKwh(sub.prevReading)}/>
        <ReadingTile label="Reading Date" value={sub.prevDate}/>
      </View>
      <View style={[styles.previousCost,{marginTop:10}]}>
        <Txt size={10} color={C.muted}>Previous Month Charge (Est.)</Txt>
        <Txt size={15} weight="800" color={C.amber} style={{marginTop:6}}>{formatPhp(previousCost)}</Txt>
      </View>
    </Panel>

    <Panel style={[styles.section,styles.currentSection]}>
      <View style={styles.sectionTitle}>
        <Txt size={12} weight="800" color={C.cyan}>CURRENT READING INFORMATION</Txt>
        <Txt size={10} color={C.muted}>{date??'--'}</Txt>
      </View>
      {hasReading ? <>
        <View style={styles.row}>
          <ReadingTile tint="cyan" label="Current Reading" value={formatKwh(reading)}/>
          <ReadingTile tint="cyan" label="Net Consumption" value={formatKwh(reading-sub.prevReading)}/>
        </View>
        <View style={styles.bill}>
          <View style={{flex:1}}>
            <Txt size={10} color={C.green}>Estimated Bill Amount</Txt>
            <Txt size={19} weight="900" color={C.green} style={{marginTop:5}}>{formatPhp(estimatedBill(reading,sub.prevReading))}</Txt>
          </View>
          <View style={{alignItems:'flex-end'}}>
            <Txt size={9} color={C.muted}>Rate: ₱10.25/kWh</Txt>
            <Txt size={9} color={C.muted} style={{marginTop:4}}>Demo rate only</Txt>
          </View>
        </View>
      </> : <View style={styles.emptyReading}>
        <Ionicons name="camera-outline" color={C.faint} size={23}/>
        <Txt size={12} color={C.faint} style={{textAlign:'center'}}>No current reading captured yet for this cycle.</Txt>
      </View>}
    </Panel>

    <Panel style={styles.section}>
      <View style={styles.logsHeader}>
        <View>
          <Txt size={12} weight="800" color={C.secondary}>DAILY READINGS LOG</Txt>
          <Txt size={10} color={C.faint} style={{marginTop:4}}>Track and log sub-meter trends</Txt>
        </View>
        <Pressable onPress={()=>onScan('daily')} accessibilityRole="button" accessibilityLabel="Add daily record" style={styles.addRecord}>
          <Ionicons name="add" size={17} color={C.cyan}/><Txt color={C.cyan} weight="700" size={11}>Add Record</Txt>
        </Pressable>
      </View>
      {sub.dailyReadings.length===0 ? <View style={{alignItems:'center',paddingVertical:18,gap:7}}>
        <Ionicons name="calendar-outline" color={C.faint} size={19}/>
        <Txt color={C.faint} size={11}>No daily sub-meter logs recorded for this subscriber.</Txt>
      </View> : [...sub.dailyReadings].reverse().map((log,i)=>
        <View key={`${log.timestamp}-${i}`} style={styles.logEntry}>
          <View style={{flexDirection:'row',alignItems:'center',gap:9,flex:1}}>
            <View style={styles.logIcon}><Ionicons name="time-outline" size={13} color={C.cyan}/></View>
            <View style={{flex:1}}><Txt size={10} color={C.faint}>{log.timestamp}</Txt><Txt size={11} color={C.secondary} weight="600" style={{marginTop:4}}>Active Reading</Txt></View>
          </View>
          <Txt size={12} color={C.cyan} weight="800">{formatKwh(log.reading)}</Txt>
        </View>
      )}
    </Panel>

    <View style={{gap:5,marginTop:7, marginBottom:20}}>
      {!isComplete && !hasReading && <ActionButton label="Scan Electric Meter" icon="scan-outline" onPress={()=>onScan('monthly')}/>}
      {!isComplete && hasReading && <ActionButton label="Finalize & Submit Bill" kind="success" icon="checkmark-circle-outline" onPress={onSubmit}/>}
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
  emptyReading:{paddingVertical:24,alignItems:'center',gap:9},
  bill:{flexDirection:'row',alignItems:'center',backgroundColor:'#064e3b35',borderRadius:12,borderColor:'#10b98150',borderWidth:1,padding:12,marginTop:10},
  logsHeader:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:13},
  addRecord:{flexDirection:'row',gap:3,alignItems:'center',paddingVertical:8,paddingHorizontal:10,borderRadius:8,backgroundColor:'#06b6d41e'},
  logEntry:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',backgroundColor:C.base,borderWidth:1,borderColor:C.borderMuted,borderRadius:11,padding:11,marginBottom:9,gap:8},
  logIcon:{width:24,height:24,borderRadius:20,backgroundColor:C.panel,alignItems:'center',justifyContent:'center'}
});
