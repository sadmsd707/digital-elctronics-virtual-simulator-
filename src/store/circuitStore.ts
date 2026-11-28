import { create } from 'zustand';
import type {
  CircuitSpec,
  FloatingNetMode,
  ICPlacement,
  ICRotation,
  PlacedIC,
  ResistorSpec,
  SevenSegMode,
  SimulationMode,
  TerminalId,
  WireColor,
  WireSpec,
} from '../engine/types';
import { getICDefinition } from '../ics';
import { findNextAvailableSocket } from '../utils/breadboardLayout';

export function createDefaultCircuit(): CircuitSpec {
  return {
    powerOn: true,
    floatingNetMode: 'X',
    simulationMode: 'instant',
    ics: [],
    wires: [],
    resistors: [],
    switches: Array.from({ length: 10 }, (_, id) => ({
      id,
      label: `SW${id}`,
      high: false,
    })),
    buttons: Array.from({ length: 2 }, (_, id) => ({
      id,
      label: `BTN${id}`,
      pressed: false,
    })),
    analogSources: [{ id: 0, label: 'V_IN', voltage: 0 }],
    leds: Array.from({ length: 10 }, (_, id) => ({
      id,
      label: `LED${id}`,
      color: 'red',
    })),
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
        ...createDefaultCircuit(),
        powerOn: state.circuit.powerOn,
        floatingNetMode: state.circuit.floatingNetMode,
        simulationMode: state.circuit.simulationMode,
      },
    })),
}));
