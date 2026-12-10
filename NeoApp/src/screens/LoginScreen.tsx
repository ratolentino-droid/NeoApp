import React, {useState} from 'react';
import {KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import {LinearGradient} from 'expo-linear-gradient';
import {ActionButton, Txt} from '../components/UI';
import {C} from '../theme';

export function LoginScreen({onSignIn}: {onSignIn: (email: string, password: string) => Promise<void>}) {
  const [id, setId] = useState('');
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit() {
    if (busy) return;
    setBusy(true); setError('');
    try { await onSignIn(id.trim(), pin); setPin(''); }
    catch (e) { setError(e instanceof Error ? e.message : 'Unable to sign in.'); }
    finally { setBusy(false); }
  }

  return <KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios' ? 'padding' : undefined}>
    <ScrollView contentContainerStyle={styles.layout} keyboardShouldPersistTaps="handled">
      <View style={{alignItems:'center', marginTop:40}}>
        <LinearGradient colors={[C.cyanBold,C.blue]} style={styles.brandLogo}>
          <Ionicons name="flash" color={C.white} size={39}/>
        </LinearGradient>
        <Txt size={24} weight="800">ElectroRead <Txt size={24} weight="800" color={C.cyan}>PH</Txt></Txt>
        <Txt size={12} color={C.muted} style={{marginTop:6}}>Neo Field Companion</Txt>
      </View>
      <View style={{width:'100%', marginVertical:54, gap:15}}>
        <View>
          <Txt size={10} weight="700" color={C.muted} style={styles.label}>EMAIL</Txt>
          <View style={styles.inputWrap}>
            <Ionicons name="person-circle-outline" size={18} color={C.faint}/>
            <TextInput style={styles.input} value={id} onChangeText={setId} placeholder="Enter email"
              placeholderTextColor={C.faint} autoCapitalize="none" keyboardType="email-address" autoCorrect={false} accessibilityLabel="Email"/>
          </View>
        </View>
        <View>
          <Txt size={10} weight="700" color={C.muted} style={styles.label}>PASSWORD</Txt>
          <View style={styles.inputWrap}>
            <Ionicons name="lock-closed-outline" size={17} color={C.faint}/>
            <TextInput style={styles.input} value={pin} onChangeText={setPin} placeholder="Enter password"
              placeholderTextColor={C.faint} secureTextEntry accessibilityLabel="Password"/>
          </View>
        </View>
        {!!error && <Txt size={12} color={C.rose}>{error}</Txt>}
        <ActionButton label={busy ? 'Signing in...' : 'Sign In'} disabled={busy} onPress={()=>{void submit();}}/>
        <Txt size={10} color={C.faint} style={{textAlign:'center'}}>Use your Neo organization account.</Txt>
      </View>
      <View style={{alignItems:'center', marginTop:'auto', paddingTop:10}}>
        <Txt size={10} color={C.faint}>Powered by Webcast Technologies Inc.</Txt>
        <Txt size={10} color={C.faint} style={{marginTop:5}}>v1.1.1 • NCR</Txt>
      </View>
    </ScrollView>
  </KeyboardAvoidingView>;
}

const styles = StyleSheet.create({
  layout:{flexGrow:1, paddingHorizontal:24, paddingBottom:20, justifyContent:'space-between'},
  brandLogo:{width:80,height:80,borderRadius:20,alignItems:'center',justifyContent:'center',marginBottom:17},
  label:{letterSpacing:1.1,marginBottom:8},
  inputWrap:{backgroundColor:C.panel, borderWidth:1,borderColor:C.border, borderRadius:12,
    minHeight:49, flexDirection:'row',alignItems:'center',paddingHorizontal:12,gap:9},
  input:{color:C.text,fontSize:14,flex:1,paddingVertical:10}
});
