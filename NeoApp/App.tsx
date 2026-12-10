import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {ActivityIndicator, AppState, BackHandler, View} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {SafeAreaProvider, SafeAreaView} from 'react-native-safe-area-context';
import {StatusBar} from 'expo-status-bar';
import {LoginScreen} from './src/screens/LoginScreen';
import {SubscriberListScreen} from './src/screens/SubscriberListScreen';
import {SubscriberDetailScreen} from './src/screens/SubscriberDetailScreen';
import {ScannerScreen} from './src/screens/ScannerScreen';
import {NoticeModal, type Notice} from './src/components/UI';
import {SharedTenantsScreen} from './src/screens/SharedTenantsScreen';
import {signInMobile} from './src/services/auth';
import {supabase} from './src/services/supabase';
import {SEED_SUBSCRIBERS} from './src/data/seed';
import {C} from './src/theme';
import type {AppScreen, ReadingDraft, ScannerMode, Subscriber} from './src/types';
import {dateTime, shortDate} from './src/utils/format';

const STORAGE_KEY='electroread-demo-subscribers-v1';
// WARNING: AsyncStorage is unencrypted and suitable only for this sample-data prototype.
// NEVER store actual customer or authentication records here without an approved security design.

function ElectroReadApp() {
  const [screen,setScreen]=useState<AppScreen>('login');
  const [readerId,setReaderId]=useState('READER-2026');
  const [subscribers,setSubscribers]=useState<Subscriber[]>(SEED_SUBSCRIBERS);
  const [activeId,setActiveId]=useState<string|null>(null);
  const [draft,setDraft]=useState<ReadingDraft|null>(null);
  const [mode,setMode]=useState<ScannerMode>('monthly');
  const [notice,setNotice]=useState<Notice|null>(null);
  const [hydrated,setHydrated]=useState(false);
  const [connected,setConnected]=useState(false);

  useEffect(()=>{
    const update = (state: string | null | undefined) => state === 'active' ? supabase.auth.startAutoRefresh() : supabase.auth.stopAutoRefresh();
    update(AppState.currentState);
    const appState = AppState.addEventListener('change', update);
    const {data: {subscription}} = supabase.auth.onAuthStateChange(event=>{
      if(event === 'SIGNED_OUT') { setConnected(false); setScreen('login'); }
    });
    return ()=>{ appState.remove(); subscription.unsubscribe(); supabase.auth.stopAutoRefresh(); };
  },[]);

  useEffect(()=>{
    let valid=true;
    (async()=>{
      try {
        const saved=await AsyncStorage.getItem(STORAGE_KEY);
        if(saved){
          const parsed:unknown=JSON.parse(saved);
          if(Array.isArray(parsed) && parsed.every(s=>s && typeof s.id==='string' && typeof s.name==='string' && Array.isArray(s.dailyReadings))){
            if(valid) setSubscribers(parsed as Subscriber[]);
          }
        }
      } catch {/* Local demo storage corruption: fall back to seed data. */}
      finally {if(valid) setHydrated(true);}
    })();
    return ()=>{valid=false;};
  },[]);

  useEffect(()=>{
    if(hydrated) {void AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(subscribers)).catch(()=>{});}
  },[subscribers,hydrated]);

  const active=useMemo(()=>subscribers.find(s=>s.id===activeId)||null,[subscribers,activeId]);
  const dismiss=useCallback(()=>{
    const after=notice?.onClose;
    setNotice(null);
    after?.();
  },[notice]);

  const back=useCallback(()=>{
    if(notice){dismiss(); return true;}
    if(screen==='scanner'){setScreen('detail');return true;}
    if(screen==='detail'){setScreen('list');return true;}
    return false;
  },[notice,screen,dismiss]);
  useEffect(()=>{
    const sub=BackHandler.addEventListener('hardwareBackPress',back);
    return ()=>sub.remove();
  },[back]);

  async function signIn(email:string,password:string):Promise<void> {
    const username = await signInMobile(email,password);
    setReaderId(username);
    setConnected(true);
  }

  function openSubscriber(id:string){
    setActiveId(id);
    setDraft(curr=>curr?.subId===id ? curr : null);
    setScreen('detail');
  }

  function openScanner(scannerMode:ScannerMode){setMode(scannerMode); setScreen('scanner');}

  function readingCaptured(value:number){
    if(!active) return;
    setScreen('detail'); // Unmount camera immediately.
    if(mode==='daily'){
      setSubscribers(existing=>existing.map(s=>s.id!==active.id ? s : {
        ...s, dailyReadings:[...s.dailyReadings,{timestamp:dateTime(),reading:value}]
      }));
      setNotice({title:'Daily Log Added',kind:'success',message:`Daily sub-reading of ${value} kWh was recorded for ${active.name}.`});
    } else {
      setDraft({subId:active.id,reading:value,date:shortDate()});
      setNotice({title:'Reading Ready for Review',kind:'info',
        message:`Review the manually entered reading of ${value} kWh before submitting. OCR is not connected.`});
    }
  }

  function submitReading(){
    if(!active || !draft || active.id!==draft.subId || active.status==='completed') return;
    if(!Number.isSafeInteger(draft.reading) || draft.reading<active.prevReading){
      setNotice({title:'Invalid Reading',kind:'error',message:'The meter reading must be a valid number greater than or equal to the previous reading.'});
      return;
    }
    setSubscribers(existing=>existing.map(s=>s.id!==active.id ? s : {
      ...s, status:'completed' as const, currentReading:draft.reading, currentReadingDate:draft.date
    }));
    setDraft(null);
    setNotice({title:'Billing Completed (Local Demo)',kind:'success',
      message:`The reading for ${active.name} was saved on this device only. No backend submission occurred.`,
      onClose:()=>setScreen('list')});
  }

  return <SafeAreaView style={{flex:1,backgroundColor:C.bg}} edges={['top','bottom']}>
    <StatusBar style="light" />
    {!hydrated ? <View style={{flex:1,justifyContent:'center'}}><ActivityIndicator color={C.cyan}/></View> : <>
      {screen==='login' && !connected && <LoginScreen onSignIn={signIn}/>}
      {screen==='login' && connected && <SharedTenantsScreen readerId={readerId} onLogout={()=>{void supabase.auth.signOut({scope:'local'}).then(({error})=>{
          if(error) setNotice({title:'Sign out failed',kind:'error',message:'Please try again.'});
          else setConnected(false);
        });}}/>}
      {screen==='list' && <SubscriberListScreen subscribers={subscribers} readerId={readerId}
        onOpen={openSubscriber} onLogout={()=>{setScreen('login');setDraft(null);setActiveId(null);}}/>}
      {screen==='detail' && active && <SubscriberDetailScreen subscriber={active} draft={draft}
        onBack={()=>setScreen('list')} onScan={openScanner} onSubmit={submitReading}/>}
      {screen==='scanner' && active && <ScannerScreen previousReading={active.prevReading} mode={mode}
        onBack={()=>setScreen('detail')} onReading={readingCaptured}
        onError={message=>setNotice({title:'Invalid Reading',kind:'warning',message})}/>}
    </>}
    <NoticeModal notice={notice} onDismiss={dismiss}/>
  </SafeAreaView>;
}

export default function App(){
  return <SafeAreaProvider><ElectroReadApp/></SafeAreaProvider>;
}
