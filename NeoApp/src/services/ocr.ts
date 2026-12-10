import {requireOptionalNativeModule} from 'expo';
import {FunctionsHttpError} from '@supabase/supabase-js';
import {manipulateAsync, SaveFormat} from 'expo-image-manipulator';
import {supabase} from './supabase';
import {parseMeterDisplayText} from './ocrParsing';

export interface OcrResult {
  value: string;
  confidence: number | null;
  provider: string;
  detectedText: string;
}

export interface MeterOcrProvider {
  recognize(imageUri: string): Promise<OcrResult>;
}

export class OcrRecognitionError extends Error {
  constructor(message: string, public readonly detectedText: string) {
    super(message);
    this.name = 'OcrRecognitionError';
  }
}

// Change this to 'on-device' or 'ocr-space' to select an earlier provider.
export const OCR_PROVIDER = 'ocr-space' as 'google-vision' | 'ocr-space' | 'on-device';

function readingFromText(text: string, provider: string): OcrResult {
  const value = parseMeterDisplayText(text);
  if (value === null) throw new OcrRecognitionError(
    text.trim() ? 'OCR found text but could not identify one reading.' : 'OCR found no text in the scan frame.',
    text.trim().slice(0, 200),
  );
  return {value, confidence: null, provider, detectedText: text.trim().slice(0, 200)};
}

const onDeviceProvider: MeterOcrProvider | null = requireOptionalNativeModule('ExpoOcrKit') ? {
  async recognize(imageUri) {
    const {recognizeText} = await import('expo-ocr-kit');
    const result = await recognizeText(imageUri);
    return readingFromText(result.text, 'on-device');
  }
} : null;

const onlineProvider: MeterOcrProvider = {
  async recognize(imageUri) {
    // Keep the upload bounded; preserve the original crop for review.
    const image = await manipulateAsync(imageUri, [{resize: {width: 1200}}], {
      compress: 0.9, format: SaveFormat.JPEG, base64: true,
    });
    const encoded = image.base64;
    if (!encoded || Math.floor(encoded.length * 3 / 4) > 900_000) {
      throw new OcrRecognitionError('The image is too large for the free OCR service. Try again.', '');
    }
    const functionName = OCR_PROVIDER === 'google-vision' ? 'neo-google-vision-trial' : 'neo-ocr-space-trial';
    const {data, error} = await supabase.functions.invoke(functionName, {
      body: {imageBase64: encoded},
    });
    if (error instanceof FunctionsHttpError) {
      try {
        const details = await error.context.json();
        if (details?.error === 'OCR service is not configured') {
          throw new OcrRecognitionError('OCR.space API key is not configured in this Supabase project.', '');
        }
        if (details?.error === 'Service configuration unavailable') {
          throw new OcrRecognitionError('Supabase OCR service configuration is unavailable.', '');
        }
      } catch (detailsError) {
        if (detailsError instanceof OcrRecognitionError) throw detailsError;
      }
    }
    if (error || typeof data?.text !== 'string') {
      throw new OcrRecognitionError('Online OCR is unavailable. Check your connection or enter the reading manually.', '');
    }
    return readingFromText(data.text, OCR_PROVIDER);
  }
};

export const meterOcrProvider = OCR_PROVIDER === 'on-device' ? onDeviceProvider : onlineProvider;

