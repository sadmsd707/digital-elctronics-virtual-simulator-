import React from 'react';
import { X, Cpu, Star } from 'lucide-react';
import { getICDefinition } from '../../ics';
import type { PinDefinition } from '../../ics/schema';
import { useUIStore } from '../../store/uiStore';
import { TruthTablePanel } from './TruthTableModal';

function pinBadgeColor(pin: PinDefinition): string {
  switch (pin.type) {
    case 'power':
      return '#ef4444';
    case 'gnd':
      return '#2563eb';
    case 'nc':
      return '#94a3b8';
    case 'open-collector':
      return '#f59e0b';
    case 'output':
    case 'tristate':
      return '#10b981';
    default:
      return '#0284c7';
  }
}

export const DatasheetModal: React.FC = () => {
  const datasheetIcId = useUIStore((s) => s.datasheetIcId);
  const setDatasheetIcId = useUIStore((s) => s.setDatasheetIcId);
  const setPlacingIcType = useUIStore((s) => s.setPlacingIcType);

  if (!datasheetIcId) return null;
  const ic = getICDefinition(datasheetIcId);
  if (!ic) return null;

  const halfPins = ic.pins.length / 2;
  const leftPins = ic.pins.slice(0, halfPins);
  const rightPins = ic.pins.slice(halfPins).reverse(); // top-to-bottom on right side: N down to N/2+1
  const svgHeight = 64 + halfPins * 34;

  const fnRows = ic.datasheet?.functionTable ?? [];
  const fnInputKeys = fnRows.length > 0 ? Object.keys(fnRows[0]!.inputs) : [];
  const fnOutputKeys = fnRows.length > 0 ? Object.keys(fnRows[0]!.outputs) : [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={`${ic.id} Datasheet`}
    >
      <div className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <Cpu className="h-5 w-5 text-sky-600 dark:text-sky-400" />
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-mono text-lg font-bold text-slate-900 dark:text-slate-100">
                  {ic.id}
                </h2>
                {ic.premium && <Star className="h-4 w-4 fill-amber-400 text-amber-500" />}
                <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  {ic.package}
                </span>
                <span className="rounded bg-sky-100 px-2 py-0.5 text-xs font-semibold text-sky-700 dark:bg-sky-900/40 dark:text-sky-300">
                  VCC={ic.vccPin}, GND={ic.gndPin}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">{ic.description}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setPlacingIcType(ic.id);
                setDatasheetIcId(null);
              }}
              className="rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-500"
            >
              Place IC
            </button>
            <button
              type="button"
              onClick={() => setDatasheetIcId(null)}
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
              aria-label="Close datasheet"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="grid flex-1 grid-cols-1 gap-5 overflow-y-auto p-5 md:grid-cols-2">
          {/* Left: SVG DIP Pinout Diagram */}
          <div className="flex flex-col items-center rounded-xl border border-slate-200 bg-slate-50 p-5 dark:border-slate-800 dark:bg-slate-950/60">
            <h3 className="mb-3 text-xs font-bold tracking-wider text-slate-500 uppercase dark:text-slate-400">
              Top View DIP Pinout
            </h3>
            <svg width={360} height={svgHeight} viewBox={`0 0 360 ${svgHeight}`}>
              {/* Chip Package Body */}
              <rect
                x={130}
                y={22}
                width={100}
                height={svgHeight - 40}
                rx={7}
                fill="#1e293b"
                stroke="#475569"
                strokeWidth={2}
              />
              <circle cx={180} cy={22} r={8} fill="#0f172a" stroke="#475569" strokeWidth={1.5} />
              <circle cx={144} cy={36} r={3.5} fill="#e2e8f0" />
              <text
                x={180}
                y={svgHeight / 2 + 5}
                textAnchor="middle"
                fontSize={15}
                fontWeight={800}
                fill="#f8fafc"
                className="font-mono"
              >
                {ic.id}
              </text>

              {/* Left pins 1..N/2 */}
              {leftPins.map((pin, idx) => {
                const y = 44 + idx * 34;
                const color = pinBadgeColor(pin);
                return (
                  <g key={pin.number}>
                    <rect x={110} y={y - 7} width={20} height={14} rx={2.5} fill="#cbd5e1" />
                    <text
                      x={120}
                      y={y + 4}
                      textAnchor="middle"
                      fontSize={10.5}
                      fontWeight={700}
                      fill="#0f172a"
                      className="font-mono"
                    >
                      {pin.number}
                    </text>
                    <circle cx={98} cy={y} r={4.5} fill={color} />
                    <text
                      x={87}
                      y={y + 4}
                      textAnchor="end"
                      fontSize={12.5}
                      fontWeight={700}
                      className="fill-slate-800 dark:fill-slate-200 font-mono"
                    >
                      {pin.name}
                    </text>
                  </g>
                );
              })}

              {/* Right pins N..N/2+1 */}
              {rightPins.map((pin, idx) => {
                const y = 44 + idx * 34;
                const color = pinBadgeColor(pin);
                return (
                  <g key={pin.number}>
                    <rect x={230} y={y - 7} width={20} height={14} rx={2.5} fill="#cbd5e1" />
                    <text
                      x={240}
                      y={y + 4}
                      textAnchor="middle"
                      fontSize={10.5}
                      fontWeight={700}
                      fill="#0f172a"
                      className="font-mono"
                    >
                      {pin.number}
                    </text>
                    <circle cx={262} cy={y} r={4.5} fill={color} />
                    <text
                      x={273}
                      y={y + 4}
                      textAnchor="start"
                      fontSize={12.5}
                      fontWeight={700}
                      className="fill-slate-800 dark:fill-slate-200 font-mono"
                    >
                      {pin.name}
                    </text>
                  </g>
                );
              })}
            </svg>

            {/* Legend */}
            <div className="mt-3 flex flex-wrap justify-center gap-3 text-[10px] text-slate-600 dark:text-slate-400">
              <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-red-500" /> VCC</span>
              <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-blue-600" /> GND</span>
              <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-sky-600" /> Input</span>
              <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-emerald-500" /> Output</span>
              <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-amber-500" /> Open-Coll</span>
            </div>
          </div>

          {/* Right: Summary, Function Table, and Generated Truth Table */}
          <div className="flex flex-col gap-4">
            <div className="rounded-xl border border-slate-200 p-3.5 dark:border-slate-800">
              <h3 className="text-xs font-bold tracking-wider text-slate-500 uppercase dark:text-slate-400">
                Functional Description
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                {ic.datasheet?.summary ?? ic.description}
              </p>
              {ic.propagationDelayNs !== undefined && (
                <div className="mt-2 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Typical propagation delay: <span className="font-mono font-bold">{ic.propagationDelayNs} ns</span>
                </div>
              )}
              {ic.datasheet?.notes && ic.datasheet.notes.length > 0 && (
                <ul className="mt-2 list-disc space-y-1 pl-4 text-[11px] text-amber-700 dark:text-amber-300">
                  {ic.datasheet.notes.map((n, i) => (
                    <li key={i}>{n}</li>
                  ))}
                </ul>
              )}
            </div>

            {fnRows.length > 0 && (
              <div className="rounded-xl border border-slate-200 p-3.5 dark:border-slate-800">
                <h3 className="mb-2 text-xs font-bold tracking-wider text-slate-500 uppercase dark:text-slate-400">
                  Datasheet Function Table
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-center font-mono text-[11px]">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800">
                        {fnInputKeys.map((k) => (
                          <th key={k} className="px-2 py-1 font-bold text-sky-700 dark:text-sky-300">{k}</th>
                        ))}
                        {fnOutputKeys.map((k) => (
                          <th key={k} className="border-l border-slate-200 px-2 py-1 font-bold text-emerald-700 dark:border-slate-700 dark:text-emerald-300">{k}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {fnRows.map((row, rIdx) => (
                        <tr key={rIdx} className="border-b border-slate-100 last:border-0 dark:border-slate-800">
                          {fnInputKeys.map((k) => (
                            <td key={k} className="px-2 py-1 text-slate-700 dark:text-slate-300">
                              {row.inputs[k]}
                            </td>
                          ))}
                          {fnOutputKeys.map((k) => (
                            <td key={k} className="border-l border-slate-100 px-2 py-1 font-semibold text-slate-900 dark:border-slate-800 dark:text-slate-100">
                              {row.outputs[k]}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <TruthTablePanel ic={ic} />
          </div>
        </div>
      </div>
    </div>
  );
};
