import { chapters, readProof, type Reading } from '../features/clues';
import { snapshotTemplate, templateMatches, templatePlate, trialPlate, runLab, defaultLabPair } from '../features/chart';
import { sorts } from '../features/inventory';
import { editPlate, emptyPlate } from '../features/layout';
import { pullImpression } from '../features/press';
import { addMilestone, canEnter, initialChapter, readArchive, readTemplates, writeTemplates } from '../features/progress';
import type { ChartCommand, PlateCommand, PressCommand } from '../shared/commands';
import type { Impression, Ink, Milestone, Plate, StoredTemplate } from '../shared/document';

export type Session = {
  chapter: number;
  plate: Plate;
  pressure: number;
  ink: Ink;
  sheet: Impression | null;
  labSheet: Impression | null;
  labGroup: 'edge' | 'middle' | null;
  milestones: readonly Milestone[];
  templates: readonly StoredTemplate[];
  stale: boolean;
  result: Reading | null;
  notice: string | null;
  latestTemplate: string | null;
};

export type Action =
  | { type: 'plate'; command: PlateCommand }
  | { type: 'press'; command: PressCommand }
  | { type: 'enter'; index: number }
  | { type: 'chart'; command: ChartCommand };

export function startSession(): Session {
  const milestones = readArchive();
  const templates = readTemplates();
  const chapter = initialChapter(chapters, milestones);
  let plate = emptyPlate();
  if (chapter === 0) {
    plate = editPlate(plate, { type: 'place', sortId: 'sort-2', slot: 0 }, sorts);
    plate = editPlate(plate, { type: 'place', sortId: 'sort-3', slot: 1 }, sorts);
  }
  return {
    chapter, plate, pressure: 62, ink: 'carbon', sheet: null, labSheet: null, labGroup: null,
    milestones, templates, stale: false, result: null, notice: null, latestTemplate: null,
  };
}

function nextTemplateId(templates: readonly StoredTemplate[]) {
  return 'template-' + (templates.length + 1) + '-' + Date.now().toString(36);
}

export function routeAction(state: Session, action: Action): Session {
  if (action.type === 'enter') {
    if (action.index === state.chapter || state.plate.some(Boolean) || !canEnter(chapters, state.milestones, action.index)) return state;
    return { ...state, chapter: action.index, sheet: null, labSheet: null, labGroup: null, stale: false, result: null, notice: null };
  }
  if (action.type === 'plate') {
    const plate = editPlate(state.plate, action.command, sorts);
    return plate === state.plate ? state
      : { ...state, plate, stale: Boolean(state.sheet), result: null, notice: null };
  }
  if (action.type === 'chart') {
    const command = action.command;
    if (command.type === 'save') {
      if (!state.sheet || state.stale) return { ...state, notice: '先拉杆压出实测读数，再收起垫片图。' };
      const snapshot = snapshotTemplate(nextTemplateId(state.templates), chapters[state.chapter].id, state.plate, state.sheet?.pressure ?? state.pressure);
      if (!snapshot) return state;
      const templates = [...state.templates, snapshot];
      writeTemplates(templates);
      return { ...state, templates, latestTemplate: snapshot.id, notice: `垫片图已收起：${snapshot.minPressure}–${snapshot.maxPressure} 磅内清楚。` };
    }
    if (command.type === 'apply') {
      const template = state.templates.find(item => item.id === command.id);
      const plate = template ? templatePlate(template, state.plate) : null;
      if (!template || !plate) return state;
      const changed = plate.some((placement, index) => (placement?.pad ?? 0) !== (state.plate[index]?.pad ?? 0));
      if (!changed) return { ...state, notice: '这版已按该垫片图铺好，无需重复。' };
      const aligned = templateMatches(template, state.plate);
      return {
        ...state, plate, stale: Boolean(state.sheet), result: null,
        notice: aligned ? '垫片已按旧图复位，重新压印再验。' : '模板与现在在版的字不完全相同，只按位铺了垫片；先验一次再信读数。',
      };
    }
    if (command.type === 'lab') {
      const pair = defaultLabPair(sorts);
      if (!pair.fine || !pair.partner) return state;
      const report = runLab(command.group, pair.fine, pair.partner, state.pressure);
      const best = report.passing[0];
      const plate = trialPlate(report, best?.pads);
      return {
        ...state,
        labSheet: pullImpression(plate, sorts, state.pressure, state.ink),
        labGroup: command.group,
        notice: best
          ? `${command.group === 'edge' ? '两端' : '中间'}一组已压印，采用 ${best.pads.map(pad => pad.toFixed(2)).join(' / ')} 这组垫片。`
          : `${command.group === 'edge' ? '两端' : '中间'}一组没有合格布垫，压印仍记下读数供对照。`,
      };
    }
    const templates = state.templates.filter(item => item.id !== command.id);
    writeTemplates(templates);
    return { ...state, templates, notice: '这张垫片图已从案上收起。' };
  }
  const command = action.command;
  if (command.type === 'pressure') {
    return { ...state, pressure: command.value, stale: Boolean(state.sheet), result: null, notice: null };
  }
  if (command.type === 'ink') {
    return command.ink === state.ink ? state
      : { ...state, ink: command.ink, stale: Boolean(state.sheet), result: null, notice: null };
  }
  if (command.type === 'print') {
    if (!state.plate.some(Boolean)) return state;
    return {
      ...state,
      sheet: pullImpression(state.plate, sorts, state.pressure, state.ink),
      stale: false, result: null, notice: null,
    };
  }
  if (!state.sheet || state.stale) return state;
  const chapter = chapters[state.chapter];
  const result = state.sheet.marks.every(mark => mark && mark.status === 'clear')
    ? readProof(chapter, state.sheet)
    : { passed: false, message: contactMessage(state.sheet) };
  const milestones = result.passed ? addMilestone(state.milestones, chapter.id, state.sheet) : state.milestones;
  return { ...state, result, milestones };
}

function contactMessage(sheet: Impression) {
  const off = sheet.marks.find(mark => mark && mark.status !== 'clear');
  if (!off) return '纸面读数还不到清楚的阈值。';
  const slot = sheet.marks.findIndex(mark => mark === off) + 1;
  const why = off.status === 'lifted' ? '没有碰到纸，换薄一点的垫片或加大压力'
    : off.status === 'faint' ? '压痕太浅，读数低于可读阈值'
      : off.status === 'over' ? '压痕超过该字上限'
        : '笔画被压宽';
  return `纸上第 ${slot} 格「${off.glyph}」${why}。先看压痕读数再调垫片。`;
}
