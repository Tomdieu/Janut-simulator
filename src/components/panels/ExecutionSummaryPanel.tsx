import React, { useMemo } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  Clock,
  GitCommitHorizontal,
  Layers,
} from 'lucide-react';
import { Scene, SimulationStepRecord, ValidationIssue } from '../../types/flow';
import {
  buildExecutionSummary,
  formatDisplayValue,
  formatDurationMs,
  issueCategoryLabel,
  statusLabel,
  SummaryIssueEntry,
  SummaryPathEntry,
} from '../../engine/executionAnalysis';
import { branchLabelText } from './ExecutionDetailsCard';

interface ExecutionSummaryPanelProps {
  scene: Scene;
  stepRecords: SimulationStepRecord[];
  currentStepIndex: number;
  validationIssues?: ValidationIssue[];
  onSelectStep: (stepIndex: number) => void;
  onSelectNode?: (nodeId: string) => void;
}

const finalStatusLabel: Record<string, string> = {
  completed: 'Completed',
  completed_with_warnings: 'Completed with warnings',
  failed: 'Failed',
};

const finalStatusClass: Record<string, string> = {
  completed: 'ds-badge ds-badge-ok',
  completed_with_warnings: 'ds-badge ds-badge-warn',
  failed: 'ds-badge ds-badge-danger',
};

const StatTile: React.FC<{ label: string; value: string; tone?: 'default' | 'ok' | 'warn' | 'danger' }> = ({
  label,
  value,
  tone = 'default',
}) => {
  const valueTone =
    tone === 'danger'
      ? 'text-danger'
      : tone === 'warn'
      ? 'text-warn'
      : tone === 'ok'
      ? 'text-ok'
      : 'text-ink';
  return (
    <div className="rounded-md border border-line bg-subtle/60 px-2.5 py-2">
      <div className="text-[10px] uppercase tracking-[0.05em] text-faint">{label}</div>
      <div className={`mt-0.5 text-[14px] font-semibold font-mono tabular-nums ${valueTone}`}>
        {value}
      </div>
    </div>
  );
};

const IssueEntryRow: React.FC<{
  entry: SummaryIssueEntry;
  onSelectStep: (stepIndex: number) => void;
}> = ({ entry, onSelectStep }) => {
  const isError = entry.issue.severity === 'error';
  return (
    <button
      type="button"
      onClick={() => onSelectStep(entry.stepIndex)}
      className={`w-full text-left p-2.5 rounded-md border text-[11.5px] transition-colors hover:brightness-[0.99] ${
        isError
          ? 'border-[#f2c2be] bg-danger-soft text-danger'
          : 'border-[#ecd3a1] bg-warn-soft text-warn'
      }`}
    >
      <div className="flex items-center justify-between gap-2 mb-0.5">
        <span className="inline-flex items-center gap-1.5 font-medium min-w-0">
          {isError ? (
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          ) : (
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          )}
          <span className="truncate">{issueCategoryLabel(entry.issue.category)}</span>
        </span>
        <span className="font-mono text-[10.5px] shrink-0 opacity-80">
          step {entry.stepIndex + 1}
        </span>
      </div>
      <p className="leading-snug opacity-90 break-words">{entry.issue.message}</p>
      <div className="mt-1 text-[10.5px] opacity-75 truncate">
        {entry.nodeTitle}
      </div>
    </button>
  );
};

const PathRow: React.FC<{
  entry: SummaryPathEntry;
  isCurrent: boolean;
  onSelectStep: (stepIndex: number) => void;
}> = ({ entry, isCurrent, onSelectStep }) => {
  const statusIcon =
    entry.status === 'failed' ? (
      <AlertCircle className="w-3.5 h-3.5 text-danger shrink-0" />
    ) : entry.status === 'warning' ? (
      <AlertTriangle className="w-3.5 h-3.5 text-warn shrink-0" />
    ) : (
      <CheckCircle2 className="w-3.5 h-3.5 text-ok/80 shrink-0" />
    );
  return (
    <button
      type="button"
      onClick={() => onSelectStep(entry.stepIndex)}
      className={`w-full text-left px-3 py-2 flex items-start gap-2 transition-colors ${
        isCurrent ? 'bg-accent-soft/60' : 'hover:bg-subtle'
      }`}
    >
      <span
        className={`mt-0.5 w-5 h-5 rounded-full border flex items-center justify-center font-mono text-[9.5px] shrink-0 ${
          isCurrent
            ? 'bg-accent border-accent text-white'
            : 'bg-panel border-line text-muted'
        }`}
      >
        {entry.stepIndex + 1}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center justify-between gap-2">
          <span className="text-[12px] text-ink truncate">
            {entry.isParallelBranch && (
              <span className="text-[10px] font-mono text-faint mr-1">↳</span>
            )}
            {entry.nodeTitle}
          </span>
          <span className="flex items-center gap-1 shrink-0">
            {entry.branchTaken && (
              <span className="ds-badge ds-badge-accent h-4 px-1.5 text-[9.5px]">
                {branchLabelText(entry.branchTaken)}
              </span>
            )}
            {statusIcon}
          </span>
        </span>
        <span className="block text-[11px] text-muted leading-snug mt-0.5 truncate">
          {entry.summary}
        </span>
        <span className="block text-[10px] font-mono text-faint mt-0.5">
          {entry.isParallelBranch ? 'parallel branch' : 'step'} · {statusLabel(entry.status)}
          {entry.iterationNumber !== undefined ? ` · iteration ${entry.iterationNumber}` : ''}
        </span>
      </span>
      <ChevronRight className="w-3.5 h-3.5 text-faint shrink-0 mt-1" />
    </button>
  );
};

export const ExecutionSummaryPanel: React.FC<ExecutionSummaryPanelProps> = ({
  scene,
  stepRecords,
  currentStepIndex,
  validationIssues,
  onSelectStep,
  onSelectNode,
}) => {
  const summary = useMemo(
    () => buildExecutionSummary(scene, stepRecords, validationIssues),
    [scene, stepRecords, validationIssues]
  );

  if (stepRecords.length === 0) {
    return (
      <div className="p-5 text-[12.5px] text-muted leading-relaxed">
        No compiled steps yet. Add nodes and edges to the canvas to build a run summary.
      </div>
    );
  }

  const storeIds = new Set<string>([
    ...scene.nodes
      .filter((node) => node.type === 'data_store' || node.type === 'entity')
      .map((node) => node.id),
    ...Object.keys(summary.finalState),
  ]);
  const finalVariableEntries = Object.entries(summary.finalVariables);
  const currentStatusMismatch =
    summary.finalStatus === 'failed' && stepRecords[currentStepIndex]?.status !== 'failed';

  return (
    <div className="divide-y divide-line">
      {/* Final status */}
      <div className="p-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-7 h-7 rounded-md border border-line bg-subtle flex items-center justify-center shrink-0">
              <ClipboardList className="w-3.5 h-3.5 text-muted" />
            </span>
            <div className="min-w-0">
              <div className="ds-eyebrow">Run summary</div>
              <div className="text-[12.5px] font-medium text-ink truncate">{scene.title}</div>
            </div>
          </div>
          <span className={`${finalStatusClass[summary.finalStatus]} shrink-0`}>
            {finalStatusLabel[summary.finalStatus]}
          </span>
        </div>

        {summary.errors.length > 0 && (
          <button
            type="button"
            onClick={() => onSelectStep(summary.errors[0].stepIndex)}
            className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-md border border-[#f2c2be] bg-danger-soft text-danger text-[11.5px] font-medium"
          >
            <span className="inline-flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5" />
              {summary.errors.length} error{summary.errors.length === 1 ? '' : 's'} found
            </span>
            <span className="inline-flex items-center gap-0.5 text-[11px]">
              Jump to first
              <ChevronRight className="w-3 h-3" />
            </span>
          </button>
        )}

        <div className="grid grid-cols-2 gap-2">
          <StatTile label="Steps" value={String(summary.totalSteps)} />
          <StatTile label="Node runs" value={String(summary.totalNodeExecutions)} />
          <StatTile
            label="Duration"
            value={summary.hasDuration ? formatDurationMs(summary.totalDurationMs) : '—'}
          />
          <StatTile label="Succeeded" value={String(summary.successfulNodes)} tone="ok" />
          <StatTile
            label="Warnings"
            value={String(summary.warningNodes)}
            tone={summary.warningNodes > 0 ? 'warn' : 'default'}
          />
          <StatTile
            label="Failed"
            value={String(summary.failedNodes)}
            tone={summary.failedNodes > 0 ? 'danger' : 'default'}
          />
        </div>

        <div className="flex items-center gap-1.5 text-[11px] text-muted">
          <Clock className="w-3 h-3 text-faint" />
          <span>
            {currentStatusMismatch
              ? `Viewing step ${currentStepIndex + 1} — failure occurred later in the run.`
              : `Viewing step ${currentStepIndex + 1} of ${summary.totalSteps}.`}
          </span>
        </div>
      </div>

      {/* Errors and warnings */}
      {(summary.errors.length > 0 ||
        summary.warnings.length > 0 ||
        summary.validationIssues.length > 0) && (
        <div className="p-4 space-y-3">
          <div className="ds-eyebrow">Errors &amp; warnings</div>

          {summary.errors.length > 0 && (
            <div className="space-y-2">
              {summary.errors.map((entry, idx) => (
                <IssueEntryRow
                  key={`err-${idx}`}
                  entry={entry}
                  onSelectStep={onSelectStep}
                />
              ))}
            </div>
          )}

          {summary.warnings.length > 0 && (
            <div className="space-y-2">
              {summary.warnings.map((entry, idx) => (
                <IssueEntryRow
                  key={`warn-${idx}`}
                  entry={entry}
                  onSelectStep={onSelectStep}
                />
              ))}
            </div>
          )}

          {summary.validationIssues.length > 0 && (
            <div className="space-y-2">
              <div className="text-[10.5px] text-faint font-medium uppercase tracking-[0.05em]">
                Model configuration
              </div>
              {summary.validationIssues.map((issue) => (
                <button
                  key={issue.id}
                  type="button"
                  disabled={!issue.nodeId || !onSelectNode}
                  onClick={() => issue.nodeId && onSelectNode?.(issue.nodeId)}
                  className={`w-full text-left p-2.5 rounded-md border text-[11.5px] flex items-start gap-2 ${
                    issue.severity === 'error'
                      ? 'border-[#f2c2be] bg-danger-soft text-danger'
                      : 'border-[#ecd3a1] bg-warn-soft text-warn'
                  } ${issue.nodeId && onSelectNode ? 'hover:brightness-[0.99]' : ''}`}
                >
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span className="leading-snug break-words">{issue.message}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Execution path */}
      <div>
        <div className="px-4 pt-4 pb-2 flex items-center justify-between">
          <div className="ds-eyebrow">Execution path</div>
          <span className="font-mono text-[10.5px] text-faint">
            {summary.path.length} visit{summary.path.length === 1 ? '' : 's'}
          </span>
        </div>
        <div className="divide-y divide-line/70 border-t border-line/70">
          {summary.path.map((entry, idx) => (
            <PathRow
              key={`${entry.stepIndex}-${entry.nodeId}-${idx}`}
              entry={entry}
              isCurrent={entry.stepIndex === currentStepIndex}
              onSelectStep={onSelectStep}
            />
          ))}
        </div>
      </div>

      {/* Final state */}
      <div className="p-4 space-y-3">
        <div className="ds-eyebrow">Final state</div>
        {storeIds.size === 0 && finalVariableEntries.length === 0 && (
          <p className="text-[11.5px] text-muted">This model has no persisted state fields.</p>
        )}

        {[...storeIds].map((storeId) => {
          const values = summary.finalState[storeId] || {};
          const title = scene.nodes.find((n) => n.id === storeId)?.title || storeId;
          return (
            <div key={storeId} className="rounded-md border border-line bg-subtle/60 p-2.5">
              <button
                type="button"
                disabled={!onSelectNode}
                onClick={() => onSelectNode?.(storeId)}
                className={`text-[11.5px] font-medium text-ink mb-1 text-left ${
                  onSelectNode ? 'hover:text-accent transition-colors' : ''
                }`}
              >
                {title}
              </button>
              <div className="space-y-0.5">
                {Object.entries(values).map(([field, value]) => (
                  <div
                    key={field}
                    className="flex items-start justify-between gap-3 text-[11px] font-mono py-0.5"
                  >
                    <span className="text-muted">{field}</span>
                    <span
                      className="text-ink text-right break-words max-w-[170px]"
                      title={formatDisplayValue(value)}
                    >
                      {formatDisplayValue(value)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          );
        })}

        {finalVariableEntries.length > 0 && (
          <div className="rounded-md border border-line bg-subtle/60 p-2.5">
            <div className="text-[11.5px] font-medium text-ink mb-1">Runtime variables</div>
            <div className="space-y-0.5">
              {finalVariableEntries.map(([name, value]) => (
                <div
                  key={name}
                  className="flex items-start justify-between gap-3 text-[11px] font-mono py-0.5"
                >
                  <span className="text-muted">{name}</span>
                  <span className="text-ink text-right">{formatDisplayValue(value)}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {summary.path.length > 0 && (
          <div className="flex items-center gap-1.5 text-[10.5px] text-faint">
            <Layers className="w-3 h-3" />
            <GitCommitHorizontal className="w-3 h-3" />
            <span>Click any path row to jump to that step.</span>
          </div>
        )}
      </div>
    </div>
  );
};
