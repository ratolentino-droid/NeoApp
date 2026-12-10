import type { Subscriber } from '../types';

// Reference-only sample data copied from the HTML prototype.
// Production MUST load authorized records from a backend rather than ship subscriber PII in app bundles.
export const SEED_SUBSCRIBERS: Subscriber[] = [
  {
    id: 'MTR-2026-90812', name: 'Maria Consolacion Santos', prevReading: 3124,
    prevDate: 'May 12, 2026', prevConsumption: 312, status: 'pending',
    currentReading: null, currentReadingDate: null, sector: 'Laguna Sector 3A', routeCode: 'Sector A-12',
    dailyReadings: [
      {timestamp: 'Jun 12, 2026, 08:30 AM', reading: 3132},
      {timestamp: 'Jun 13, 2026, 09:15 AM', reading: 3141},
      {timestamp: 'Jun 14, 2026, 08:00 AM', reading: 3150},
    ]
  },
  {
    id: 'MTR-2026-10482', name: "Juanito 'Cardo' Dalisay", prevReading: 4890,
    prevDate: 'May 10, 2026', prevConsumption: 420, status: 'pending',
    currentReading: null, currentReadingDate: null, sector: 'Laguna Sector 3A', routeCode: 'Sector B-04',
    dailyReadings: [{timestamp: 'Jun 14, 2026, 10:10 AM', reading: 4905}]
  },
  {
    id: 'MTR-2026-77812', name: 'Antonio Luna Villa-Real', prevReading: 12540,
    prevDate: 'May 11, 2026', prevConsumption: 580, status: 'completed',
    currentReading: 12890, currentReadingDate: 'Jun 11, 2026', sector: 'Laguna Sector 3A', routeCode: 'Sector A-12',
    dailyReadings: [
      {timestamp: 'Jun 09, 2026, 08:30 AM', reading: 12620},
      {timestamp: 'Jun 10, 2026, 08:45 AM', reading: 12645},
    ]
  },
  {
    id: 'MTR-2026-44219', name: 'Catriona Elisa Gray', prevReading: 8210,
    prevDate: 'May 12, 2026', prevConsumption: 245, status: 'pending',
    currentReading: null, currentReadingDate: null, sector: 'Laguna Sector 3A', routeCode: 'Sector C-10',
    dailyReadings: []
  },
  {
    id: 'MTR-2026-55610', name: 'Manuel Quezon Macapagal', prevReading: 5120,
    prevDate: 'May 12, 2026', prevConsumption: 198, status: 'completed',
    currentReading: 5312, currentReadingDate: 'Jun 11, 2026', sector: 'Laguna Sector 3A', routeCode: 'Sector B-04',
    dailyReadings: [{timestamp: 'Jun 10, 2026, 07:15 AM', reading: 5210}]
  }
];
