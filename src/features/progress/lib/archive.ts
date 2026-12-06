import type { Impression, Milestone, StoredTemplate } from '../../../shared/document';

const storageKey = 'typepress-jdk060.proofs.v1';
const templateKey = 'typepress-jdk060.templates.v1';

function isSheet(value: unknown): value is Impression {
  if (!value || typeof value !== 'object') return false;
  const sheet = value as Partial<Impression>;
  return sheet.grade === 'clear' && ['carbon', 'cinnabar'].includes(sheet.ink ?? '')
    && typeof sheet.pressure === 'number' && Array.isArray(sheet.marks) && sheet.marks.length === 4
    && sheet.marks.every(mark => mark && typeof mark.glyph === 'string' && mark.turn === 0
      && typeof mark.sortId === 'string' && Number.isInteger(mark.sourceSlot));
}

export function readArchive(): Milestone[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(storageKey) || '[]');
    return Array.isArray(parsed) ? parsed.filter((item): item is Milestone =>
      typeof item?.chapterId === 'string' && isSheet(item.sheet),
    ) : [];
  } catch {
    return [];
  }
}

export function writeArchive(items: readonly Milestone[]) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(items));
  } catch {
    return false;
  }
  return true;
}

function isTemplate(value: unknown): value is StoredTemplate {
  if (!value || typeof value !== 'object') return false;
  const item = value as Partial<StoredTemplate>;
  return item.version === 2 && typeof item.id === 'string' && typeof item.chapterId === 'string'
    && typeof item.pressure === 'number' && typeof item.minPressure === 'number'
    && typeof item.maxPressure === 'number' && Array.isArray(item.pads) && item.pads.length === 4
    && item.pads.every(pad => typeof pad === 'number')
    && Array.isArray(item.glyphs) && item.glyphs.length === 4
    && Array.isArray(item.sortIds) && item.sortIds.length === 4
    && Array.isArray(item.turns) && item.turns.length === 4
    && Array.isArray(item.slots) && item.slots.every(slot =>
      slot && typeof slot.glyph === 'string' && typeof slot.sortId === 'string'
      && typeof slot.pad === 'number' && typeof slot.depth === 'number');
}

export function readTemplates(): StoredTemplate[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(templateKey) || '[]');
    return Array.isArray(parsed) ? parsed.filter(isTemplate) : [];
  } catch {
    return [];
  }
}

export function writeTemplates(items: readonly StoredTemplate[]) {
  try {
    localStorage.setItem(templateKey, JSON.stringify(items));
  } catch {
    return false;
  }
  return true;
}
