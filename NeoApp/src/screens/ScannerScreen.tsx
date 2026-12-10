import React, {useEffect, useRef, useState} from 'react';
import {ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, TextInput, View} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import {CameraView, useCameraPermissions} from 'expo-camera';
import {manipulateAsync, SaveFormat} from 'expo-image-manipulator';
import {ActionButton, Txt} from '../components/UI';
import {meterOcrProvider, OCR_PROVIDER, OcrRecognitionError} from '../services/ocr';
import {C} from '../theme';
import {formatKwh,isValidMeterReading} from '../utils/format';
import type {ScannerMode} from '../types';

export function ScannerScreen({previousReading, mode, onBack, onReading, onError}: {
  previousReading:number; mode:ScannerMode; onBack:()=>void; onReading:(value:number)=>void; onError:(msg:string)=>void;
}) {
  const cameraRef=useRef<CameraView>(null);
  const [permission,requestPermission]=useCameraPermissions();
  const [cameraReady,setCameraReady]=useState(false);
  const [cameraFailed,setCameraFailed]=useState(false);
  const [manual,setManual]=useState('');
  const [phase,setPhase]=useState<'capture'|'capturing'|'scanning'|'review'>('capture');
  const [feedback,setFeedback]=useState('');
  const [ocrText,setOcrText]=useState<string|null>(null);
  const [cropPreview,setCropPreview]=useState<string | null>(null);
  const captureInFlight=useRef(false);
  const busy=phase==='capturing' || phase==='scanning';
  const canApply=phase==='review' && isValidMeterReading(manual,previousReading);
  const mounted=useRef(true);
  const [viewport,setViewport]=useState({width:0,height:0});
  const [area,setArea]=useState({x:0,y:0});
  const [frame,setFrame]=useState({x:0,y:0,width:0,height:0});

  useEffect(()=>{
    mounted.current=true;
    if(permission && !permission.granted && permission.canAskAgain) {void requestPermission().catch(()=>{});}
    return ()=>{mounted.current=false;};
  }, [permission, requestPermission]);

  const hasCamera=!!permission?.granted && !cameraFailed;
  const capture=async()=>{
    if(captureInFlight.current || busy || !hasCamera || !cameraReady || !cameraRef.current) return;
    captureInFlight.current=true;
    setCropPreview(null);
    setPhase('capturing');
    setManual('');
    setFeedback('');
    setOcrText(null);
    let stage: 'camera' | 'crop' | 'ocr' = 'camera';
    try {
      const picture=await cameraRef.current.takePictureAsync({quality:1});
      if(!picture?.uri) throw new Error('Camera did not return a photo.');
      if(!mounted.current) return;
      stage='crop';
      setPhase('scanning');
      if (!meterOcrProvider) {
        setFeedback('OCR is unavailable in this build. Enter the reading manually.');
        return;
      }
      if (!viewport.width || !viewport.height || !frame.width || !frame.height) throw new Error('Scan frame is not ready.');
      // Camera preview fills the screen; map its visible scan frame back to photo pixels.
      const scale=Math.max(viewport.width/picture.width,viewport.height/picture.height);
      const offsetX=(viewport.width-picture.width*scale)/2;
      const offsetY=(viewport.height-picture.height*scale)/2;
      const left=Math.max(0,Math.floor((area.x+frame.x-offsetX)/scale));
      const top=Math.max(0,Math.floor((area.y+frame.y-offsetY)/scale));
      const right=Math.min(picture.width,Math.ceil((area.x+frame.x+frame.width-offsetX)/scale));
      const bottom=Math.min(picture.height,Math.ceil((area.y+frame.y+frame.height-offsetY)/scale));
      if (right<=left || bottom<=top) throw new Error('Scan frame is outside the photo.');
      const cropped=await manipulateAsync(picture.uri,[{crop:{originX:left,originY:top,width:right-left,height:bottom-top}}],{compress:1,format:SaveFormat.JPEG});
      if (!mounted.current) return;
      setCropPreview(cropped.uri);
      stage='ocr';
      // Align only the large digits. Preserve the entire crop, including leading digits.
      const result=await meterOcrProvider.recognize(cropped.uri);
      const value=String(result.value).trim();
      if (!/^\d+$/.test(value)) {
        throw new OcrRecognitionError('No complete digit-only reading was detected.', '');
      }
      if(mounted.current) {
        setOcrText(result.detectedText || '(No text detected)');
        setManual(value);
        setFeedback(isValidMeterReading(value,previousReading)
          ? 'Scan successful. Review or edit the reading, then tap Apply.'
          : 'Reading detected. Check the digits; it must be at least the previous reading before applying.');
      }
    } catch (error) {
      if(mounted.current) {
        if(error instanceof OcrRecognitionError) {
          if (error.detectedText || error.message === 'OCR found no text in the scan frame.') {
            setOcrText(error.detectedText || '(No text detected)');
          }
          setFeedback(`${error.message} Enter the reading manually.`);
        } else {
          setFeedback(stage==='camera' ? 'Camera capture failed. Try capturing again.' :
            stage==='crop' ? 'Could not prepare the scan frame. Try again or enter the reading manually.' :
            'The OCR engine could not process the photo. Try again or enter the reading manually.');
        }
      }
    } finally {
      captureInFlight.current=false;
      if(mounted.current) setPhase(stage==='camera' ? 'capture' : 'review');
    }
  };

  const applyManual=()=>{
    if(phase!=='review' || busy) return;
    if(!isValidMeterReading(manual,previousReading)){
      onError(`Enter a valid whole-number reading greater than or equal to the previous reading (${formatKwh(previousReading)}).`);
      return;
    }
    onReading(Number(manual.trim().replace(/,/g,'')));
  };

  return <View style={styles.root} onLayout={e=>setViewport(e.nativeEvent.layout)}>
    {hasCamera ? <CameraView ref={cameraRef} style={StyleSheet.absoluteFill} facing="back" active
      onCameraReady={()=>setCameraReady(true)} onMountError={()=>setCameraFailed(true)}/> :
      <View style={styles.fallback}>
        <View style={styles.demoMeter}><Ionicons name="camera-outline" size={32} color={C.cyan}/></View>
        <Txt size={12} color={C.muted} style={{textAlign:'center',marginTop:16}}>
          Camera is unavailable or not permitted. Enable camera access to capture a reading.
        </Txt>
        {!permission?.granted && <Pressable onPress={()=>{void requestPermission().catch(()=>{});}}
          accessibilityRole="button" style={styles.permissionButton}><Txt size={12} color={C.cyan}>Grant Camera Permission</Txt></Pressable>}
      </View>
    }

    <View pointerEvents="none" style={styles.dimming}/>
    <Pressable onPress={onBack} disabled={busy} accessibilityRole="button" accessibilityLabel="Close scanner" style={styles.close}>
      <Ionicons name="arrow-back" size={23} color={C.white}/>
    </Pressable>
    <View style={styles.guide}>
      <View style={styles.ocrTag}><Txt color={C.cyan} size={10} weight="800">{meterOcrProvider ? OCR_PROVIDER === 'on-device' ? 'ON-DEVICE OCR · REVIEW REQUIRED' : OCR_PROVIDER === 'google-vision' ? 'GOOGLE VISION · PHOTO SENT ONLINE' : 'OCR.SPACE · PHOTO SENT ONLINE' : 'OCR NOT CONNECTED'}</Txt></View>
    </View>

    <View pointerEvents="none" style={styles.centerArea} onLayout={e=>setArea(e.nativeEvent.layout)}>
      <View style={styles.frame} onLayout={e=>setFrame(e.nativeEvent.layout)}>
        <View style={styles.readout}>
          <Txt color={C.white} size={12}>Fit LARGE digits only inside the box</Txt>
        </View>
      </View>
    </View>

    <View style={styles.bottom}>
      <Txt color={C.secondary} size={11} style={{textAlign:'center'}}>Previous reading: {formatKwh(previousReading)}</Txt>
      <ActionButton label={phase==='capturing'?'Capturing...':phase==='scanning'?'Scanning...':phase==='review'?'Retake Photo':'Capture Photo'} icon="scan-outline" disabled={busy || !hasCamera || !cameraReady} onPress={()=>{void capture();}}/>
      {busy && <View accessibilityLiveRegion="polite" style={styles.scanStatus}>
        <ActivityIndicator color={C.cyan}/>
        <Txt color={C.secondary} size={12}>{phase==='capturing'?'Capturing photo...':'Scanning meter reading...'}</Txt>
      </View>}
      {phase==='review' && cropPreview && <View style={styles.cropReview}>
        <Txt size={11} color={C.secondary}>Check the scanned image against the reading below.</Txt>
        <Image source={{uri:cropPreview}} style={styles.cropPreview} resizeMode="contain"
          accessibilityLabel="Cropped meter digits submitted to OCR"/>
      </View>}
      {phase==='review' && ocrText !== null && <View style={styles.ocrResult}>
        <Txt size={10} color={C.muted} weight="800">TEXT DETECTED BY OCR</Txt>
        <ScrollView style={styles.ocrResultText} nestedScrollEnabled><Txt size={12} color={C.secondary}>{ocrText}</Txt></ScrollView>
      </View>}
      {!!feedback && <View accessibilityLiveRegion="polite"><Txt size={12} color={C.secondary}>{feedback}</Txt></View>}
      {phase==='review' && <View style={styles.manualBox}>
        <Txt size={10} color={C.muted} weight="800" style={{marginBottom:10}}>MANUAL OVERRIDE INPUT (kWh)</Txt>
        <View style={styles.manualRow}>
          <TextInput value={manual} onChangeText={setManual} placeholder="e.g. 3250" placeholderTextColor={C.faint}
            keyboardType="number-pad" accessibilityLabel="Manual meter reading" style={styles.manualInput} editable={!busy}/>
          <Pressable onPress={applyManual} disabled={!canApply} accessibilityRole="button" accessibilityState={{disabled:!canApply}} style={[styles.apply,!canApply && {opacity:0.45}]}>
            <Txt color={C.secondary} size={12} weight="700">Apply</Txt>
          </Pressable>
        </View>
        {!!manual && !canApply && <Txt size={11} color={C.amber} style={{marginTop:8}}>Enter a positive whole-number reading at least {formatKwh(previousReading)}.</Txt>}
      </View>}
      <Txt color={C.faint} size={9} style={{textAlign:'center'}}>Mode: {mode==='daily'?'Daily record':'Monthly reading'} • {meterOcrProvider ? 'Review the reading before applying.' : 'OCR is not connected.'}</Txt>
    </View>
  </View>;
}

const styles=StyleSheet.create({
  root:{flex:1,backgroundColor:C.base},
  fallback:{...StyleSheet.absoluteFill,backgroundColor:C.bg,justifyContent:'center',alignItems:'center',paddingHorizontal:30},
  demoMeter:{padding:22,backgroundColor:C.base,borderWidth:1,borderColor:C.border,borderRadius:15},
  permissionButton:{padding:13,borderRadius:10,marginTop:15,backgroundColor:C.panel},
  dimming:{...StyleSheet.absoluteFill,backgroundColor:'#00000055'},
  close:{position:'absolute',top:15,left:16,zIndex:10,backgroundColor:'#0f172acc',padding:10,borderRadius:30},
  guide:{position:'absolute',left:25,right:25,top:38,alignItems:'center'},
  ocrTag:{paddingVertical:7,paddingHorizontal:12,borderRadius:20,borderWidth:1,borderColor:'#06b6d455',backgroundColor:'#000000aa'},
  centerArea:{flex:1,justifyContent:'center',paddingHorizontal:20},
  frame:{width:'100%',aspectRatio:4.5,borderWidth:2,borderColor:C.cyanBold,borderRadius:17,alignItems:'center',justifyContent:'center',backgroundColor:'transparent'},
  readout:{position:'absolute',top:-32,left:0,right:0,alignItems:'center'},
  digit:{width:45,height:62,backgroundColor:'#020617e3',borderRadius:8,borderWidth:1,borderColor:C.border,alignItems:'center',justifyContent:'center'},
  bottom:{paddingHorizontal:21,paddingBottom:19,gap:10},
  scanStatus:{flexDirection:'row',alignItems:'center',justifyContent:'center',gap:10,padding:8},
  cropReview:{gap:6},
  cropPreview:{width:'100%',height:64,backgroundColor:C.base,borderRadius:8},
  ocrResult:{backgroundColor:C.base,borderColor:C.border,borderWidth:1,borderRadius:9,padding:8,gap:4},
  ocrResultText:{maxHeight:65},
  manualBox:{backgroundColor:'#0f172ae6',borderColor:C.border,borderWidth:1,borderRadius:12,padding:12},
  manualRow:{flexDirection:'row',gap:7},
  manualInput:{flex:1,color:C.text,backgroundColor:C.base,borderRadius:9,borderWidth:1,borderColor:C.border,paddingHorizontal:12,paddingVertical:8,fontSize:13},
  apply:{borderRadius:9,backgroundColor:C.panel,paddingHorizontal:19,alignItems:'center',justifyContent:'center'}
});
