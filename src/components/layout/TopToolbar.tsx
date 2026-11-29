import React, { useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BookOpen,
  Cable,
  Download,
  FolderOpen,
  ImageDown,
  Moon,
  MousePointer,
  PanelLeftClose,
  PanelLeftOpen,
  Pause,
  Play,
  Power,
  Radio,
  RotateCcw,
  RotateCw,
  Share2,
  StepForward,
  Sun,
  Trash2,
  Upload,
  Zap,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { EXAMPLE_CIRCUITS } from '../../examples';
import {
  MAX_IO_PINS,
  MIN_IO_PINS,
  useCircuitStore,
} from '../../store/circuitStore';
import { useSimulationStore } from '../../store/simulationStore';
import { useUIStore } from '../../store/uiStore';
import {
  deserializeCircuitFromJson,
  encodeCircuitToHash,
  exportSvgElementAsPng,
  serializeCircuitToJson,
} from '../../utils/serialization';
import { WIRE_COLORS, WIRE_COLOR_HEX } from '../canvas/wireColors';

const IO_PIN_COUNTS = Array.from(
  { length: MAX_IO_PINS - MIN_IO_PINS + 1 },
  (_, i) => MIN_IO_PINS + i,
);

export const TopToolbar: React.FC = () => {
  const [showDiagnostics, setShowDiagnostics] = useState(false);
  const [showExamples, setShowExamples] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const circuit = useCircuitStore((s) => s.circuit);
  const setCircuit = useCircuitStore((s) => s.setCircuit);
  const togglePower = useCircuitStore((s) => s.togglePower);
  const setFloatingNetMode = useCircuitStore((s) => s.setFloatingNetMode);
  const setInputCount = useCircuitStore((s) => s.setInputCount);
  const setOutputCount = useCircuitStore((s) => s.setOutputCount);
  const toggleClockRunning = useCircuitStore((s) => s.toggleClockRunning);
  const setClockFrequency = useCircuitStore((s) => s.setClockFrequency);
  const pulseClock = useCircuitStore((s) => s.pulseClock);
  const setAnalogVoltage = useCircuitStore((s) => s.setAnalogVoltage);
  const rotateIC = useCircuitStore((s) => s.rotateIC);
  const removeIC = useCircuitStore((s) => s.removeIC);
  const removeWire = useCircuitStore((s) => s.removeWire);
  const recolorWire = useCircuitStore((s) => s.recolorWire);
  const clearCircuit = useCircuitStore((s) => s.clearCircuit);

  const diagnostics = useSimulationStore((s) => s.snapshot.diagnostics);

  const theme = useUIStore((s) => s.theme);
  const activeTool = useUIStore((s) => s.activeTool);
  const selectedIcId = useUIStore((s) => s.selectedIcId);
  const selectedWireId = useUIStore((s) => s.selectedWireId);
  const selectedWireColor = useUIStore((s) => s.selectedWireColor);
  const showAnalyzer = useUIStore((s) => s.showAnalyzer);
  const paletteOpen = useUIStore((s) => s.paletteOpen);
  const zoom = useUIStore((s) => s.zoom);
  const socketRows = useUIStore((s) => s.socketRows);

  const toggleTheme = useUIStore((s) => s.toggleTheme);
  const setActiveTool = useUIStore((s) => s.setActiveTool);
  const setSelectedWireColor = useUIStore((s) => s.setSelectedWireColor);
  const selectIc = useUIStore((s) => s.selectIc);
  const selectWire = useUIStore((s) => s.selectWire);
  const setDatasheetIcId = useUIStore((s) => s.setDatasheetIcId);
  const toggleAnalyzer = useUIStore((s) => s.toggleAnalyzer);
  const togglePalette = useUIStore((s) => s.togglePalette);
  const setZoom = useUIStore((s) => s.setZoom);
  const setSocketRows = useUIStore((s) => s.setSocketRows);
  const resetView = useUIStore((s) => s.resetView);

  const selectedIc = selectedIcId ? circuit.ics.find((ic) => ic.id === selectedIcId) : undefined;
  const analogV = circuit.analogSources[0]?.voltage ?? 0;

  const handleSaveJson = () => {
    const json = serializeCircuitToJson(circuit, 'trainer-circuit');
    const blob = new Blob([json], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'digital-ic-circuit.json';
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const handleLoadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const loaded = deserializeCircuitFromJson(text);
      setCircuit(loaded);
      selectIc(null);
      selectWire(null);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to parse circuit JSON.');
    } finally {
      e.target.value = '';
    }
  };

  const handleShareLink = async () => {
    const hash = encodeCircuitToHash(circuit);
    window.history.replaceState(null, '', hash);
    try {
      await navigator.clipboard.writeText(window.location.href);
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 1800);
    } catch {
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 1800);
    }
  };

  const handleExportPng = () => {
    const svg = document.getElementById('trainer-canvas-svg');
    if (svg instanceof SVGSVGElement) {
      exportSvgElementAsPng(svg, 'digital-ic-trainer.png');
    }
  };

  return (
    <header className="relative z-30 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-3 py-2 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={togglePalette}
          className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          title={paletteOpen ? 'Close IC Selection Sidebar' : 'Open IC Selection Sidebar'}
          aria-label={paletteOpen ? 'Close IC Selection Sidebar' : 'Open IC Selection Sidebar'}
        >
          {paletteOpen ? (
            <PanelLeftClose className="h-3.5 w-3.5" />
          ) : (
            <PanelLeftOpen className="h-3.5 w-3.5 text-sky-600" />
          )}
          <span>{paletteOpen ? 'Hide ICs' : 'ICs'}</span>
        </button>

        <div className="flex items-center gap-2">
          <span className="rounded bg-sky-600 px-2 py-0.5 font-mono text-xs font-bold text-white">
            74LS/HC
          </span>
          <h1 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            Digital IC Trainer
          </h1>
        </div>

        {/* Master Power */}
        <button
          type="button"
          onClick={togglePower}
          className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold ${
            circuit.powerOn
              ? 'bg-emerald-600 text-white hover:bg-emerald-500'
              : 'bg-rose-600 text-white hover:bg-rose-500'
          }`}
        >
          <Power className="h-3.5 w-3.5" />
          {circuit.powerOn ? 'ON' : 'OFF'}
        </button>

        {/* Tools */}
        <div className="flex items-center gap-0.5 rounded-lg border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-700 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => setActiveTool('select')}
            className={`inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium ${
              activeTool === 'select'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                : 'text-slate-600 dark:text-slate-300'
            }`}
            title="Select / Move / Inspect Pin"
          >
            <MousePointer className="h-3.5 w-3.5" />
            Select
          </button>
          <button
            type="button"
            onClick={() => setActiveTool('wire')}
            className={`inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium ${
              activeTool === 'wire'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                : 'text-slate-600 dark:text-slate-300'
            }`}
            title="Wire Mode"
          >
            <Cable className="h-3.5 w-3.5" />
            Wire
          </button>
          <button
            type="button"
            onClick={() => setActiveTool('resistor')}
            className={`inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium ${
              activeTool === 'resistor'
                ? 'bg-amber-500 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
            title="Drag between +5V/GND and pin to place 4.7kΩ pull resistor"
          >
            <Zap className="h-3.5 w-3.5" />
            Resistor
          </button>
          <button
            type="button"
            onClick={() => setActiveTool('probe')}
            className={`inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium ${
              activeTool === 'probe'
                ? 'bg-sky-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
            title="Logic Probe (H/L/Z/PULSE) + click to add to Logic Analyzer"
          >
            <Radio className="h-3.5 w-3.5" />
            Probe
          </button>
          <button
            type="button"
            onClick={() => setActiveTool('delete')}
            className={`inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium ${
              activeTool === 'delete'
                ? 'bg-rose-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
            title="Erase clicked IC, wire, or resistor"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Erase
          </button>
        </div>

        {/* Wire Colors */}
        <div className="flex items-center gap-1" title="Jumper Wire Color">
          {WIRE_COLORS.map((color) => (
            <button
              key={color}
              type="button"
              onClick={() => {
                setSelectedWireColor(color);
                if (selectedWireId) recolorWire(selectedWireId, color);
              }}
              aria-label={`Wire color ${color}`}
              className={`h-3.5 w-3.5 rounded-full border transition-transform ${
                selectedWireColor === color
                  ? 'scale-125 border-sky-500 ring-2 ring-sky-400/50'
                  : 'border-slate-400 dark:border-slate-600'
              }`}
              style={{ backgroundColor: WIRE_COLOR_HEX[color] }}
            />
          ))}
        </div>

        {/* Clock Controls */}
        <div className="flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 dark:border-slate-700 dark:bg-slate-800">
          <button
            type="button"
            onClick={toggleClockRunning}
            className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-semibold ${
              circuit.clock.running ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200'
            }`}
            title="Run/Pause Oscillator"
          >
            {circuit.clock.running ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
            CLK
          </button>
          <button
            type="button"
            onClick={pulseClock}
            className="rounded bg-sky-600 px-1.5 py-0.5 text-[11px] font-semibold text-white hover:bg-sky-500"
            title="Manual Clock Edge"
          >
            <StepForward className="h-3 w-3" />
          </button>
          <input
            type="range"
            min={0.5}
            max={1000}
            step={0.5}
            value={circuit.clock.frequencyHz}
            onChange={(e) => setClockFrequency(Number(e.target.value))}
            aria-label="Clock frequency Hz (0.5Hz to 1kHz)"
            className="w-16 accent-sky-600"
          />
          <span className="font-mono text-[10px] text-slate-600 dark:text-slate-300">
            {circuit.clock.frequencyHz >= 1000
              ? '1kHz'
              : `${circuit.clock.frequencyHz}Hz`}
          </span>
        </div>

        {/* Analog Voltage Slider for Schmitt triggers */}
        <div className="flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 dark:border-slate-700 dark:bg-slate-800">
          <span className="font-mono text-[10px] font-bold text-amber-600">V_IN</span>
          <input
            type="range"
            min={0}
            max={5}
            step={0.05}
            value={analogV}
            onChange={(e) => setAnalogVoltage(0, Number(e.target.value))}
            aria-label="Analog voltage V_IN"
            className="w-16 accent-amber-500"
          />
          <span className="w-9 font-mono text-[10px] text-slate-700 dark:text-slate-300">
            {analogV.toFixed(2)}V
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {/* Selected IC Actions */}
        {selectedIc && (
          <div className="flex items-center gap-1.5 rounded-md border border-sky-400/50 bg-sky-50 px-2 py-1 dark:bg-sky-950/30">
            <button
              type="button"
              onClick={() => setDatasheetIcId(selectedIc.icType)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded bg-sky-600 px-2.5 py-0.5 text-xs font-semibold text-white hover:bg-sky-500"
              title="Open Datasheet & Truth Table"
            >
              <BookOpen className="h-3.5 w-3.5" />
              View Datasheet ({selectedIc.icType})
            </button>
            <span className="text-slate-300">|</span>
            <button
              type="button"
              onClick={() => rotateIC(selectedIc.id)}
              className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 hover:underline dark:text-sky-300"
              title="Rotate IC 90° (R)"
            >
              <RotateCw className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                removeIC(selectedIc.id);
                selectIc(null);
              }}
              className="inline-flex items-center gap-1 text-xs font-medium text-rose-600 hover:underline dark:text-rose-400"
              title="Delete IC (Del)"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Selected Wire Actions */}
        {selectedWireId && (
          <button
            type="button"
            onClick={() => {
              removeWire(selectedWireId);
              selectWire(null);
            }}
            className="inline-flex items-center gap-1 rounded-md border border-rose-400/40 bg-rose-500/10 px-2 py-1 text-xs font-medium text-rose-600 dark:text-rose-400"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete Wire
          </button>
        )}

        {/* Floating TTL Mode Toggle */}
        <button
          type="button"
          onClick={() => setFloatingNetMode(circuit.floatingNetMode === 'X' ? '1' : 'X')}
          className="rounded-md border border-slate-200 px-2 py-1 font-mono text-[11px] font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          title="Unpulled floating input behavior: strict X vs TTL open-high 1"
        >
          Float: {circuit.floatingNetMode}
        </button>

        {/* Sockets Row Count */}
        <button
          type="button"
          onClick={() => setSocketRows(socketRows === 1 ? 2 : socketRows === 2 ? 4 : 1)}
          className="rounded-md border border-slate-200 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          Sockets: {socketRows * 4}
        </button>

        {/* Input & Output Pins Count */}
        <label
          className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-xs font-medium text-slate-700 dark:border-slate-700 dark:text-slate-300"
          title="Number of logic input switch pins (1-20)"
        >
          <span>Inputs:</span>
          <select
            value={circuit.switches.length}
            onChange={(e) => setInputCount(Number(e.target.value))}
            aria-label="Input pins number"
            className="cursor-pointer bg-transparent font-mono text-xs font-semibold text-slate-900 focus:outline-none dark:bg-slate-900 dark:text-slate-100"
          >
            {IO_PIN_COUNTS.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>

        <label
          className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-xs font-medium text-slate-700 dark:border-slate-700 dark:text-slate-300"
          title="Number of logic output LED pins (1-20)"
        >
          <span>Outputs:</span>
          <select
            value={circuit.leds.length}
            onChange={(e) => setOutputCount(Number(e.target.value))}
            aria-label="Output pins number"
            className="cursor-pointer bg-transparent font-mono text-xs font-semibold text-slate-900 focus:outline-none dark:bg-slate-900 dark:text-slate-100"
          >
            {IO_PIN_COUNTS.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>

        {/* Analyzer Drawer Toggle */}
        <button
          type="button"
          onClick={toggleAnalyzer}
          className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs font-medium ${
            showAnalyzer
              ? 'border-sky-500 bg-sky-600 text-white'
              : 'border-slate-200 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
          }`}
        >
          <Activity className="h-3.5 w-3.5" />
          Waveforms
        </button>

        {/* Example Circuits Dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowExamples((v) => !v)}
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <FolderOpen className="h-3.5 w-3.5" />
            Examples
          </button>
          {showExamples && (
            <div className="absolute right-0 mt-1.5 w-80 rounded-lg border border-slate-200 bg-white p-1.5 shadow-xl dark:border-slate-700 dark:bg-slate-900">
              {EXAMPLE_CIRCUITS.map((ex) => (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => {
                    setCircuit(ex.build());
                    selectIc(null);
                    selectWire(null);
                    setShowExamples(false);
                  }}
                  className="flex w-full flex-col rounded-md px-2.5 py-1.5 text-left hover:bg-sky-50 dark:hover:bg-slate-800"
                >
                  <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    {ex.name}
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    {ex.description}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Save / Load / Share / Export PNG */}
        <input
          ref={fileInputRef}
          type="file"
          accept="application/json"
          className="hidden"
          onChange={(e) => {
            void handleLoadFile(e);
          }}
        />
        <button
          type="button"
          onClick={handleSaveJson}
          className="rounded-md border border-slate-200 p-1.5 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          title="Save Circuit JSON"
          aria-label="Save Circuit JSON"
        >
          <Download className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="rounded-md border border-slate-200 p-1.5 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          title="Load Circuit JSON"
          aria-label="Load Circuit JSON"
        >
          <Upload className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => {
            void handleShareLink();
          }}
          className="rounded-md border border-slate-200 p-1.5 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          title={shareCopied ? 'Link copied!' : 'Copy Shareable URL'}
          aria-label="Copy Shareable URL"
        >
          <Share2 className={`h-3.5 w-3.5 ${shareCopied ? 'text-emerald-600' : ''}`} />
        </button>
        <button
          type="button"
          onClick={handleExportPng}
          className="rounded-md border border-slate-200 p-1.5 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          title="Export Circuit PNG"
          aria-label="Export Circuit PNG"
        >
          <ImageDown className="h-3.5 w-3.5" />
        </button>

        {/* Diagnostics Badge */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowDiagnostics((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs font-medium ${
              diagnostics.length > 0
                ? 'border-amber-400/50 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                : 'border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            <AlertTriangle className="h-3.5 w-3.5" />
            <span>{diagnostics.length}</span>
          </button>

          {showDiagnostics && (
            <div className="absolute right-0 mt-1.5 w-80 rounded-lg border border-slate-200 bg-white p-2.5 shadow-xl dark:border-slate-700 dark:bg-slate-900">
              <div className="mb-1.5 text-xs font-bold text-slate-700 dark:text-slate-200">
                Circuit Diagnostics ({diagnostics.length})
              </div>
              {diagnostics.length === 0 ? (
                <p className="text-xs text-emerald-600 dark:text-emerald-400">
                  No warnings or shorts detected.
                </p>
              ) : (
                <ul className="max-h-56 space-y-1.5 overflow-y-auto">
                  {diagnostics.map((d, i) => (
                    <li
                      key={i}
                      className="rounded bg-slate-100 p-1.5 text-[11px] text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                    >
                      <span className="font-mono font-bold text-amber-600 dark:text-amber-400">
                        [{d.code}]
                      </span>{' '}
                      {d.message}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        {/* Zoom */}
        <div className="flex items-center gap-0.5 rounded-md border border-slate-200 bg-slate-100 px-1 py-0.5 dark:border-slate-700 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => setZoom(zoom - 0.15)}
            className="rounded p-0.5 text-slate-600 hover:bg-slate-200 dark:text-slate-300 dark:hover:bg-slate-700"
            aria-label="Zoom out"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <span className="min-w-9 text-center font-mono text-[10px] text-slate-700 dark:text-slate-300">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom(zoom + 0.15)}
            className="rounded p-0.5 text-slate-600 hover:bg-slate-200 dark:text-slate-300 dark:hover:bg-slate-700"
            aria-label="Zoom in"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={resetView}
            className="rounded p-0.5 text-slate-600 hover:bg-slate-200 dark:text-slate-300 dark:hover:bg-slate-700"
            aria-label="Reset view"
          >
            <RotateCcw className="h-3 w-3" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            clearCircuit();
            selectIc(null);
            selectWire(null);
          }}
          className="rounded-md border border-slate-200 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          Clear
        </button>

        <button
          type="button"
          onClick={toggleTheme}
          className="rounded-md border border-slate-200 p-1.5 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          aria-label="Toggle color theme"
        >
          {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
        </button>
      </div>
    </header>
  );
};
