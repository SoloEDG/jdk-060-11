import { Grid2X2 } from 'lucide-react';
import type { Plate } from '../../../shared/document';
import { partitionCase } from '../lib/availability';
import { getSortSpec, sorts } from '../model/case';

export function SortCase({ plate, selected, choose }: {
  plate: Plate; selected: string | null; choose: (id: string) => void;
}) {
  const inventory = partitionCase(sorts, plate);
  const free = inventory.filter(sort => sort.slot === undefined).length;
  return <section className="panel bin">
    <div className="panel-head"><h2><Grid2X2 size={17} /> 活字字箱</h2><span>{free} / {sorts.length} 可用</span></div>
    <div className="drawer">{inventory.map(sort => {
      const spec = getSortSpec(sort.id);
      return <button
        key={sort.id}
        type="button"
        className={spec?.fine ? 'sort fine' : 'sort'}
        aria-label={`取字「${sort.glyph}」·高 ${spec ? spec.height.toFixed(2) : ''}mm·宽 ${spec ? spec.width : ''}mm`}
        aria-pressed={selected === sort.id}
        disabled={sort.slot !== undefined}
        onClick={() => choose(sort.id)}
      >
        <strong>{sort.glyph}</strong>
        <small>{sort.slot === undefined ? `${spec?.height.toFixed(2)} / ${spec?.width}宽` : '在版'}</small>
      </button>;
    })}</div>
    <p className="note">细笔字（虚线框）只在窄区间清楚。选字后点空格放入，再为它挑垫片。</p>
  </section>;
}
