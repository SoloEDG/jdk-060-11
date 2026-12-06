import { ArrowLeft, ArrowRight, BoxSelect, Layers, RotateCw, Undo2, X } from 'lucide-react';
import type { PlateCommand } from '../../../shared/commands';
import type { Plate, Sort } from '../../../shared/document';
import { padLabel, padOptions } from '../../../shared/pads';
import { describeTurn, turnDegrees } from '../../../shared/turn';
import { getSortSpec } from '../../inventory';
import { slotLabel } from '../lib/letterGeometry';

export function PlatePanel({ plate, sorts, activeSlot, chooseSlot, command, holding }: {
  plate: Plate; sorts: readonly Sort[]; activeSlot: number; chooseSlot: (index: number) => void;
  command: (command: PlateCommand) => void; holding: boolean;
}) {
  const item = plate[activeSlot];
  const spec = item ? getSortSpec(item.sortId) : undefined;
  return <section className="panel matrix">
    <div className="panel-head"><h2><BoxSelect size={18} /> 排版台</h2><span>字面朝上 · 左右镜像</span></div>
    <div className="chase">
      <div className="chase-meta"><span>← 左端</span><span>四格印框</span><span>右端 →</span></div>
      <div className="slots">
        {plate.map((placement, index) => {
          const sort = placement && sorts.find(sort => sort.id === placement.sortId);
          return <button
            key={index}
            type="button"
            aria-label={`${slotLabel(index)}${sort && placement ? `「${sort.glyph}」${describeTurn(placement.turn)}·垫片${padLabel(placement.pad)}` : '，空格'}`}
            aria-pressed={activeSlot === index}
            className={placement ? 'slot filled' : 'slot'}
            onClick={() => chooseSlot(index)}
          >
            <b aria-hidden="true" style={placement ? { transform: `rotate(${turnDegrees(placement.turn)}deg) scaleX(-1)` } : {}}>{sort?.glyph || '＋'}</b>
            {placement && placement.pad !== 0 && <span className="slot-pad">{placement.pad.toFixed(2)}</span>}
            <small>{(index + 1).toString().padStart(2, '0')}</small>
          </button>;
        })}
      </div>
    </div>
    <div className="plate-pad">
      <label><Layers size={15} /> 版位 {String(activeSlot + 1).padStart(2, '0')} 垫片</label>
      <div className="pad-choices">{padOptions.map(option => <button
        key={option.id}
        type="button"
        aria-pressed={item ? item.pad === option.thickness : option.thickness === 0}
        disabled={!item}
        onClick={() => command({ type: 'pad', slot: activeSlot, value: option.thickness })}
      >{option.label}</button>)}</div>
      {spec && <p className="note">字高 {spec.height.toFixed(2)} mm · 宽 {spec.width} mm · 接触面积 {spec.contactArea} mm² · 可读 {spec.readableMin.toFixed(2)}–{spec.legibleMax.toFixed(2)} mm · 最深 {spec.indentLimit.toFixed(2)} mm</p>}
    </div>
    <div className="plate-tools">
      <button type="button" disabled={!item} onClick={() => command({ type: 'rotate', slot: activeSlot })}><RotateCw size={16} /> 转 90°</button>
      <button type="button" aria-label="左移字块" disabled={!item || activeSlot === 0} onClick={() => command({ type: 'swap', from: activeSlot, to: activeSlot - 1 })}><ArrowLeft size={17} /></button>
      <button type="button" aria-label="右移字块" disabled={!item || activeSlot === plate.length - 1} onClick={() => command({ type: 'swap', from: activeSlot, to: activeSlot + 1 })}><ArrowRight size={17} /></button>
      <button type="button" disabled={!item} onClick={() => command({ type: 'return', slot: activeSlot })}><Undo2 size={16} /> 回箱</button>
      <button type="button" disabled={!plate.some(Boolean)} onClick={() => command({ type: 'clear' })}><X size={16} /> 拆版</button>
    </div>
    <p className="note">{holding ? '已取字，选择空格落块。' : '纸上的阅读顺序与版位顺序相反。垫片只改变该版位的高度，压板会把负荷重新分配。'}</p>
  </section>;
}
