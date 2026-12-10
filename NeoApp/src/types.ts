export type SubscriberStatus = 'pending' | 'completed';
export type ScannerMode = 'monthly' | 'daily';
export type AppScreen = 'login' | 'list' | 'detail' | 'scanner';

export interface DailyReading {
  timestamp: string;
  reading: number;
}

export interface Subscriber {
  id: string;
  name: string;
  prevReading: number;
  prevDate: string;
  prevConsumption: number;
  status: SubscriberStatus;
  currentReading: number | null;
  currentReadingDate: string | null;
  sector: string;
  routeCode: string;
  dailyReadings: DailyReading[];
}

export interface ReadingDraft {
  subId: string;
  reading: number;
  date: string;
}
