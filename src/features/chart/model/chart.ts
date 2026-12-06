import type { PadChart, Plate, StoredTemplate } from '../../../shared/document';
import { normalizePad, padValues } from '../../../shared/pads';
import { getSort, getSortSpec } from '../../inventory';
import { evaluateSlots, loadFor, slotCount, type SlotDetail } from '../../press/lib/solve';

const glyphOf = (id: string) => getSort(id)?.glyph ?? '';

export function slotInputs(plate: Plate) {
  return plate.map(placement => (placement ? { sortId: placement.sortId, pad: placement.pad } : null));
}

function chartSlot(slot: number, detail: SlotDetail) {
  const spec = getSortSpec(detail.sortId);
  if (!spec) return null;
  return {
    slot, sortId: detail.sortId, glyph: glyphOf(detail.sortId), pad: detail.pad,
    turn: 0 as const, height: spec.height, width: spec.width,
    depth: detail.depth, force: detail.force, area: detail.area,
    low: detail.low, high: detail.high,
    readableMin: spec.readableMin, legibleMax: spec.legibleMax, indentLimit: spec.indentLimit,
    status: detail.status,
    position: (slot === 0 || slot === slotCount - 1) ? 'edge' as const : 'middle' as const,
  };
}

export function chartOf(plate: Plate, pressure: number): PadChart | null {
  if (!plate.some(Boolean)) return null;
  const { details, tilt } = evaluateSlots(slotInputs(plate), loadFor(pressure), getSortSpec);
  return {
    pressure, load: loadFor(pressure), tilt,
    slots: details.flatMap((detail, slot) => {
      if (!detail) return [];
      const entry = chartSlot(slot, detail);
      return entry ? [entry] : [];
    }),
  };
}

export const statusText: Record<SlotDetail['status'], string> = {
  lifted: '未触及纸面',
  faint: '读数低于可读阈值',
  clear: '清楚',
  spread: '笔画压宽',
  over: '压痕超过上限',
};

export function chartGrade(chart: PadChart | null) {
  if (!chart) return 'faint' as const;
  const open = chart.slots;
  if (open.some(slot => slot.status === 'spread' || slot.status === 'over')) return 'spread' as const;
  if (open.some(slot => slot.status === 'lifted' || slot.status === 'faint')) return 'faint' as const;
  return 'clear' as const;
}

export function templatePressureWindow(plate: Plate, pressure: number) {
  const check = (value: number) => {
    const { details } = evaluateSlots(slotInputs(plate), loadFor(value), getSortSpec);
    return details.every(detail => !detail || detail.status === 'clear');
  };
  if (!check(pressure)) return { min: pressure, max: pressure, valid: false };
  let min = pressure;
  let max = pressure;
  while (min > 0 && check(min - 1)) min -= 1;
  while (max < 100 && check(max + 1)) max += 1;
  return { min, max, valid: true };
}

export function snapshotTemplate(id: string, chapterId: string, plate: Plate, pressure: number): StoredTemplate | null {
  const chart = chartOf(plate, pressure);
  if (!chart) return null;
  const window = templatePressureWindow(plate, pressure);
  return {
    id, chapterId, pressure,
    minPressure: window.min, maxPressure: window.max,
    slots: chart.slots,
    pads: plate.map(placement => normalizePad(placement?.pad ?? 0)),
    glyphs: plate.map(placement => (placement ? glyphOf(placement.sortId) : null)),
    sortIds: plate.map(placement => placement?.sortId ?? null),
    turns: plate.map(placement => placement?.turn ?? 0),
    version: 2,
  };
}

export function templateBase(template: StoredTemplate): Plate {
  return template.sortIds.map((sortId, slot) => (sortId
    ? { sortId, turn: template.turns[slot] ?? 0, pad: template.pads[slot] ?? 0 }
    : null));
}

export function templatePlate(template: StoredTemplate, plate: Plate) {
  return plate.map((placement, slot) => {
    if (!placement) return null;
    const pad = template.pads[slot];
    return padValues.includes(pad) ? { ...placement, pad } : placement;
  });
}

export function templateMatches(template: StoredTemplate, plate: Plate) {
  return plate.every((placement, slot) => (placement ? glyphOf(placement.sortId) : null) === template.glyphs[slot]);
}
