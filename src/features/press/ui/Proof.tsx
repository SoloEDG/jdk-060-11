import { FileText } from 'lucide-react';
import type { Impression } from '../../../shared/document';
import { turnDegrees } from '../../../shared/turn';
import { inkColor } from '../lib/contact';

const gradeLabel = { faint: '墨迹太淡', clear: '墨迹清楚', spread: '洇墨' };

export function Proof({ sheet, chart }: { sheet: Impression | null; chart?: import('../../../shared/document').PadChart | null }) {
  const marks = sheet?.marks ?? [null, null, null, null];
  const depthAt = (index: number) => chart?.slots.find(slot => slot.slot === index);
  const label = chart
    ? chart.slots.every(slot => slot.status === 'clear') ? '四处都清楚' : '仍有字不在可读区间'
    : sheet ? gradeLabel[sheet.grade] : '未压印';
  return <div className="proof-paper">
    <div className="proof-title"><span>试印纸</span><span>{label}</span></div>
    <div className={'marks ' + (sheet?.grade ?? 'blank')} aria-label="纸上印迹">
      {marks.map((mark, index) => <div className="mark" key={index}>{mark
        ? <><b style={{ color: inkColor(sheet!.ink), transform: `rotate(${turnDegrees(mark.turn)}deg)` }}>{mark.glyph}</b>
          <small>{mark.depth.toFixed(2)}</small></>
        : <span aria-hidden="true">·</span>}</div>)}
    </div>
    <p className="proof-caption"><FileText size={14} /> {sheet
      ? `纸面快照 · ${sheet.pressure} 磅${typeof sheet.load === 'number' ? ` · 合力 ${sheet.load} N` : ''}`
      : '落下压杆，查看纸上留下的字。'}</p>
  </div>;
}
