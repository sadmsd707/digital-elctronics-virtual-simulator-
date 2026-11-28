import { useEffect } from 'react';
import { LogicAnalyzer } from './components/analyzer/LogicAnalyzer';
import { TrainerCanvas } from './components/canvas/TrainerCanvas';
import { TopToolbar } from './components/layout/TopToolbar';
import { DatasheetModal } from './components/modals/DatasheetModal';
import { PinInspector } from './components/modals/PinInspector';
import { ICPalette } from './components/palette/ICPalette';
import { useCircuitStore } from './store/circuitStore';
import { useUIStore } from './store/uiStore';
import { decodeCircuitFromHash } from './utils/serialization';

export function App() {
  const theme = useUIStore((s) => s.theme);
  const clockRunning = useCircuitStore((s) => s.circuit.clock.running);
  const clockFreqHz = useCircuitStore((s) => s.circuit.clock.frequencyHz);
  const powerOn = useCircuitStore((s) => s.circuit.powerOn);
  const pulseClock = useCircuitStore((s) => s.pulseClock);
  const setCircuit = useCircuitStore((s) => s.setCircuit);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  // Load shared circuit from URL hash on initial mount
  useEffect(() => {
    if (window.location.hash) {
      const decoded = decodeCircuitFromHash(window.location.hash);
      if (decoded) {
        setCircuit(decoded);
      }
    }
  }, [setCircuit]);

  // 50% duty cycle clock oscillator timer (0.5Hz to 1kHz)
  useEffect(() => {
    if (!clockRunning || !powerOn) return;
    const halfPeriodMs = 500 / clockFreqHz;
    if (halfPeriodMs >= 16) {
      const timer = window.setInterval(() => {
        pulseClock();
      }, Math.round(halfPeriodMs));
      return () => window.clearInterval(timer);
    }
    // For high frequencies up to 1kHz, batch edges cleanly per 16ms tick
    const edgesPerTick = Math.max(1, Math.min(32, Math.round(16 / halfPeriodMs)));
    const timer = window.setInterval(() => {
      for (let i = 0; i < edgesPerTick; i++) {
        pulseClock();
      }
    }, 16);
    return () => window.clearInterval(timer);
  }, [clockFreqHz, clockRunning, powerOn, pulseClock]);

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <TopToolbar />
      <main className="relative flex min-h-0 flex-1">
        <ICPalette />
        <div className="relative flex min-w-0 flex-1 flex-col">
          <div className="relative flex min-h-0 flex-1">
            <TrainerCanvas />
            <PinInspector />
          </div>
          <LogicAnalyzer />
        </div>
      </main>
      <DatasheetModal />
    </div>
  );
}

export default App;
