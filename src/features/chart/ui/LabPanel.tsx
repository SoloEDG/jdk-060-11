import type { ReactNode } from 'react';
import { Beaker, Columns2, Rows3, Compass, Stamp } from 'lucide-react';
import type { Impression } from '../../../shared/document';
import { padLabel } from '../../../shared/pads';
import { chartOf } from '../model/chart';
import type { LabCatalogue, LabResult } from '../lib/lab';
import { ChartTable } from './ChartTable';

export function LabPanel({ catalogue, pressure, run, labSheet, labGroup }: {
  catalogue: LabCatalogue;
  pressure: number;
  run: (group: 'edge' | 'middle') => void;
  labSheet: Impression | null;
  labGroup: 'edge' | 'middle' | null;
}) {
  return <section className="panel lab">
    <div className="panel-head"><h2><Beaker size={17} /> 两端与中间试印</h2><span>{pressure} 磅 · 读数含误差</span></div>
    {!catalogue.fine || !catalogue.partner
      ? <p className="note">字箱里找不到细笔字或与之配组的字。</p>
      : <>
        <LabBlock result={catalogue.edge} marker={<Columns2 size={15} />} press={() => run('edge')} pressed={labGroup === 'edge'} />
        <LabBlock result={catalogue.middle} marker={<Rows3 size={15} />} press={() => run('middle')} pressed={labGroup === 'middle'} />
        <div className="lab-shared">
          <strong>两组同时成立</strong>
          <span>{catalogue.shared.length
            ? catalogue.shared.map(pads => `${padLabel(pads[0])} 与 ${padLabel(pads[1])}`).join('；')
            : '没有任何一种布垫方式能在两端与中间同时留下清楚的细笔。'}</span>
          {!catalogue.shared.length && catalogue.reachable && <span className="lab-hint">
            <Compass size={12} /> 这两个试验组要同时成立，需先调到 {catalogue.reachable.pressure} 磅，再用 {padLabel(catalogue.reachable.pads[0])} / {padLabel(catalogue.reachable.pads[1])}；现在 {pressure} 磅的布垫图不能照搬。
          </span>}
        </div>
        {labSheet && <LabProof sheet={labSheet} group={labGroup ?? 'edge'} />}
      </>}
  </section>;
}

function LabBlock({ result, marker, press, pressed }: { result: LabResult; marker: ReactNode; press: () => void; pressed: boolean }) {
  const partner = result.partner;
  return <div className={'lab-block ' + result.group}>
    <div className="lab-title">
      <span>{marker} {result.label}</span>
      <button type="button" aria-pressed={pressed} onClick={press}><Stamp size={12} /> 压这组</button>
    </div>
    {result.contradiction
      ? <p className="lab-alert">低字单独加垫能碰纸：{result.fineOnly.length} 种布垫能让细笔{result.fine?.glyph}读清，但配组字{partner?.glyph}已超过上限或被抬起——这一组没有合格的布垫方式。</p>
      : <p className="lab-note">{result.passing.length
        ? `${result.passing.length} 种布垫方式在读数误差内仍让细笔${result.fine?.glyph}与配组字${partner?.glyph}都清楚。`
        : '这一组在任何垫片厚度下都不能让两枚字同时清楚。'}</p>}
    {result.passing.length > 0 && <div className="lab-pairs">
      {result.passing.map(trial => <span key={trial.pads.join('/')} className="lab-pair">
        <b>{result.fine?.glyph} {padLabel(trial.pads[0])}</b>
        <b>{partner?.glyph} {padLabel(trial.pads[1])}</b>
        <small>余量 {trial.margin.toFixed(3)}</small>
      </span>)}
    </div>}
  </div>;
}

function LabProof({ sheet, group }: { sheet: Impression; group: 'edge' | 'middle' }) {
  const chart = chartOf(
    sheet.marks.map(mark => (mark ? { sortId: mark.sortId, turn: 0 as const, pad: mark.pad } : null)),
    sheet.pressure,
  );
  return <div className="lab-proof">
    <span className="lab-proof-head">这组压印读数 · 合力 {sheet.load} N</span>
    {chart ? <ChartTable chart={chart} compact /> : <p className="note">这组没有留下读数。</p>}
    <small>版位 {group === 'edge' ? '1 与 4' : '2 与 3'} 先试，再把同一布垫搬到整版。</small>
  </div>;
}
