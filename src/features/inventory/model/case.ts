import type { Sort } from '../../../shared/document';

const drawers = [
  ['雨', '门', '开', '见', '月', '河'],
  ['落', '照', '山', '风', '日', '石'],
];

export const sorts: readonly Sort[] = drawers.flat().map((glyph, i) => ({
  id: 'sort-' + (i + 1),
  glyph,
}));

export type SortSpec = {
  height: number;
  width: number;
  contactArea: number;
  fine: boolean;
  readableMin: number;
  legibleMax: number;
  indentLimit: number;
};

export const heightStep = 0.01;
export const widthStep = 0;

const specs: readonly SortSpec[] = [
  { height: 39.90, width: 20, contactArea: 18, fine: true, readableMin: 0.11, legibleMax: 0.22, indentLimit: 0.20 },
  { height: 40.08, width: 22, contactArea: 28, fine: false, readableMin: 0.06, legibleMax: 0.27, indentLimit: 0.24 },
  { height: 39.96, width: 22, contactArea: 26, fine: false, readableMin: 0.06, legibleMax: 0.27, indentLimit: 0.24 },
  { height: 39.88, width: 20, contactArea: 24, fine: false, readableMin: 0.06, legibleMax: 0.27, indentLimit: 0.24 },
  { height: 40.04, width: 20, contactArea: 26, fine: true, readableMin: 0.11, legibleMax: 0.22, indentLimit: 0.20 },
  { height: 39.92, width: 24, contactArea: 25, fine: false, readableMin: 0.06, legibleMax: 0.27, indentLimit: 0.24 },
  { height: 40.10, width: 21, contactArea: 30, fine: false, readableMin: 0.06, legibleMax: 0.27, indentLimit: 0.24 },
  { height: 40.00, width: 24, contactArea: 30, fine: false, readableMin: 0.06, legibleMax: 0.27, indentLimit: 0.24 },
  { height: 39.86, width: 22, contactArea: 23, fine: false, readableMin: 0.06, legibleMax: 0.27, indentLimit: 0.24 },
  { height: 39.94, width: 20, contactArea: 20, fine: true, readableMin: 0.11, legibleMax: 0.22, indentLimit: 0.20 },
  { height: 40.02, width: 21, contactArea: 19, fine: false, readableMin: 0.06, legibleMax: 0.27, indentLimit: 0.24 },
  { height: 39.80, width: 22, contactArea: 22, fine: false, readableMin: 0.06, legibleMax: 0.27, indentLimit: 0.24 },
];

export const sortSpecs: readonly SortSpec[] = specs;

export function getSort(id: string) {
  return sorts.find(sort => sort.id === id);
}

export function getSortSpec(id: string): SortSpec | undefined {
  const index = sorts.findIndex(sort => sort.id === id);
  return index === -1 ? undefined : sortSpecs[index];
}

export function sameWidthSorts(id: string): readonly Sort[] {
  const spec = getSortSpec(id);
  if (!spec) return [];
  return sorts.filter(sort => sort.id !== id && getSortSpec(sort.id)?.width === spec.width);
}
