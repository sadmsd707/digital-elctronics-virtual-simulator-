import React, { useMemo, useState } from 'react';
import { Activity, Pause, Play, StepForward, X, ZoomIn, ZoomOut } from 'lucide-react';
import { useCircuitStore } from '../../store/circuitStore';
import { useSimulationStore } from '../../store/simulationStore';
import { useUIStore } from '../../store/uiStore';

const CHANNEL_COLORS = [
  '#ef4444',
  '#2563eb',
  '#16a34a',
  '#d97706',
  '#9333ea',
  '#0891b2',
  '#db2777',
  '#4f46e5',
];

export const LogicAnalyzer: React.FC = () => {
  const showAnalyzer = useUIStore((s) => s.showAnalyzer);
  const toggleAnalyzer = useUIStore((s) => s.toggleAnalyzer);

  const simulationMode = useCircuitStore((s) => s.circuit.simulationMode);
  const setSimulationMode = useCircuitStore((s) => s.setSimulationMode);

  const snapshot = useSimulationStore((s) => s.snapshot);
  const probedChannels = useSimulationStore((s) => s.probedChannels);
  const analyzerPaused = useSimulationStore((s) => s.analyzerPaused);
  const toggleAnalyzerPaused = useSimulationStore((s) => s.toggleAnalyzerPaused);
  const removeProbeChannel = useSimulationStore((s) => s.removeProbeChannel);
  const stepDelayEvent = useSimulationStore((s) => s.stepDelayEvent);

  const [sampleZoom, setSampleZoom] = useState(1);

  // Build step-by-step sample history per probed net
  const { pointsByNet, stepLabels } = useMemo(() => {
    const transitions = snapshot.recentTransitions;
    const uniqueTimes = Array.from(new Set([0, ...transitions.map((t) => t.timeNs), snapshot.timeNs])).sort(
      (a, b) => a - b,
    );
    const windowTimes = uniqueTimes.slice(-24);
    const map: Record<string, string[]> = {};

    for (const ch of probedChannels) {
      const chTransitions = transitions.filter((t) => t.netId === ch.netId);
      const currentLevel = snapshot.netLevels[ch.netId] ?? 'Z';
      const vals: string[] = [];

      for (const t of windowTimes) {
        let last = chTransitions[0]?.level ?? currentLevel;
        for (const tr of chTransitions) {
          if (tr.timeNs <= t) last = tr.level;
        }
        vals.push(last);
      }
      map[ch.netId] = vals;
    }

    return { pointsByNet: map, stepLabels: windowTimes };
  }, [probedChannels, snapshot.netLevels, snapshot.recentTransitions, snapshot.timeNs]);

  if (!showAnalyzer) return null;

  const colW = Math.round(32 * sampleZoom);
  const chartW = Math.max(480, stepLabels.length * colW);

  return (
    <section
      aria-label="Logic Analyzer Waveform Panel"
      className="flex h-56 shrink-0 flex-col border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex items-center justify-between border-b border-slate-200 px-3 py-1.5 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-100">
            <Activity className="h-3.5 w-3.5 text-sky-600" />
            Logic Analyzer ({probedChannels.length}/8 channels)
          </span>

          <div className="flex items-center gap-1 rounded border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setSimulationMode('instant')}
              className={`rounded px-2 py-0.5 text-[11px] font-medium ${
                simulationMode === 'instant'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                  : 'text-slate-500'
              }`}
            >
              Instant
            </button>
            <button
              type="button"
              onClick={() => setSimulationMode('delay')}
              className={`rounded px-2 py-0.5 text-[11px] font-medium ${
                simulationMode === 'delay'
                  ? 'bg-sky-600 text-white shadow-xs'
                  : 'text-slate-500'
              }`}
            >
              Delay ({snapshot.timeNs}ns)
            </button>
          </div>

          {simulationMode === 'delay' && (
            <button
              type="button"
              onClick={stepDelayEvent}
              className="inline-flex items-center gap-1 rounded bg-sky-600 px-2 py-0.5 text-[11px] font-semibold text-white hover:bg-sky-500"
            >
              <StepForward className="h-3 w-3" />
              Step Event ({snapshot.pendingEventCount})
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={toggleAnalyzerPaused}
            className="inline-flex items-center gap-1 rounded border border-slate-200 px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            {analyzerPaused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
            {analyzerPaused ? 'Resume' : 'Pause'}
          </button>
          <button
            type="button"
            onClick={() => setSampleZoom((z) => Math.max(0.5, z - 0.25))}
            className="rounded p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Zoom out waveform"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setSampleZoom((z) => Math.min(2.5, z + 0.25))}
            className="rounded p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Zoom in waveform"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={toggleAnalyzer}
            className="rounded p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Close logic analyzer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {probedChannels.length === 0 ? (
        <div className="flex flex-1 items-center justify-center text-xs text-slate-500 dark:text-slate-400">
          Select the <span className="mx-1 font-semibold text-sky-600">Probe</span> tool on the toolbar and click up to 8 IC pins or sockets to capture live waveforms.
        </div>
      ) : (
        <div className="flex flex-1 overflow-auto">
          <div className="w-52 shrink-0 border-r border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950/60">
            {probedChannels.map((ch, idx) => {
              const lvl = snapshot.netLevels[ch.netId] ?? 'Z';
              return (
                <div
                  key={ch.netId}
                  className="flex h-7 items-center justify-between border-b border-slate-200/70 px-2 text-[11px] dark:border-slate-800"
                >
                  <span className="flex min-w-0 items-center gap-1.5">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: CHANNEL_COLORS[idx % CHANNEL_COLORS.length] }}
                    />
                    <span className="truncate font-mono font-medium text-slate-800 dark:text-slate-200">
                      {ch.label}
                    </span>
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="font-mono font-bold text-slate-600 dark:text-slate-400">
                      {lvl}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeProbeChannel(ch.netId)}
                      className="text-slate-400 hover:text-rose-500"
                      aria-label={`Remove ${ch.label}`}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                </div>
              );
            })}
          </div>

          <div className="flex-1 overflow-x-auto bg-white dark:bg-slate-950">
            <svg width={chartW} height={probedChannels.length * 28 + 20}>
              {probedChannels.map((ch, rowIdx) => {
                const vals = pointsByNet[ch.netId] ?? [];
                const yTop = rowIdx * 28 + 5;
                const yBot = rowIdx * 28 + 23;
                const yMid = rowIdx * 28 + 14;
                const color = CHANNEL_COLORS[rowIdx % CHANNEL_COLORS.length]!;

                const segs: string[] = [];
                vals.forEach((v, i) => {
                  const x0 = i * colW;
                  const x1 = (i + 1) * colW;
                  const y = v === '1' ? yTop : v === '0' ? yBot : yMid;
                  if (i === 0) {
                    segs.push(`M ${x0} ${y} L ${x1} ${y}`);
                  } else {
                    segs.push(`L ${x0} ${y} L ${x1} ${y}`);
                  }
                });

                return (
                  <g key={ch.netId}>
                    <line
                      x1={0}
                      y1={(rowIdx + 1) * 28}
                      x2={chartW}
                      y2={(rowIdx + 1) * 28}
                      stroke="#e2e8f0"
                      strokeWidth={0.8}
                    />
                    <path
                      d={segs.join(' ')}
                      fill="none"
                      stroke={color}
                      strokeWidth={2}
                      strokeLinejoin="miter"
                    />
                  </g>
                );
              })}

              {/* Time axis */}
              {stepLabels.map((t, idx) => (
                <text
                  key={idx}
                  x={idx * colW + 4}
                  y={probedChannels.length * 28 + 14}
                  fontSize={9}
                  className="fill-slate-400 font-mono"
                >
                  {t}ns
                </text>
              ))}
            </svg>
          </div>
        </div>
      )}
    </section>
  );
};
