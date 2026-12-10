import React, {useMemo, useState} from 'react';
import {FlatList, Pressable, StyleSheet, TextInput, View} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import {C} from '../theme';
import {IconButton, StatusPill, Txt} from '../components/UI';
import {formatKwh} from '../utils/format';
import type {Subscriber, SubscriberStatus} from '../types';

type Filter = 'all' | SubscriberStatus;

export function SubscriberListScreen({subscribers, readerId, onOpen, onLogout}: {
  subscribers: Subscriber[]; readerId: string; onOpen:(id:string)=>void; onLogout:()=>void;
}) {
  const [query,setQuery] = useState('');
  const [filter,setFilter] = useState<Filter>('all');
  const visible = useMemo(() => subscribers.filter(s =>
    (s.name.toLowerCase().includes(query.trim().toLowerCase()) || s.id.toLowerCase().includes(query.trim().toLowerCase())) &&
    (filter==='all' || s.status===filter)
  ),[query, filter, subscribers]);

  return <View style={styles.root}>
    <View style={styles.header}>
      <View style={styles.headerTitle}>
        <View style={styles.bolt}><Ionicons name="flash" size={17} color={C.cyan}/></View>
        <View><Txt size={14} weight="700">{readerId}</Txt><Txt size={10} color={C.cyan} style={{marginTop:4}}>NEO 3 Buildings</Txt></View>
      </View>
      <IconButton name="log-out-outline" accessibilityLabel="Log out" onPress={onLogout}/>
    </View>
    <View style={styles.searchWrap}>
      <Ionicons name="search" color={C.faint} size={16}/>
      <TextInput accessibilityLabel="Search subscribers" placeholder="Search by name or meter ID..."
        placeholderTextColor={C.faint} value={query} onChangeText={setQuery} style={styles.input}/>
    </View>
    <View style={styles.filters}>
      {(['all','pending','completed'] as const).map(f=>
        <Pressable key={f} onPress={()=>setFilter(f)} accessibilityRole="button"
          style={[styles.tab,filter===f && styles.tabActive]}>
          <Txt size={12} weight="700" color={filter===f ? C.white : C.muted}>{f==='completed'?'Done':f[0].toUpperCase()+f.slice(1)}</Txt>
        </Pressable>
      )}
    </View>
    <FlatList data={visible} keyExtractor={item=>item.id} contentContainerStyle={{paddingBottom:35,gap:12}}
      ListEmptyComponent={<View style={{alignItems:'center',paddingTop:65,gap:8}}>
        <Ionicons name="folder-open-outline" size={30} color={C.faint}/>
        <Txt color={C.faint} size={12}>No matching subscribers found.</Txt>
      </View>}
      renderItem={({item})=><Pressable accessibilityRole="button" onPress={()=>onOpen(item.id)}
        style={({pressed})=>[styles.card,pressed && {borderColor:C.cyanBold,opacity:0.86}]}>
        <View style={{flex:1,gap:9}}>
          <StatusPill status={item.status}/>
          <Txt size={14} weight="700">{item.name}</Txt>
          <View style={{flexDirection:'row',gap:5,alignItems:'center'}}>
            <Ionicons name="barcode-outline" size={14} color={C.muted}/>
            <Txt size={11} color={C.muted}>Meter: {item.id}</Txt>
          </View>
        </View>
        <View style={{alignItems:'flex-end',justifyContent:'space-between',gap:16}}>
          <Ionicons name="chevron-forward" size={15} color={C.faint}/>
          {item.status==='completed' && item.currentReading !== null && <View style={styles.currentTag}>
            <Txt size={10} color={C.secondary}>{formatKwh(item.currentReading)}</Txt>
          </View>}
        </View>
      </Pressable>}
    />
  </View>;
}

const styles=StyleSheet.create({
  root:{flex:1,paddingHorizontal:16,paddingTop:18},
  header:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginBottom:18},
  headerTitle:{flexDirection:'row',alignItems:'center',gap:10},
  bolt:{width:34,height:34,borderRadius:9,backgroundColor:'#164e6355',alignItems:'center',justifyContent:'center'},
  searchWrap:{flexDirection:'row',alignItems:'center',gap:9,backgroundColor:C.panel,borderColor:C.border,
    borderWidth:1,borderRadius:12,paddingHorizontal:12,height:43,marginBottom:16},
  input:{flex:1,color:C.white,fontSize:12,paddingVertical:6},
  filters:{flexDirection:'row',backgroundColor:C.base,borderRadius:9,padding:5,marginBottom:17},
  tab:{flex:1,padding:7,borderRadius:6,alignItems:'center'},tabActive:{backgroundColor:'#0891b2'},
  card:{backgroundColor:C.panel,borderColor:C.border,borderWidth:1,borderRadius:14,padding:15,flexDirection:'row',gap:8},
  currentTag:{backgroundColor:C.bg,paddingHorizontal:9,paddingVertical:7,borderRadius:7,borderWidth:1,borderColor:C.border}
});
