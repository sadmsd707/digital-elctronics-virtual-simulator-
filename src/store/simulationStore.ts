import { create } from 'zustand';
import { SimulationEngine } from '../engine/simulator';
import type { CircuitSpec, NetId, SimulationSnapshot } from '../engine/types';
import { getICDefinition } from '../ics';
import { useCircuitStore } from './circuitStore';

const engine = new SimulationEngine(useCircuitStore.getState().circuit, getICDefinition);

export interface ProbedChannel {
  netId: NetId;
  label: string;
}

export interface SimulationStoreState {
  snapshot: SimulationSnapshot;
  probedChannels: ProbedChannel[];
  analyzerPaused: boolean;
  syncFromCircuit: (circuit: CircuitSpec, recompileTopology: boolean) => void;
  stepDelayEvent: () => void;
  advanceDelayBy: (deltaNs: number) => void;
  resetSimulation: () => void;
  toggleProbeChannel: (netId: NetId, label: string) => void;
  removeProbeChannel: (netId: NetId) => void;
  toggleAnalyzerPaused: () => void;
}

export const useSimulationStore = create<SimulationStoreState>((set) => ({
  snapshot: engine.getSnapshot(),
  probedChannels: [],
  analyzerPaused: false,

  syncFromCircuit: (circuit, recompileTopology) => {
    const snapshot = engine.setCircuit(circuit, recompileTopology);
    set({ snapshot });
  },

  stepDelayEvent: () => {
    const snapshot = engine.stepDelayEvent();
    set({ snapshot });
  },

  advanceDelayBy: (deltaNs) => {
    const snapshot = engine.advanceDelayBy(deltaNs);
    set({ snapshot });
  },

  resetSimulation: () => {
    const snapshot = engine.resetSimulationState();
    set({ snapshot });
  },

  toggleProbeChannel: (netId, label) =>
    set((s) => {
      const exists = s.probedChannels.some((c) => c.netId === netId);
      if (exists) {
        return { probedChannels: s.probedChannels.filter((c) => c.netId !== netId) };
      }
      if (s.probedChannels.length >= 8) {
        return { probedChannels: [...s.probedChannels.slice(1), { netId, label }] };
      }
      return { probedChannels: [...s.probedChannels, { netId, label }] };
    }),

  removeProbeChannel: (netId) =>
    set((s) => ({
      probedChannels: s.probedChannels.filter((c) => c.netId !== netId),
    })),

  toggleAnalyzerPaused: () =>
    set((s) => ({ analyzerPaused: !s.analyzerPaused })),
}));

let prevCircuit = useCircuitStore.getState().circuit;
useCircuitStore.subscribe((state) => {
  const next = state.circuit;
  const topologyChanged =
    next.ics !== prevCircuit.ics ||
    next.wires !== prevCircuit.wires ||
    next.resistors !== prevCircuit.resistors;
  prevCircuit = next;
  useSimulationStore.getState().syncFromCircuit(next, topologyChanged);
});
