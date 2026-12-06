import { asTurn } from '../../../shared/turn';
import type { Impression, Ink, Mark, Plate, Sort } from '../../../shared/document';
import { getSortSpec } from '../../inventory';
import { chartGrade } from '../../chart/model/chart';
import { classifyPressure } from '../lib/contact';
import { evaluateSlots, loadFor } from '../lib/solve';

export function pullImpression(plate: Plate, sorts: readonly Sort[], pressure: number, ink: Ink): Impression {
  const slots = plate.map(placement => (placement ? { sortId: placement.sortId, pad: placement.pad } : null));
  const { details } = evaluateSlots(slots, loadFor(pressure), getSortSpec);
  const marks = Array.from(plate).reverse().map((placement, index): Mark | null => {
    if (!placement) return null;
    const sort = sorts.find(item => item.id === placement.sortId);
    const spec = getSortSpec(placement.sortId);
    const slot = plate.length - index - 1;
    const detail = details[slot];
    if (!sort || !spec || !detail) return null;
    return {
      glyph: sort.glyph,
      sortId: sort.id,
      turn: asTurn(-placement.turn),
      sourceSlot: slot,
      pad: placement.pad,
      height: spec.height,
      width: spec.width,
      depth: detail.depth,
      force: detail.force,
      area: detail.area,
      low: detail.low,
      high: detail.high,
      readableMin: spec.readableMin,
      legibleMax: spec.legibleMax,
      indentLimit: spec.indentLimit,
      status: detail.status,
    };
  });
  const chart = {
    pressure, load: loadFor(pressure), tilt: 0,
    slots: details.flatMap((detail, slot) => (detail && getSortSpec(detail.sortId)
      ? [{
          slot, sortId: detail.sortId, glyph: sorts.find(item => item.id === detail.sortId)?.glyph ?? '',
          pad: detail.pad, turn: 0 as const, height: getSortSpec(detail.sortId)!.height,
          width: getSortSpec(detail.sortId)!.width, depth: detail.depth, force: detail.force,
          area: detail.area, low: detail.low, high: detail.high,
          readableMin: getSortSpec(detail.sortId)!.readableMin,
          legibleMax: getSortSpec(detail.sortId)!.legibleMax,
          indentLimit: getSortSpec(detail.sortId)!.indentLimit,
          status: detail.status,
          position: (slot === 0 || slot === plate.length - 1) ? 'edge' as const : 'middle' as const,
        }]
      : [])),
  };
  const grade = chartGrade(chart);
  return {
    marks,
    pressure,
    load: loadFor(pressure),
    ink,
    grade: grade === 'clear' ? classifyPressure(pressure) : grade,
  };
}
