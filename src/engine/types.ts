import type { LogicLevel } from '../ics/schema';

export type DriverStrength =
  | 'strong0'
  | 'strong1'
  | 'strongX'
  | 'weak0'
  | 'weak1'
  | 'hiZ';

export type FloatingNetMode = 'X' | '1';

export type SimulationMode = 'instant' | 'delay';

export type ICRotation = 0 | 90 | 180 | 270;

export type WireColor =
  | 'red'
  | 'black'
  | 'blue'
  | 'green'
  | 'yellow'
  | 'orange'
  | 'white'
  | 'purple';

/** Canonical terminal identifier string (e.g. "bb:0:f:12", "ic:u1:3", "sw:0", "led:0") */
export type TerminalId = string;

/** Canonical net identifier string */
export type NetId = string;

export interface UniversalSocketPlacement {
  kind: 'socket';
  socketIndex: number;
}

export interface BreadboardPlacement {
  kind: 'breadboard';
  board: number;
  /** Starting column (1-based) for pin 1..N/2 span */
  col: number;
}

export interface FreePlacement {
  kind: 'free';
  x: number;
  y: number;
}

export type ICPlacement = UniversalSocketPlacement | BreadboardPlacement | FreePlacement;

export interface PlacedIC {
  id: string;
  icType: string;
  label?: string;
  rotation: ICRotation;
  placement: ICPlacement;
}

export interface WireSpec {
  id: string;
  from: TerminalId;
  to: TerminalId;
  color: WireColor;
}

export interface ResistorSpec {
  id: string;
  from: TerminalId;
  to: TerminalId;
  ohms: number;
}

export interface SwitchState {
  id: number; // 0-based index
  label: string;
  high: boolean;
}

export interface ButtonState {
  id: number; // 0..1
  label: string;
  pressed: boolean;
}

export interface AnalogSourceState {
  id: number; // 0
  label: string;
  voltage: number; // 0.0 .. 5.0
}

export interface LedConfig {
  id: number; // 0-based index
  label: string;
  color: 'red' | 'green';
}

export interface ClockConfig {
  running: boolean;
  frequencyHz: number; // 0.5 .. 1000
  level: '0' | '1';
}

export type SevenSegMode = 'bcd' | 'raw';

export interface SevenSegConfig {
  id: number; // 0..1
  label: string;
  mode: SevenSegMode;
}

export interface CircuitSpec {
  powerOn: boolean;
  floatingNetMode: FloatingNetMode;
  simulationMode: SimulationMode;
  ics: PlacedIC[];
  wires: WireSpec[];
  resistors: ResistorSpec[];
  switches: SwitchState[];
  buttons: ButtonState[];
  analogSources: AnalogSourceState[];
  leds: LedConfig[];
  sevenSegments: SevenSegConfig[];
  clock: ClockConfig;
}

export type DiagnosticSeverity = 'error' | 'warning' | 'info';

export type DiagnosticCode =
  | 'POWER_OFF'
  | 'NO_POWER'
  | 'SHORTED_OUTPUTS'
  | 'FLOATING_INPUT'
  | 'OSCILLATION'
  | 'UNKNOWN_IC';

export interface Diagnostic {
  code: DiagnosticCode;
  severity: DiagnosticSeverity;
  message: string;
  icId?: string;
  pinNumber?: number;
  netId?: NetId;
  terminalIds?: TerminalId[];
}

export interface WaveformTransition {
  timeNs: number;
  netId: NetId;
  level: LogicLevel;
}

export interface CompiledNet {
  id: NetId;
  terminals: TerminalId[];
  hasPowerRail: boolean;
  hasGndRail: boolean;
}

export interface SimulationSnapshot {
  timeNs: number;
  powerOn: boolean;
  netLevels: Record<NetId, LogicLevel>;
  netVoltages: Record<NetId, number | undefined>;
  terminalToNet: Record<TerminalId, NetId>;
  nets: Record<NetId, CompiledNet>;
  /** Keyed by `${icId}:${pinNumber}` -> LogicLevel */
  pinLevels: Record<string, LogicLevel>;
  /** LED states keyed by LED index (0..7) */
  ledLevels: Record<number, LogicLevel>;
  /** 7-segment display input levels keyed by display index (0..1) -> 8 terminal levels */
  sevenSegLevels: Record<number, LogicLevel[]>;
  /** ICs that lack valid VCC+GND connection */
  unpoweredIcIds: string[];
  diagnostics: Diagnostic[];
  recentTransitions: WaveformTransition[];
  pendingEventCount: number;
}
