export type PadOption = { id: string; label: string; thickness: number };

export const padOptions: readonly PadOption[] = [
  { id: 'pad-0', label: '无垫', thickness: 0 },
  { id: 'pad-5', label: '0.05', thickness: 0.05 },
  { id: 'pad-10', label: '0.10', thickness: 0.1 },
  { id: 'pad-15', label: '0.15', thickness: 0.15 },
  { id: 'pad-20', label: '0.20', thickness: 0.2 },
];

export const padValues = padOptions.map(option => option.thickness);

export const padStep = 0.05;

export function normalizePad(value: number) {
  let best = padOptions[0];
  for (const option of padOptions) {
    if (Math.abs(option.thickness - value) < Math.abs(best.thickness - value)) best = option;
  }
  return best.thickness;
}

export function padLabel(value: number) {
  if (value === 0) return '无垫';
  return value.toFixed(2) + ' mm';
}
