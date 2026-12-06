import type { Ink } from './document';

export type PlateCommand =
  | { type: 'place'; sortId: string; slot: number }
  | { type: 'swap'; from: number; to: number }
  | { type: 'rotate'; slot: number }
  | { type: 'return'; slot: number }
  | { type: 'pad'; slot: number; value: number }
  | { type: 'clear' };

export type PressCommand =
  | { type: 'pressure'; value: number }
  | { type: 'ink'; ink: Ink }
  | { type: 'print' }
  | { type: 'verify' };

export type ChartCommand =
  | { type: 'save' }
  | { type: 'apply'; id: string }
  | { type: 'forget'; id: string }
  | { type: 'lab'; group: 'edge' | 'middle' };
