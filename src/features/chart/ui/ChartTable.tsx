import type { PadChart } from '../../../shared/document';
import { padLabel } from '../../../shared/pads';
import { statusText } from '../model/chart';

export function ChartTable({ chart, compact = false }: { chart: PadChart; compact?: boolean }) {
  return <div className={'chart-table' + (compact ? ' compact' : '')}>
    <div className="chart-row head">
      <span>版位</span><span>字 · 垫片</span><span>受力</span><span>面积</span><span>压痕 / 区间</span><span>判定</span>
    </div>
    {[...chart.slots].sort((a, b) => a.slot - b.slot).map(slot => <div key={slot.slot} className={'chart-row ' + slot.status}>
      <span className="mono">{String(slot.slot + 1).padStart(2, '0')}<small>{slot.position === 'edge' ? '端' : '中'}</small></span>
      <span><b>{slot.glyph}</b><small>{padLabel(slot.pad)} · 高 {slot.height.toFixed(2)}</small></span>
      <span className="mono">{slot.force.toFixed(0)} N</span>
      <span className="mono">{slot.area.toFixed(1)} mm²</span>
      <span className="mono depth">{slot.depth.toFixed(3)}<small>{slot.low.toFixed(2)}–{slot.high.toFixed(2)} / 上限 {slot.indentLimit.toFixed(2)}</small></span>
      <span className="verdict">{statusText[slot.status]}</span>
    </div>)}
  </div>;
}
