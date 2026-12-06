import type { ChartSlot, Plate, Sort, StoredTemplate } from '../../../shared/document';
import { getSort, getSortSpec, sameWidthSorts } from '../../inventory';
import { evaluateSlots, loadFor, slotCount } from '../../press/lib/solve';
import { slotInputs } from '../model/chart';

const glyphOf = (id: string) => getSort(id)?.glyph ?? '';

export type AuditRow = {
  slot: number;
  position: 'edge' | 'middle';
  role: 'replacement' | 'neighbour';
  glyph: string;
  pad: number;
  depth: number;
  low: number;
  high: number;
  status: ChartSlot['status'];
  band: string;
};

export type PositionVerdict = {
  slot: number;
  position: 'edge' | 'middle';
  occupant: string | null;
  substituteGlyph: string;
  outcome: 'clean' | 'blocked';
  rows: readonly AuditRow[];
};

export type AuditPlan = {
  glyph: string;
  sortId: string;
  width: number;
  candidates: readonly Sort[];
  verdicts: readonly PositionVerdict[];
  clean: readonly number[];
  blocked: readonly number[];
  /** Positions the substitute could sit in that are free on the recorded plate. */
  emptyPositions: readonly number[];
};

function evaluate(plate: StoredTemplate extends never ? never : Plate, pressure: number) {
  const { details } = evaluateSlots(slotInputs(plate), loadFor(pressure), getSortSpec);
  return details;
}

function rowsFor(details: ReturnType<typeof evaluate>, replaced: number): AuditRow[] {
  const rows: AuditRow[] = [];
  details.forEach((detail, index) => {
    if (!detail || detail.status === 'clear') return;
    const own = getSortSpec(detail.sortId);
    rows.push({
      slot: index,
      position: (index === 0 || index === slotCount - 1) ? 'edge' : 'middle',
      role: index === replaced ? 'replacement' : 'neighbour',
      glyph: glyphOf(detail.sortId), pad: detail.pad,
      depth: detail.depth, low: detail.low, high: detail.high,
      status: detail.status,
      band: own ? `可读 ${own.readableMin.toFixed(2)}–${own.legibleMax.toFixed(2)} / 上限 ${own.indentLimit.toFixed(2)}` : '',
    });
  });
  return rows;
}

/** The plate a template was recorded against; leave-one-out is tested on this base. */
export function auditPositions(template: StoredTemplate, sortId: string): AuditPlan | null {
  const sort = getSort(sortId);
  const spec = getSortSpec(sortId);
  if (!sort || !spec) return null;
  const candidates = sortId ? sameWidthSorts(sortId) : [];
  const base: Plate = template.sortIds.map((id, slot) => (id
    ? { sortId: id, turn: template.turns[slot] ?? 0, pad: template.pads[slot] ?? 0 }
    : null));
  const emptyPositions = base.flatMap((placement, index) => (placement ? [] : [index]));
  const verdicts: PositionVerdict[] = [];
  for (let index = 0; index < slotCount; index += 1) {
    const occupantId = base[index]?.sortId ?? null;
    const occupant = occupantId ? glyphOf(occupantId) : null;
    if (!base.some(Boolean)) continue;
    const attempt = base.map((placement, at) => {
      if (at !== index) return placement;
      return placement
        ? { ...placement, sortId, pad: template.pads[at] ?? placement.pad }
        : { sortId, turn: 0 as const, pad: template.pads[at] ?? 0 };
    });
    const details = evaluate(attempt, template.pressure);
    const rows = rowsFor(details, index);
    verdicts.push({
      slot: index,
      position: (index === 0 || index === slotCount - 1) ? 'edge' : 'middle',
      occupant,
      substituteGlyph: sort.glyph,
      outcome: rows.length === 0 ? 'clean' : 'blocked',
      rows,
    });
  }
  return {
    glyph: sort.glyph,
    sortId,
    width: spec.width,
    candidates,
    verdicts,
    clean: verdicts.filter(verdict => verdict.outcome === 'clean').map(verdict => verdict.slot),
    blocked: verdicts.filter(verdict => verdict.outcome === 'blocked').map(verdict => verdict.slot),
    emptyPositions,
  };
}

export function describeBlock(verdict: PositionVerdict) {
  const own = verdict.rows.find(row => row.role === 'replacement');
  const neighbour = verdict.rows.filter(row => row.role === 'neighbour');
  const lifted = neighbour.filter(row => row.status === 'lifted').map(row => `${row.slot + 1} ${row.glyph}`);
  const pressed = neighbour.filter(row => row.status === 'over' || row.status === 'spread').map(row => `${row.slot + 1} ${row.glyph}`);
  const pale = neighbour.filter(row => row.status === 'faint').map(row => `${row.slot + 1} ${row.glyph}`);
  const parts: string[] = [];
  if (lifted.length) parts.push(`另一端 ${lifted.join('、')} 被抬起`);
  if (pressed.length) parts.push(`倾角把 ${pressed.join('、')} 压过上限`);
  if (pale.length) parts.push(`${pale.join('、')} 落到可读阈值以下`);
  const ownNote = own
    ? `换上字自己也${own.status === 'over' || own.status === 'spread' ? '超出上限' : own.status === 'faint' ? '读不清' : '碰不到纸'}。`
    : '';
  if (!parts.length) return ownNote || '邻字同时被牵制。';
  return parts.join('；') + '。' + ownNote;
}

export function auditCandidates(sortId: string | null): readonly Sort[] {
  return sortId ? sameWidthSorts(sortId) : [];
}
