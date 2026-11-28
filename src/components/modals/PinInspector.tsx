import React from 'react';
import { AlertTriangle, BookOpen, X } from 'lucide-react';
import { getICDefinition } from '../../ics';
import { useCircuitStore } from '../../store/circuitStore';
import { useSimulationStore } from '../../store/simulationStore';
import { useUIStore } from '../../store/uiStore';

export const PinInspector: React.FC = () => {
  const inspectedPin = useUIStore((s) => s.inspectedPin);
  const setInspectedPin = useUIStore((s) => s.setInspectedPin);
  const setDatasheetIcId = useUIStore((s) => s.setDatasheetIcId);
  const circuit = useCircuitStore((s) => s.circuit);
  const snapshot = useSimulationStore((s) => s.snapshot);

  if (!inspectedPin) return null;

  let pinType = 'terminal';
  let pinName = inspectedPin.label;
  let activeLow = false;
  let inspectedIcType: string | undefined;

  if (inspectedPin.icId && inspectedPin.pinNumber !== undefined) {
    const ic = circuit.ics.find((item) => item.id === inspectedPin.icId);
    inspectedIcType = ic?.icType;
    const def = ic ? getICDefinition(ic.icType) : undefined;
    const pinDef = def?.pins.find((p) => p.number === inspectedPin.pinNumber);
    if (pinDef) {
      pinType = pinDef.type;
      pinName = pinDef.name;
      activeLow = Boolean(pinDef.activeLow);
    }
  }

  const netId = snapshot.terminalToNet[inspectedPin.terminalId];
  const level = netId ? (snapshot.netLevels[netId] ?? 'Z') : 'Z';
  const relevantDiags = snapshot.diagnostics.filter(
    (d) =>
      (inspectedPin.icId && d.icId === inspectedPin.icId && (!d.pinNumber || d.pinNumber === inspectedPin.pinNumber)) ||
      (netId && d.netId === netId),
  );

  const badgeClass =
    level === '1'
      ? 'bg-red-500/20 text-red-500 border-red-500/40'
      : level === '0'
        ? 'bg-blue-500/20 text-blue-500 border-blue-500/40'
        : level === 'Z'
          ? 'bg-slate-500/20 text-slate-400 border-slate-500/40'
          : 'bg-amber-500/20 text-amber-500 border-amber-500/40';

  return (
    <div
      role="region"
      aria-label="Pin Inspector"
      className="absolute right-4 bottom-4 z-20 w-72 rounded-xl border border-slate-300 bg-white/95 p-3 shadow-xl backdrop-blur dark:border-slate-700 dark:bg-slate-900/95"
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
            Pin Inspector
          </div>
          <div className="mt-0.5 font-mono text-sm font-bold text-slate-900 dark:text-slate-100">
            {inspectedPin.pinNumber ? `Pin ${inspectedPin.pinNumber}: ` : ''}
            {pinName}
            {activeLow ? ' (active low)' : ''}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Type: <span className="font-mono">{pinType}</span>
            {netId ? ` • ${netId}` : ''}
          </div>
        </div>
        <button
          type="button"
          onClick={() => setInspectedPin(null)}
          className="rounded p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          aria-label="Close pin inspector"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-2.5 flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 dark:border-slate-800 dark:bg-slate-950/60">
        <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Logic Level</span>
        <span className={`rounded border px-2 py-0.5 font-mono text-xs font-bold ${badgeClass}`}>
          {level === '1' ? '1 (HIGH)' : level === '0' ? '0 (LOW)' : level === 'Z' ? 'Z (HI-Z)' : 'X (UNKNOWN)'}
        </span>
      </div>

      {inspectedIcType && (
        <button
          type="button"
          onClick={() => setDatasheetIcId(inspectedIcType)}
          className="mt-2 flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-500"
        >
          <BookOpen className="h-3.5 w-3.5" />
          View {inspectedIcType} Datasheet
        </button>
      )}

      {relevantDiags.length > 0 && (
        <ul className="mt-2 space-y-1">
          {relevantDiags.map((diag, idx) => (
            <li
              key={idx}
              className="flex items-start gap-1.5 rounded bg-amber-500/10 px-2 py-1 text-[11px] text-amber-700 dark:text-amber-300"
            >
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{diag.message}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
