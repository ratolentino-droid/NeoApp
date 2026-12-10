import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {ActivityIndicator, Alert, AppState, BackHandler, FlatList, Pressable, StyleSheet, TextInput, View} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import {IconButton, StatusPill, Txt} from '../components/UI';
import {C} from '../theme';
import {loadSharedTenants} from '../services/sharedTenants';
import type {SharedTenant} from '../services/tenantMapping';
import {SharedTenantDetailScreen} from './SharedTenantDetailScreen';
import {ScannerScreen} from './ScannerScreen';
import {randomUUID} from 'expo-crypto';
import {submitMonthlyReading} from '../services/submitReading';
import {loadDailyReadings, submitDailyReading, type DailyEntry} from '../services/dailyReadings';
import type {ScannerMode} from '../types';

export function SharedTenantsScreen({readerId, onLogout}: {readerId: string; onLogout: () => void}) {
  const [records, setRecords] = useState<SharedTenant[]>([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'pending' | 'completed'>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<SharedTenant | null>(null);
  const [scanning, setScanning] = useState<ScannerMode | null>(null);
  const [draft, setDraft] = useState<{value: number; requestId: string; kind: ScannerMode} | null>(null);
  const [daily, setDaily] = useState<DailyEntry[]>([]);
  const [dailyLoading, setDailyLoading] = useState(false);
  const [dailyError, setDailyError] = useState('');
  const dailyGeneration = useRef(0);
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const generation = useRef(0);
  const refresh = useCallback(async () => {
    const request = ++generation.current;
    setLoading(true); setError('');
    try {
      const next = await loadSharedTenants();
      if (generation.current === request) setRecords(next);
    } catch (e) {
      if (generation.current === request) {
        setRecords([]);
        setError(e instanceof Error ? e.message : 'Unable to load records.');
      }
    } finally { if (generation.current === request) setLoading(false); }
  }, []);
  useEffect(() => { void refresh(); return () => { generation.current++; }; }, [refresh]);
  useEffect(() => {
    const listener = AppState.addEventListener('change', state => { if (state === 'active') void refresh(); });
    return () => listener.remove();
  }, [refresh]);
  const refreshDaily = useCallback(async (tenantId: string) => {
    const request = ++dailyGeneration.current;
    setDailyLoading(true); setDailyError(''); setDaily([]);
    try {
      const entries = await loadDailyReadings(tenantId);
      if (dailyGeneration.current === request) setDaily(entries);
    } catch (e) {
      if (dailyGeneration.current === request) setDailyError(e instanceof Error ? e.message : 'Unable to load daily readings.');
    } finally { if (dailyGeneration.current === request) setDailyLoading(false); }
  }, []);
  useEffect(() => {
    if (selected) void refreshDaily(selected.id);
    return () => { dailyGeneration.current++; };
  }, [selected?.id, refreshDaily]);
  useEffect(() => {
    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      if (savingRef.current) return true;
      if (scanning) { setScanning(null); return true; }
      if (selected) { setSelected(null); setDraft(null); return true; }
      return false;
    });
    return () => listener.remove();
  }, [scanning, selected]);
  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    return records.filter(record => (filter === 'all' || record.status === filter) && [record.name, record.meter, record.building, record.floor, record.unit]
      .some(value => value?.toLowerCase().includes(term)));
  }, [records, search, filter]);
  const format = (value: number | null) => value === null ? '—' : `${value.toLocaleString('en-US')} kWh`;
  const submit = async () => {
    if (!selected || !draft || savingRef.current) return;
    savingRef.current = true; setSaving(true);
    try {
      if (draft.kind === 'daily') {
        await submitDailyReading(selected, draft.value, draft.requestId);
        setDraft(null); await refreshDaily(selected.id);
        Alert.alert('Daily reading saved', 'The daily reading was saved to the shared database.');
      } else {
        await submitMonthlyReading(selected, draft.value, draft.requestId);
        setSelected(null); setDraft(null); await refresh();
        Alert.alert('Reading saved', 'The reading was saved to the shared database.');
      }
    } catch (e) { Alert.alert('Reading not confirmed', e instanceof Error ? e.message : 'Please retry the same draft.'); }
    finally { savingRef.current = false; setSaving(false); }
  };
  if (selected && scanning && selected.current !== null) return <ScannerScreen previousReading={selected.current} mode={scanning}
    onBack={()=>setScanning(null)} onReading={value=>{setDraft({value,requestId:randomUUID(),kind:scanning});setScanning(null);}}
    onError={message=>Alert.alert('Reading', message)}/>;
  if (selected) return <SharedTenantDetailScreen tenant={selected} draft={draft?.value ?? null} draftKind={draft?.kind ?? null} saving={saving}
    daily={daily} dailyLoading={dailyLoading} dailyError={dailyError} onRetryDaily={()=>{void refreshDaily(selected.id);}}
    onBack={()=>{setSelected(null);setDraft(null);}} onScan={()=>setScanning('monthly')} onDaily={()=>setScanning('daily')} onDiscard={()=>setDraft(null)} onSubmit={()=>{void submit();}}/>;
  return <View style={styles.root}>
    <View style={styles.header}>
      <View style={styles.headerTitle}>
        <View style={styles.bolt}><Ionicons name="flash" size={17} color={C.cyan}/></View>
        <View><Txt size={14} weight="700">{readerId}</Txt><Txt size={10} color={C.cyan} style={{marginTop:4}}>Shared tenant readings</Txt></View>
      </View>
      <View style={styles.actions}>
        <IconButton name="refresh-outline" accessibilityLabel="Refresh records" onPress={()=>{void refresh();}}/>
        <IconButton name="log-out-outline" accessibilityLabel="Sign out" onPress={onLogout}/>
      </View>
    </View>
    <View style={styles.search}><Ionicons name="search" color={C.faint} size={16}/>
      <TextInput accessibilityLabel="Search tenants" placeholder="Search by name or meter ID..." placeholderTextColor={C.faint} value={search} onChangeText={setSearch} style={styles.input}/>
    </View>
    <View style={styles.filters}>{(['all','pending','completed'] as const).map(value =>
      <Pressable key={value} onPress={()=>setFilter(value)} accessibilityRole="button" accessibilityState={{selected:filter===value}} style={[styles.tab,filter===value && styles.tabActive]}>
        <Txt size={12} weight="700" color={filter===value ? C.white : C.muted}>{value==='completed'?'Done':value==='pending'?'Pending':'All'}</Txt>
      </Pressable>)}</View>
    {!!error && <View style={styles.message}><Txt color={C.rose}>{error}</Txt><Pressable accessibilityRole="button" onPress={()=>{void refresh();}}><Txt color={C.cyan}>Try again</Txt></Pressable></View>}
    {loading && <ActivityIndicator color={C.cyan} style={{marginVertical:12}}/>}
    {!error && <FlatList data={visible} keyExtractor={item=>item.id} contentContainerStyle={styles.list}
      ListEmptyComponent={!loading ? <View style={{alignItems:'center',paddingTop:65,gap:8}}><Ionicons name="folder-open-outline" size={30} color={C.faint}/><Txt color={C.faint} size={12}>No matching subscribers found.</Txt></View> : undefined}
      renderItem={({item})=><Pressable accessibilityRole="button" accessibilityLabel={`Open ${item.name}`} onPress={()=>{setDraft(null);setSelected(item);}} style={({pressed})=>[styles.card,pressed && {borderColor:C.cyanBold,opacity:0.86}]}>
        <StatusPill status={item.status}/>
        <Txt size={14} weight="700">{item.name}</Txt>
        <View style={{flexDirection:'row',gap:5,alignItems:'center'}}><Ionicons name="barcode-outline" size={14} color={C.muted}/><Txt size={11} color={C.muted}>Meter: {item.meter ?? 'Not assigned'}</Txt></View>
        <Txt size={11} color={C.muted}>{item.building} · {item.floor} · {item.unit}</Txt>
        <View style={styles.readings}>
          <View><Txt size={10} color={C.muted}>Previous reading</Txt><Txt size={13} weight="700">{format(item.previous)}</Txt></View>
          <View><Txt size={10} color={C.muted}>Current reading</Txt><Txt size={13} weight="700" color={C.cyan}>{format(item.current)}</Txt></View>
        </View>
      </Pressable>}/>}
  </View>;
}

const styles = StyleSheet.create({
  root:{flex:1,paddingHorizontal:16,paddingTop:18},
  header:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginBottom:18},
  headerTitle:{flexDirection:'row',alignItems:'center',gap:10},
  bolt:{width:34,height:34,borderRadius:9,backgroundColor:'#164e6355',alignItems:'center',justifyContent:'center'},
  actions:{flexDirection:'row',gap:8},
  search:{flexDirection:'row',alignItems:'center',gap:9,backgroundColor:C.panel,borderColor:C.border,borderWidth:1,borderRadius:12,paddingHorizontal:12,height:43,marginBottom:16},
  input:{flex:1,color:C.white,fontSize:12,paddingVertical:6},
  filters:{flexDirection:'row',backgroundColor:C.base,borderRadius:9,padding:5,marginBottom:17},
  tab:{flex:1,padding:7,borderRadius:6,alignItems:'center'}, tabActive:{backgroundColor:'#0891b2'},
  list:{paddingBottom:35,gap:12}, card:{backgroundColor:C.panel,borderColor:C.border,borderWidth:1,borderRadius:14,padding:15,gap:9}, readings:{flexDirection:'row',justifyContent:'space-between',paddingTop:5,gap:12},
  message:{gap:10,marginVertical:12}
});
