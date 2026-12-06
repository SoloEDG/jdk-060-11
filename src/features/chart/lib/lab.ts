import { padValues } from '../../../shared/pads';
import type { Plate, Sort } from '../../../shared/document';
import { getSort, getSortSpec } from '../../inventory';
import { evaluateSlots, loadFor, slotCount } from '../../press/lib/solve';

type SlotDetail = NonNullable<ReturnType<typeof evaluateSlots>['details'][number]>;

export type LabChoice = { sortId: string; glyph: string; width: number; fine: boolean };

export type LabTrial = {
  pads: readonly [number, number];
  first: SlotDetail;
  second: SlotDetail;
  clear: boolean;
  fineClear: boolean;
  margin: number;
};

export type LabResult = {
  group: 'edge' | 'middle';
  label: string;
  fine: LabChoice | null;
  partner: LabChoice | null;
  trials: readonly LabTrial[];
  passing: readonly LabTrial[];
  fineOnly: readonly LabTrial[];
  contradiction: boolean;
};

export type LabCatalogue = {
  fine: LabChoice | null;
  partner: LabChoice | null;
  edge: LabResult;
  middle: LabResult;
  shared: readonly (readonly [number, number])[];
  reachable: { pressure: number; pads: readonly [number, number] } | null;
  pressure: number;
};

export function labPositions(group: 'edge' | 'middle') {
  return group === 'edge' ? [0, slotCount - 1] as const : [1, slotCount - 2] as const;
}

export function choiceOf(sort: Sort | null): LabChoice | null {
  if (!sort) return null;
  const spec = getSortSpec(sort.id);
  return spec ? { sortId: sort.id, glyph: sort.glyph, width: spec.width, fine: spec.fine } : null;
}

export function trialPlate(result: LabResult, pads?: readonly [number, number]): Plate {
  const positions = labPositions(result.group);
  const chosen = pads ?? [0, 0];
  return Array.from({ length: slotCount }, (_, slot) => {
    const at = positions.indexOf(slot as 0 | 1 | 2 | 3);
    if (at === -1) return null;
    const sortId = at === 0 ? result.fine?.sortId : result.partner?.sortId;
    return sortId ? { sortId, turn: 0 as const, pad: chosen[at] ?? 0 } : null;
  });
}

export function runLab(group: 'edge' | 'middle', fine: Sort | null, partner: Sort | null, pressure: number): LabResult {
  const positions = labPositions(group);
  const trials: LabTrial[] = [];
  for (const firstPad of padValues) {
    for (const secondPad of padValues) {
      if (!fine || !partner) continue;
      const slots = Array.from({ length: slotCount }, (_, slot) => {
        const at = positions.indexOf(slot as 0 | 1 | 2 | 3);
        if (at === -1) return null;
        return { sortId: (at === 0 ? fine : partner).id, pad: at === 0 ? firstPad : secondPad };
      });
      const { details } = evaluateSlots(slots, loadFor(pressure), getSortSpec);
      const first = details[positions[0]];
      const second = details[positions[1]];
      if (!first || !second) continue;
      const clear = first.status === 'clear' && second.status === 'clear';
      const fineOpen = first.sortId === fine.id ? first : second;
      const fineClear = fineOpen.status === 'clear';
      const margin = Math.min(...[first, second].map(detail => {
        const spec = getSortSpec(detail.sortId)!;
        return Math.min(detail.low - spec.readableMin, spec.legibleMax - detail.high, spec.indentLimit - detail.high);
      }));
      trials.push({ pads: [firstPad, secondPad], first, second, clear, fineClear, margin });
    }
  }
  const passing = trials.filter(trial => trial.clear);
  const fineOnly = trials.filter(trial => trial.fineClear && !trial.clear);
  return {
    group,
    label: group === 'edge' ? '两端 · 版位 1 与 4' : '中间 · 版位 2 与 3',
    fine: choiceOf(fine),
    partner: choiceOf(partner),
    trials,
    passing,
    fineOnly,
    contradiction: passing.length === 0 && fineOnly.length > 0,
  };
}

export function catalogueLabs(fine: Sort | null, partner: Sort | null, pressure: number): LabCatalogue {
  const scan = (value: number) => {
    const edge = runLab('edge', fine, partner, value);
    const middle = runLab('middle', fine, partner, value);
    const key = (pads: readonly number[]) => pads.map(pad => pad.toFixed(2)).join('/');
    const middleKeys = new Set(middle.passing.map(trial => key(trial.pads)));
    const shared = edge.passing.filter(trial => middleKeys.has(key(trial.pads))).map(trial => trial.pads as readonly [number, number]);
    return { edge, middle, shared };
  };
  const current = scan(pressure);
  let reachable: LabCatalogue['reachable'] = null;
  let bestGap = Infinity;
  for (let value = 42; value <= 78; value += 1) {
    if (value === pressure) continue;
    const probe = scan(value);
    if (!probe.shared.length) continue;
    const gap = Math.abs(value - pressure);
    if (gap < bestGap) {
      bestGap = gap;
      reachable = { pressure: value, pads: probe.shared[0] };
    }
  }
  return {
    fine: choiceOf(fine), partner: choiceOf(partner),
    edge: current.edge, middle: current.middle, shared: current.shared,
    reachable, pressure,
  };
}

export function defaultLabPair(sorts: readonly Sort[]): { fine: Sort | null; partner: Sort | null } {
  const fins = sorts.filter(sort => getSortSpec(sort.id)?.fine);
  const coarse = sorts.filter(sort => !getSortSpec(sort.id)?.fine);
  const fine = fins.find(sort => sort.glyph === '雨') ?? fins[0] ?? null;
  const partner = coarse.find(sort => sort.glyph === '门') ?? coarse[0] ?? null;
  return { fine, partner };
}
