import { ArrowLeftRight, Ban, Check, Search } from 'lucide-react';
import type { Sort } from '../../../shared/document';
import { padLabel } from '../../../shared/pads';
import { getSortSpec } from '../../inventory';
import { describeBlock, type AuditPlan, type PositionVerdict } from '../lib/audit';

export function AuditPanel({ plan, picked, onPick, candidates, positions, activeSlot, onSlot }: {
  plan: AuditPlan | null;
  picked: string | null;
  onPick: (id: string) => void;
  candidates: readonly Sort[];
  positions: readonly (string | null)[];
  activeSlot: number;
  onSlot: (index: number) => void;
}) {
  return <section className="panel audit">
    <div className="panel-head"><h2><ArrowLeftRight size={17} /> 同宽换字核查</h2><span>{plan ? `宽 ${plan.width} mm` : '先收起垫片图'}</span></div>
    {!plan
      ? <p className="note"><Search size={13} /> 收起模板后换一枚同宽字，这里核查它还能用在哪些版位、会牵制谁。</p>
      : <>
        <div className="audit-slots">
          <label>看图位</label>
          {positions.map((sortId, index) => <button key={index} type="button" disabled={!sortId}
            aria-pressed={activeSlot === index} onClick={() => onSlot(index)}>
            <b>{index + 1}</b><small>{sortId ? getSortSpec(sortId)?.width + '宽' : '空'}</small>
          </button>)}
        </div>
        <div className="audit-picker" role="listbox" aria-label="同宽字">
          {candidates.map(candidate => {
            const spec = getSortSpec(candidate.id);
            return <button key={candidate.id} type="button" role="option" aria-selected={picked === candidate.id}
              onClick={() => onPick(candidate.id)}>
              <b>{candidate.glyph}</b><small>高 {spec?.height.toFixed(2)}</small>
            </button>;
          })}
          {candidates.length === 0 && <span className="note">这枚字在字箱里没有同宽的另一枚。</span>}
        </div>
        <>
          <div className="audit-summary">
            <span className="ok"><Check size={13} /> 仍适用：{plan.clean.length ? plan.clean.map(index => index + 1).join('、') : '无'}</span>
            <span className="bad"><Ban size={13} /> 会牵制：{plan.blocked.length ? plan.blocked.map(index => index + 1).join('、') : '无'}</span>
          </div>
          {plan.verdicts.map(verdict => <PositionRow key={verdict.slot} verdict={verdict} />)}
          {plan.emptyPositions.length > 0 && <p className="note">这张图记录时版位 {plan.emptyPositions.map(index => index + 1).join('、')} 是空的；空位不在这张图的核查范围。</p>}
        </>
      </>}
  </section>;
}

function PositionRow({ verdict }: { verdict: PositionVerdict }) {
  return <div className={'audit-pos ' + verdict.outcome}>
    <div className="audit-pos-head">
      <b>{verdict.slot + 1}</b>
      <small>{verdict.position === 'edge' ? '端' : '中'} · {verdict.occupant ?? '空'}</small>
      <span>{verdict.outcome === 'clean'
        ? (verdict.occupant === verdict.substituteGlyph ? '原位仍清楚' : '可换')
        : '牵制'}</span>
    </div>
    {verdict.outcome === 'clean'
      ? <p>{verdict.occupant === verdict.substituteGlyph ? '原字原位不动，换字图不必重收。' : '换在这里邻字不动，原垫片沿用。'}</p>
      : <>
        <p>{describeBlock(verdict)}</p>
        <table>
          <thead><tr><th>版位</th><th>字</th><th>垫片</th><th>压痕</th><th>读数区间</th><th>判定</th></tr></thead>
          <tbody>{verdict.rows.map(row => <tr key={row.slot + row.glyph} className={row.status}>
            <td>{row.slot + 1}</td>
            <td><b>{row.glyph}</b><small>{row.role === 'replacement' ? '换上的' : '邻字'}</small></td>
            <td>{padLabel(row.pad)}</td>
            <td>{row.depth.toFixed(3)}</td>
            <td>{row.low.toFixed(2)}–{row.high.toFixed(2)}</td>
            <td>{row.status === 'over' ? '超上限' : row.status === 'spread' ? '压宽' : row.status === 'lifted' ? '被抬起' : '过浅'}</td>
          </tr>)}</tbody>
        </table>
      </>}
  </div>;
}
