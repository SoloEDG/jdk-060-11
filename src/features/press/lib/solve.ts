import { slotCount } from '../../../shared/document';

export { slotCount };

export const plateSpan = 88;
export const bedReference = 40;
export const hardenPerArea = 20;
export const bedStiffness = 1200;
export const tiltStiffness = 2.0e6;
export const poundsPerPoint = 6;

export const readError = 0.008;
export const heightTolerance = 0.006;
export const padTolerance = 0.003;
export const loadTolerance = 0.02;

export const slotCenters = Array.from({ length: slotCount }, (_, i) =>
  -plateSpan / 2 + (plateSpan / (slotCount - 1)) * i,
);

export type SortSpec = {
  contactArea: number;
  height: number;
  width: number;
  readableMin: number;
  legibleMax: number;
  indentLimit: number;
};

export type SlotInput = { sortId: string; pad: number };

export type SlotDetail = {
  sortId: string;
  pad: number;
  depth: number;
  force: number;
  area: number;
  low: number;
  high: number;
  status: 'lifted' | 'faint' | 'clear' | 'spread' | 'over';
};

type Contact = { slot: number; hard: number; lift: number };

export const loadFor = (pressure: number) => pressure * poundsPerPoint;

function contactsOf(slots: readonly (SlotInput | null | undefined)[], spec: (id: string) => SortSpec | undefined) {
  const contacts: Contact[] = [];
  for (let slot = 0; slot < slots.length; slot += 1) {
    const placement = slots[slot];
    if (!placement) continue;
    const s = spec(placement.sortId);
    if (!s) continue;
    contacts.push({
      slot,
      hard: s.contactArea * hardenPerArea,
      lift: s.height - bedReference + placement.pad,
    });
  }
  return contacts;
}

function solveAt(contacts: readonly Contact[], load: number) {
  const depth = new Array<number>(slotCount).fill(0);
  const force = new Array<number>(slotCount).fill(0);
  let active = contacts.map(() => true);
  let tilt = 0;
  for (let iter = 0; iter < 40; iter += 1) {
    const live = contacts.filter((_, index) => active[index]);
    if (!live.length) {
      tilt = load / bedStiffness;
      break;
    }
    let s0 = 0; let s1 = 0; let s2 = 0; let b0 = 0; let b1 = 0;
    for (const item of live) {
      const x = slotCenters[item.slot];
      s0 += item.hard;
      s1 += item.hard * x;
      s2 += item.hard * x * x;
      b0 += item.hard * item.lift;
      b1 += item.hard * item.lift * x;
    }
    const a11 = s0 + bedStiffness;
    const a12 = s1;
    const a22 = s2 + tiltStiffness;
    const det = a11 * a22 - a12 * a12;
    const stroke = ((load - b0) * a22 - a12 * -b1) / det;
    tilt = (a11 * -b1 - s1 * (load - b0)) / det;
    for (const item of live) {
      depth[item.slot] = item.lift + stroke + tilt * slotCenters[item.slot];
      force[item.slot] = item.hard * depth[item.slot];
    }
    const dropped = contacts.map((item, index) => active[index] && depth[item.slot] < 0);
    if (!dropped.some(Boolean)) break;
    contacts.forEach((item, index) => {
      if (dropped[index]) {
        depth[item.slot] = 0;
        force[item.slot] = 0;
      }
    });
    active = contacts.map((_, index) => active[index] && !dropped[index]);
  }
  return { depth, force, tilt };
}

function statusOf(spec: SortSpec, low: number, high: number): SlotDetail['status'] {
  if (low < 0) return 'lifted';
  if (low < spec.readableMin) return 'faint';
  if (high > spec.legibleMax) return 'spread';
  if (high > spec.indentLimit) return 'over';
  return 'clear';
}

export function evaluateSlots(
  slots: readonly (SlotInput | null | undefined)[],
  load: number,
  spec: (id: string) => SortSpec | undefined,
) {
  const contacts = contactsOf(slots, spec);
  const nominal = solveAt(contacts, load);
  const margin = heightTolerance + padTolerance;

  const details = slots.map((placement, slot): SlotDetail | null => {
    if (!placement) return null;
    const s = spec(placement.sortId);
    if (!s) return null;
    if (!contacts.some(item => item.slot === slot)) return null;

    let low = Infinity;
    let high = -Infinity;
    for (let mask = 0; mask < (1 << contacts.length); mask += 1) {
      for (const fraction of [1 - loadTolerance, 1 + loadTolerance]) {
        const shifted = contacts.map((item, index) => ({
          ...item,
          lift: item.lift + (((mask >> index) & 1) ? margin : -margin),
        }));
        const solved = solveAt(shifted, load * fraction);
        low = Math.min(low, solved.depth[slot]);
        high = Math.max(high, solved.depth[slot]);
      }
    }

    low -= readError;
    high += readError;
    const depth = nominal.depth[slot];
    return {
      sortId: placement.sortId,
      pad: placement.pad,
      depth,
      force: nominal.force[slot],
      area: s.contactArea * Math.min(1, Math.max(0, depth / 0.12)),
      low,
      high,
      status: statusOf(s, low, high),
    };
  });

  return { details, load: contacts.length ? load : 0, tilt: nominal.tilt, contacts: contacts.length };
}
