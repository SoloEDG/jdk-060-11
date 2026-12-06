import { Blend, Stamp } from 'lucide-react';
import type { PressCommand } from '../../../shared/commands';
import type { Impression, Ink } from '../../../shared/document';
import { padLabel } from '../../../shared/pads';
import type { PadChart } from '../../../shared/document';
import { inkColor, workingPressure } from '../lib/contact';
import { Proof } from './Proof';

export function PressPanel({ pressure, ink, sheet, chart, command, canPrint, stale, viewingArchive }: {
  pressure: number; ink: Ink; sheet: Impression | null; chart: PadChart | null;
  command: (command: PressCommand) => void;
  canPrint: boolean; stale: boolean; viewingArchive: boolean;
}) {
  return <section className="panel press">
    <div className="panel-head"><h2><Stamp size={18} /> 压印装置</h2><span>{viewingArchive ? '馆藏样张' : stale ? '待重新压印' : '手动压杆'}</span></div>
    <Proof sheet={sheet} chart={chart} />
    {chart && sheet && !viewingArchive && <div className="press-read">
      <span>实际合力 <b>{sheet.load} N</b></span>
      <span>压痕 {chart.slots.map(slot => slot.depth.toFixed(2)).join(' / ')} mm</span>
      <span>触纸 {chart.slots.reduce((sum, slot) => sum + slot.area, 0).toFixed(1)} mm²</span>
    </div>}
    <div className="press-controls">
      <label htmlFor="pressure">印压力度 <output>{pressure}</output></label>
      <input id="pressure" type="range" min="0" max="100" value={pressure}
        onChange={event => command({ type: 'pressure', value: event.currentTarget.valueAsNumber })} />
      <div className="pressure-scale"><span>轻</span><span>工作区 {workingPressure.min}–{workingPressure.max}</span><span>重</span></div>
      <div className="inks" aria-label="印墨">
        <Blend size={16} />
        <button type="button" aria-pressed={ink === 'carbon'} onClick={() => command({ type: 'ink', ink: 'carbon' })} style={ink === 'carbon' ? { color: inkColor('carbon') } : undefined}>松烟墨</button>
        <button type="button" aria-pressed={ink === 'cinnabar'} onClick={() => command({ type: 'ink', ink: 'cinnabar' })} style={ink === 'cinnabar' ? { color: inkColor('cinnabar') } : undefined}>朱砂墨</button>
      </div>
      {sheet && <p className="press-note">垫片：{sheet.marks.map((mark, index) => (mark ? `版位${index + 1} ${padLabel(mark.pad)}` : '')).filter(Boolean).join(' · ') || '全无垫'}</p>}
      <div className="press-actions">
        <button className="primary" type="button" disabled={!canPrint} onClick={() => command({ type: 'print' })}>拉杆压印</button>
        <button type="button" disabled={!sheet || stale || viewingArchive} onClick={() => command({ type: 'verify' })}>提交验印</button>
      </div>
    </div>
  </section>;
}
