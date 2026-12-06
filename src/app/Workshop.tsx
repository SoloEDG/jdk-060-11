import { useEffect, useMemo, useReducer, useState } from 'react';
import { CluePanel, chapters } from '../features/clues';
import { AuditPanel, ChartPanel, LabPanel, auditCandidates, auditPositions, catalogueLabs, chartOf, defaultLabPair } from '../features/chart';
import { SortCase, getSort, sorts } from '../features/inventory';
import { PlatePanel } from '../features/layout';
import { PressPanel } from '../features/press';
import { ProgressTrack, writeArchive } from '../features/progress';
import type { ChartCommand, PlateCommand, PressCommand } from '../shared/commands';
import { WorkshopHeader } from './WorkshopHeader';
import { routeAction, startSession } from './session';

export function Workshop() {
  const [state, dispatch] = useReducer(routeAction, undefined, startSession);
  const [slot, selectSlot] = useState(0);
  const [sort, selectSort] = useState<string | null>(null);
  const [archived, setArchived] = useState<string | null>(null);
  const [template, selectTemplate] = useState<string | null>(() => state.templates[state.templates.length - 1]?.id ?? null);
  const [substitute, selectSubstitute] = useState<string | null>(null);
  const [auditSlot, selectAuditSlot] = useState<number | null>(null);
  const chapter = chapters[state.chapter];
  const archiveSheet = state.milestones.find(item => item.chapterId === archived)?.sheet;
  const finished = state.milestones.some(item => item.chapterId === chapter.id);
  const full = state.milestones.length === chapters.length;
  const chart = archiveSheet || !state.sheet || state.stale ? null : chartOf(state.plate, state.sheet.pressure);
  const labPair = useMemo(() => defaultLabPair(sorts), []);
  const catalogue = useMemo(
    () => catalogueLabs(labPair.fine, labPair.partner, state.pressure),
    [labPair, state.pressure],
  );
  const activeTemplate = state.templates.find(item => item.id === template) ?? null;
  const auditSort = activeTemplate
    ? activeTemplate.sortIds[auditSlot ?? slot] ?? activeTemplate.sortIds.find(Boolean) ?? null
    : null;
  const auditSet = auditCandidates(auditSort);
  const auditTarget = substitute && auditSet.some(candidate => candidate.id === substitute)
    ? substitute
    : auditSet[0]?.id ?? null;
  const plan = activeTemplate && auditTarget ? auditPositions(activeTemplate, auditTarget) : null;

  useEffect(() => { writeArchive(state.milestones); }, [state.milestones]);

  function routePlate(command: PlateCommand) {
    setArchived(null);
    if (command.type === 'swap') selectSlot(command.to);
    if (command.type === 'clear') selectSort(null);
    dispatch({ type: 'plate', command });
  }

  function chooseSlot(index: number) {
    selectSlot(index);
    if (sort && !state.plate[index]) {
      routePlate({ type: 'place', sortId: sort, slot: index });
      selectSort(null);
    }
  }

  function routePress(command: PressCommand) {
    setArchived(null);
    dispatch({ type: 'press', command });
  }

  function routeChart(command: ChartCommand) {
    dispatch({ type: 'chart', command });
  }

  function saveTemplate() {
    selectSubstitute(null);
    routeChart({ type: 'save' });
  }

  useEffect(() => {
    if (state.latestTemplate) selectTemplate(state.latestTemplate);
  }, [state.latestTemplate]);

  function toggleTemplate(id: string | null) {
    selectTemplate(current => (current === id ? null : id));
    selectSubstitute(null);
  }

  function pressLab(group: 'edge' | 'middle') {
    selectTemplate(null);
    dispatch({ type: 'chart', command: { type: 'lab', group } });
  }

  function enter(index: number) {
    if (index === state.chapter) return;
    selectSlot(0);
    selectSort(null);
    setArchived(null);
    dispatch({ type: 'enter', index });
  }

  return <main className="workshop">
    <WorkshopHeader chapter={chapter} index={state.chapter} finished={finished} />
    <div className="workbench">
      <aside className="column">
        <CluePanel chapter={chapter} />
        <SortCase plate={state.plate} selected={sort} choose={id => selectSort(sort === id ? null : id)} />
        <LabPanel catalogue={catalogue} pressure={state.pressure} run={pressLab} labSheet={state.labSheet} labGroup={state.labGroup} />
      </aside>
      <div className="column central">
        <PlatePanel plate={state.plate} sorts={sorts} activeSlot={slot} chooseSlot={chooseSlot} command={routePlate} holding={sort !== null} />
        <div className={'receipt ' + (state.result?.passed ? 'passed' : 'neutral')} role="status">
          <strong>{full ? '册匣已解' : state.result?.passed ? '验印通过' : '印坊提示'}</strong>
          <span>{state.result?.message ?? state.notice ?? (full ? '三张过关样张已入藏。' : sort ? `已取「${getSort(sort)?.glyph}」，点版面空格放入。` : '每次拉杆留下独立样张，读数与垫片图同页。')}</span>
        </div>
        <ChartPanel chart={chart} templates={state.templates} active={template} canSave={Boolean(chart) && Boolean(state.sheet) && !state.stale} save={saveTemplate}
          apply={id => { routeChart({ type: 'apply', id }); setArchived(null); selectSubstitute(null); }}
          forget={id => { routeChart({ type: 'forget', id }); if (template === id) selectTemplate(null); selectSubstitute(null); }}
          toggle={() => toggleTemplate(activeTemplate ? null : state.templates[state.templates.length - 1]?.id ?? null)} />
        {activeTemplate && <AuditPanel plan={plan} picked={auditTarget} onPick={selectSubstitute} candidates={auditSet}
          positions={activeTemplate.sortIds} activeSlot={auditSlot ?? slot} onSlot={index => { selectAuditSlot(index); selectSubstitute(null); }} />}
        <ProgressTrack chapters={chapters} milestones={state.milestones} active={state.chapter} enter={enter} viewSheet={setArchived} reviewing={archived} blocked={state.plate.some(Boolean)} />
      </div>
      <PressPanel pressure={state.pressure} ink={state.ink} sheet={archiveSheet ?? state.sheet} chart={archiveSheet ? null : chart}
        command={routePress} canPrint={state.plate.some(Boolean)} stale={state.stale && !archiveSheet} viewingArchive={Boolean(archiveSheet)} />
    </div>
  </main>;
}
