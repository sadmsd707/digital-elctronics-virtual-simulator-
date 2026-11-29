import { create } from 'zustand';
import type {
  CircuitSpec,
  FloatingNetMode,
  ICPlacement,
  ICRotation,
  LedConfig,
  PlacedIC,
  ResistorSpec,
  SevenSegMode,
  SimulationMode,
  SwitchState,
  TerminalId,
  WireColor,
  WireSpec,
} from '../engine/types';
import { getICDefinition } from '../ics';
import { findNextAvailableSocket } from '../utils/breadboardLayout';

export const MIN_IO_PINS = 1;
export const MAX_IO_PINS = 20;
export const DEFAULT_IO_PINS = 10;

export function clampIoPinCount(count: number): number {
  if (!Number.isFinite(count)) return DEFAULT_IO_PINS;
  return Math.max(MIN_IO_PINS, Math.min(MAX_IO_PINS, Math.round(count)));
}

function buildSwitches(count: number, existing: readonly SwitchState[] = []): SwitchState[] {
  const clamped = clampIoPinCount(count);
  return Array.from({ length: clamped }, (_, id) => {
    const prev = existing[id];
    return prev ? { ...prev, id } : { id, label: `SW${id}`, high: false };
  });
}

function buildLeds(count: number, existing: readonly LedConfig[] = []): LedConfig[] {
  const clamped = clampIoPinCount(count);
  return Array.from({ length: clamped }, (_, id) => {
    const prev = existing[id];
    return prev ? { ...prev, id } : { id, label: `LED${id}`, color: 'red' };
  });
}

function parseTerminalIndex(terminalId: string, prefix: string): number | null {
  if (!terminalId.startsWith(prefix)) return null;
  const idx = Number(terminalId.slice(prefix.length));
  return Number.isInteger(idx) ? idx : null;
}

function pruneOutOfRangeConnections<T extends { from: string; to: string }>(
  items: readonly T[],
  prefix: string,
  maxCount: number,
): T[] {
  return items.filter((item) => {
    const fromIdx = parseTerminalIndex(item.from, prefix);
    const toIdx = parseTerminalIndex(item.to, prefix);
    if (fromIdx !== null && fromIdx >= maxCount) return false;
    if (toIdx !== null && toIdx >= maxCount) return false;
    return true;
  });
}

export function createDefaultCircuit(
  inputCount = DEFAULT_IO_PINS,
  outputCount = DEFAULT_IO_PINS,
): CircuitSpec {
  return {
    powerOn: true,
    floatingNetMode: 'X',
    simulationMode: 'instant',
    ics: [],
    wires: [],
    resistors: [],
    switches: buildSwitches(inputCount),
    buttons: Array.from({ length: 2 }, (_, id) => ({
      id,
      label: `BTN${id}`,
      pressed: false,
    })),
    analogSources: [{ id: 0, label: 'V_IN', voltage: 0 }],
    leds: buildLeds(outputCount),
    sevenSegments: Array.from({ length: 2 }, (_, id) => ({
      id,
      label: `DISP${id}`,
      mode: 'bcd',
    })),
    clock: {
      running: false,
      frequencyHz: 1,
      level: '0',
    },
  };
}

let idCounter = 1;
function nextId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${idCounter++}`;
}

export interface CircuitStoreState {
  circuit: CircuitSpec;
  setCircuit: (circuit: CircuitSpec) => void;
  togglePower: () => void;
  setFloatingNetMode: (mode: FloatingNetMode) => void;
  setSimulationMode: (mode: SimulationMode) => void;
  setInputCount: (count: number) => void;
  setOutputCount: (count: number) => void;
  toggleSwitch: (switchId: number) => void;
  setButtonPressed: (buttonId: number, pressed: boolean) => void;
  setAnalogVoltage: (sourceId: number, voltage: number) => void;
  toggleClockRunning: () => void;
  setClockFrequency: (frequencyHz: number) => void;
  pulseClock: () => void;
  setClockLevel: (level: '0' | '1') => void;
  setSevenSegMode: (segId: number, mode: SevenSegMode) => void;
  toggleLedColor: (ledId: number) => void;
  placeIC: (icType: string, placement?: ICPlacement, rotation?: ICRotation) => string | null;
  moveIC: (icId: string, placement: ICPlacement) => void;
  rotateIC: (icId: string) => void;
  removeIC: (icId: string) => void;
  addWire: (from: TerminalId, to: TerminalId, color: WireColor) => string | null;
  removeWire: (wireId: string) => void;
  recolorWire: (wireId: string, color: WireColor) => void;
  addResistor: (from: TerminalId, to: TerminalId, ohms?: number) => string | null;
  removeResistor: (resistorId: string) => void;
  clearCircuit: () => void;
}

export const useCircuitStore = create<CircuitStoreState>((set, get) => ({
  circuit: createDefaultCircuit(),

  setCircuit: (circuit) => set({ circuit }),

  togglePower: () =>
    set((state) => ({
      circuit: { ...state.circuit, powerOn: !state.circuit.powerOn },
    })),

  setFloatingNetMode: (mode) =>
    set((state) => ({
      circuit: { ...state.circuit, floatingNetMode: mode },
    })),

  setSimulationMode: (mode) =>
    set((state) => ({
      circuit: { ...state.circuit, simulationMode: mode },
    })),

  setInputCount: (count) =>
    set((state) => {
      const nextCount = clampIoPinCount(count);
      return {
        circuit: {
          ...state.circuit,
          switches: buildSwitches(nextCount, state.circuit.switches),
          wires: pruneOutOfRangeConnections(state.circuit.wires, 'sw:', nextCount),
          resistors: pruneOutOfRangeConnections(state.circuit.resistors, 'sw:', nextCount),
        },
      };
    }),

  setOutputCount: (count) =>
    set((state) => {
      const nextCount = clampIoPinCount(count);
      return {
        circuit: {
          ...state.circuit,
          leds: buildLeds(nextCount, state.circuit.leds),
          wires: pruneOutOfRangeConnections(state.circuit.wires, 'led:', nextCount),
          resistors: pruneOutOfRangeConnections(state.circuit.resistors, 'led:', nextCount),
        },
      };
    }),

  toggleSwitch: (switchId) =>
    set((state) => ({
      circuit: {
        ...state.circuit,
        switches: state.circuit.switches.map((sw) =>
          sw.id === switchId ? { ...sw, high: !sw.high } : sw,
        ),
      },
    })),

  setButtonPressed: (buttonId, pressed) =>
    set((state) => ({
      circuit: {
        ...state.circuit,
        buttons: state.circuit.buttons.map((b) =>
          b.id === buttonId ? { ...b, pressed } : b,
        ),
      },
    })),

  setAnalogVoltage: (sourceId, voltage) =>
    set((state) => ({
      circuit: {
        ...state.circuit,
        analogSources: state.circuit.analogSources.map((src) =>
          src.id === sourceId
            ? { ...src, voltage: Math.max(0, Math.min(5, Number(voltage.toFixed(2)))) }
            : src,
        ),
      },
    })),

  toggleClockRunning: () =>
    set((state) => ({
      circuit: {
        ...state.circuit,
        clock: { ...state.circuit.clock, running: !state.circuit.clock.running },
      },
    })),

  setClockFrequency: (frequencyHz) =>
    set((state) => ({
      circuit: {
        ...state.circuit,
        clock: {
          ...state.circuit.clock,
          frequencyHz: Math.max(0.5, Math.min(1000, frequencyHz)),
        },
      },
    })),

  pulseClock: () =>
    set((state) => ({
      circuit: {
        ...state.circuit,
        clock: {
          ...state.circuit.clock,
          level: state.circuit.clock.level === '1' ? '0' : '1',
        },
      },
    })),

  setClockLevel: (level) =>
    set((state) => ({
      circuit: {
        ...state.circuit,
        clock: { ...state.circuit.clock, level },
      },
    })),

  setSevenSegMode: (segId, mode) =>
    set((state) => ({
      circuit: {
        ...state.circuit,
        sevenSegments: state.circuit.sevenSegments.map((s) =>
          s.id === segId ? { ...s, mode } : s,
        ),
      },
    })),

  toggleLedColor: (ledId) =>
    set((state) => ({
      circuit: {
        ...state.circuit,
        leds: state.circuit.leds.map((led) =>
          led.id === ledId
            ? { ...led, color: led.color === 'red' ? 'green' : 'red' }
            : led,
        ),
      },
    })),

  placeIC: (icType, placement, rotation = 0) => {
    const def = getICDefinition(icType);
    if (!def) return null;

    const current = get().circuit;
    const slot =
      placement ??
      ({
        kind: 'socket',
        socketIndex: findNextAvailableSocket(current.ics),
      } satisfies ICPlacement);

    const existingCount = current.ics.length + 1;
    const newIc: PlacedIC = {
      id: nextId('u'),
      icType: def.id,
      label: `U${existingCount}`,
      rotation,
      placement: slot,
    };

    set({
      circuit: {
        ...current,
        ics: [...current.ics, newIc],
      },
    });
    return newIc.id;
  },

  moveIC: (icId, placement) =>
    set((state) => ({
      circuit: {
        ...state.circuit,
        ics: state.circuit.ics.map((ic) =>
          ic.id === icId ? { ...ic, placement } : ic,
        ),
      },
    })),

  rotateIC: (icId) =>
    set((state) => ({
      circuit: {
        ...state.circuit,
        ics: state.circuit.ics.map((ic) =>
          ic.id === icId
            ? { ...ic, rotation: ((ic.rotation + 90) % 360) as ICRotation }
            : ic,
        ),
      },
    })),

  removeIC: (icId) =>
    set((state) => {
      const pinPrefix = `ic:${icId}:`;
      return {
        circuit: {
          ...state.circuit,
          ics: state.circuit.ics.filter((ic) => ic.id !== icId),
          wires: state.circuit.wires.filter(
            (w) => !w.from.startsWith(pinPrefix) && !w.to.startsWith(pinPrefix),
          ),
          resistors: state.circuit.resistors.filter(
            (r) => !r.from.startsWith(pinPrefix) && !r.to.startsWith(pinPrefix),
          ),
        },
      };
    }),

  addWire: (from, to, color) => {
    if (from === to) return null;
    const current = get().circuit;
    const duplicate = current.wires.some(
      (w) => (w.from === from && w.to === to) || (w.from === to && w.to === from),
    );
    if (duplicate) return null;

    const wire: WireSpec = { id: nextId('w'), from, to, color };
    set({
      circuit: {
        ...current,
        wires: [...current.wires, wire],
      },
    });
    return wire.id;
  },

  removeWire: (wireId) =>
    set((state) => ({
      circuit: {
        ...state.circuit,
        wires: state.circuit.wires.filter((w) => w.id !== wireId),
      },
    })),

  recolorWire: (wireId, color) =>
    set((state) => ({
      circuit: {
        ...state.circuit,
        wires: state.circuit.wires.map((w) => (w.id === wireId ? { ...w, color } : w)),
      },
    })),

  addResistor: (from, to, ohms = 4700) => {
    if (from === to) return null;
    const current = get().circuit;
    const res: ResistorSpec = { id: nextId('r'), from, to, ohms };
    set({
      circuit: {
        ...current,
        resistors: [...current.resistors, res],
      },
    });
    return res.id;
  },

  removeResistor: (resistorId) =>
    set((state) => ({
      circuit: {
        ...state.circuit,
        resistors: state.circuit.resistors.filter((r) => r.id !== resistorId),
      },
    })),

  clearCircuit: () =>
    set((state) => ({
      circuit: {
        ...createDefaultCircuit(state.circuit.switches.length, state.circuit.leds.length),
        powerOn: state.circuit.powerOn,
        floatingNetMode: state.circuit.floatingNetMode,
        simulationMode: state.circuit.simulationMode,
      },
    })),
}));
