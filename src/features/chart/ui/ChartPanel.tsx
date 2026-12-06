import { Layers, Ruler, Scale, Stamp } from 'lucide-react';
import type { PadChart, StoredTemplate } from '../../../shared/document';
import { padLabel } from '../../../shared/pads';
import { statusText } from '../model/chart';
import { ChartTable } from './ChartTable';

export function ChartPanel({ chart, templates, active, canSave, save, apply, forget, toggle }: {
  chart: PadChart | null;
  templates: readonly StoredTemplate[];
  active: string | null;
  canSave: boolean;
  save: () => void;
  apply: (id: string) => void;
  forget: (id: string) => void;
  toggle: () => void;
}) {
  return <section className="panel chart">
    <div className="panel-head">
      <h2><Ruler size={18} /> 压痕读数</h2>
      <span>{chart ? `${chart.load.toFixed(0)} N · 倾 ${(chart.tilt * 1000).toFixed(2)} ‰` : '尚未压印'}</span>
    </div>
    {chart
      ? <ChartTable chart={chart} />
      : <p className="note">先拉一次压杆，读出每枚字的实际受力、触纸面积与压痕深度。</p>}
    <div className="chart-foot">
      <button type="button" className="primary" disabled={!canSave} onClick={save}>
        <Layers size={15} /> 收起为垫片图
      </button>
      <span>{chart ? summary(chart) : '没有读数可收起。'}</span>
    </div>
    {templates.length > 0 && <div className="templates">
      <div className="panel-sub"><span><Stamp size={14} /> 案上垫片图</span><button type="button" onClick={toggle}>{active ? '收起核查' : '展开核查'}</button></div>
      {templates.map(template => <div key={template.id} className={'template' + (template.id === active ? ' active' : '')}>
        <div className="template-main">
          <strong>{chapterLabel(template.chapterId)} · {template.pressure} 磅</strong>
          <small>{template.minPressure}–{template.maxPressure} 磅内清楚</small>
          <span>{template.pads.map((pad, slot) => template.glyphs[slot] ? `${template.glyphs[slot]}${padLabel(pad)}` : '').filter(Boolean).join(' · ')}</span>
        </div>
        <div className="template-tools">
          <button type="button" onClick={() => apply(template.id)}>铺回版面</button>
          <button type="button" onClick={() => forget(template.id)}>撤下</button>
        </div>
      </div>)}
    </div>}
    <div className="chart-note"><Scale size={14} /> <span>读数区间已含字高 ±0.01、垫片 ±0.005、受力 ±2% 与读表误差。同一布垫下，每枚字的清楚压力带并不相同。</span></div>
  </section>;
}

const labels: Record<string, string> = { rain: '第一关', moon: '第二关', river: '第三关' };
function chapterLabel(id: string) {
  return labels[id] ?? id;
}

function summary(chart: PadChart) {
  const open = chart.slots;
  const clear = open.filter(slot => slot.status === 'clear').length;
  const deepest = open.reduce((max, slot) => Math.max(max, slot.depth), 0);
  const off = open.find(slot => slot.status !== 'clear');
  return `${clear}/${open.length} 字清楚 · 最深 ${deepest.toFixed(2)} mm${off ? ' · ' + statusText[off.status] : ''}`;
}
