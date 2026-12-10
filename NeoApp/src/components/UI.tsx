import React from 'react';
import { Modal, Pressable, StyleProp, StyleSheet, Text, TextStyle, View, ViewStyle } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { C } from '../theme';
import type { SubscriberStatus } from '../types';

export function Txt({children, size = 13, color = C.text, weight = 'normal', style}: {
  children: React.ReactNode; size?: number; color?: string; weight?: TextStyle['fontWeight']; style?: StyleProp<TextStyle>;
}) {
  return <Text style={[{color, fontSize: size, fontWeight: weight, includeFontPadding: false}, style]}>{children}</Text>;
}

export function IconButton({name, onPress, accessibilityLabel}: {
  name: React.ComponentProps<typeof Ionicons>['name']; onPress: () => void; accessibilityLabel: string;
}) {
  return <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={accessibilityLabel}
    style={({pressed}) => [styles.iconBtn, pressed && {opacity: 0.7}]}>
    <Ionicons name={name} size={19} color={C.muted}/>
  </Pressable>;
}

export function ActionButton({label, onPress, kind = 'primary', icon, disabled = false, style}: {
  label: string; onPress: () => void; kind?: 'primary'|'success'|'secondary';
  icon?: React.ComponentProps<typeof Ionicons>['name']; disabled?: boolean; style?: StyleProp<ViewStyle>;
}) {
  const contents = <View style={styles.buttonContent}>
    {icon && <Ionicons name={icon} size={16} color={kind==='secondary' ? C.secondary : C.white}/>}
    <Txt weight="800" color={kind==='secondary' ? C.secondary : C.white} size={14}>{label}</Txt>
  </View>;
  return <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPress={onPress}
    style={({pressed}) => [styles.button, style, {opacity: disabled ? 0.45 : pressed ? 0.8 : 1}]}>
    {kind === 'primary' ?
      <LinearGradient colors={[C.cyanBold, C.blue]} start={{x:0, y:0}} end={{x:1, y:0}} style={styles.gradient}>{contents}</LinearGradient> :
      <View style={[styles.gradient, {backgroundColor: kind === 'success' ? '#059669' : C.panel}]}>{contents}</View>
    }
  </Pressable>;
}

export function Panel({children, style}: {children: React.ReactNode; style?: StyleProp<ViewStyle>}) {
  return <View style={[styles.panel, style]}>{children}</View>;
}

export function StatusPill({status}: {status: SubscriberStatus}) {
  const done = status === 'completed';
  return <View style={[styles.pill, {backgroundColor: done ? '#064e3b48' : '#78350f40', borderColor: done ? '#10b98155' : '#f59e0b55'}]}>
    <Txt color={done ? C.green : C.amber} size={10} weight="800">{status.toUpperCase()}</Txt>
  </View>;
}

export function ReadingTile({label, value, tint = 'neutral', style}: {
  label: string; value: string; tint?: 'neutral'|'cyan'|'green'; style?: StyleProp<ViewStyle>;
}) {
  const fg = tint === 'cyan' ? C.cyan : tint === 'green' ? C.green : C.muted;
  return <View style={[styles.tile, tint === 'cyan' && styles.tileCyan, tint === 'green' && styles.tileGreen, style]}>
    <Txt size={10} color={fg}>{label}</Txt>
    <Txt size={14} weight="700" style={{marginTop: 6}}>{value}</Txt>
  </View>;
}

export interface Notice {
  title: string; message: string; kind?: 'info'|'success'|'warning'|'error'; onClose?: () => void;
}

export function NoticeModal({notice, onDismiss}: {notice: Notice | null; onDismiss: () => void}) {
  const icon = notice?.kind === 'success' ? 'checkmark-circle' : notice?.kind === 'warning' ? 'warning' : notice?.kind === 'error' ? 'alert-circle' : 'information-circle';
  const color = notice?.kind === 'success' ? C.green : notice?.kind === 'warning' ? C.amber : notice?.kind === 'error' ? C.rose : C.cyan;
  return <Modal transparent visible={!!notice} animationType="fade" onRequestClose={onDismiss} statusBarTranslucent>
    <View style={styles.overlay}>
      <View style={styles.modal}>
        <View style={styles.modalSymbol}><Ionicons name={icon} size={35} color={color}/></View>
        <Txt size={18} weight="700" style={{textAlign:'center'}}>{notice?.title}</Txt>
        <Txt size={12} color={C.muted} style={{textAlign:'center', lineHeight:19, marginTop:10, marginBottom:24}}>{notice?.message}</Txt>
        <ActionButton kind="secondary" label="OK" onPress={onDismiss}/>
      </View>
    </View>
  </Modal>;
}

const styles = StyleSheet.create({
  iconBtn: {backgroundColor:C.panel, width:38, height:38, borderRadius:10, alignItems:'center', justifyContent:'center'},
  button: {width:'100%', overflow:'hidden', borderRadius:13, marginVertical:3},
  gradient: {minHeight:49, alignItems:'center', justifyContent:'center', paddingHorizontal:10},
  buttonContent:{flexDirection:'row', alignItems:'center', justifyContent:'center', gap:9},
  panel: {backgroundColor:C.panelDark, borderColor:C.borderMuted, borderWidth:1, borderRadius:18, padding:16},
  pill: {alignSelf:'flex-start', borderWidth:1, borderRadius:20, paddingHorizontal:9, paddingVertical:4},
  tile: {flex:1, backgroundColor:C.bg, borderWidth:1, borderColor:C.borderMuted, borderRadius:12, padding:12},
  tileCyan:{backgroundColor:'#0833445a', borderColor:'#06b6d455'},
  tileGreen:{backgroundColor:'#064e3b38', borderColor:'#10b98166'},
  overlay: {flex:1, backgroundColor:'#000000aa', alignItems:'center', justifyContent:'center', padding:24},
  modal: {width:'100%', maxWidth:330, padding:24, backgroundColor:C.bg, borderRadius:24, borderWidth:1, borderColor:C.borderMuted},
  modalSymbol: {height:62, width:62, borderRadius:40, backgroundColor:C.base, alignItems:'center', justifyContent:'center', alignSelf:'center', marginBottom:15}
});
