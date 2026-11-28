/**
 * Declarative IC Definition Schema
 * Pure TypeScript, zero UI dependencies.
 */

export type LogicLevel = '0' | '1' | 'Z' | 'X';

export type ICLogicFamily = 'LS' | 'HC';

export type ICCategory =
  | 'Gates'
  | 'Flip-flops'
  | 'Counters'
  | 'Decoders/Mux'
  | 'Arithmetic'
  | 'Shift registers';

export type ICPackage = 'DIP14' | 'DIP16';

export type PinType =
  | 'input'
  | 'output'
  | 'power'
  | 'gnd'
  | 'nc'
  | 'tristate'
  | 'open-collector';

export interface PinDefinition {
  /** 1-based physical DIP pin number (1..14 or 1..16) */
  number: number;
  /** Datasheet signal name (e.g. "1A", "1Y", "PRE#", "VCC") */
  name: string;
  /** Electrical pin role */
  type: PinType;
  /** True for active-low inputs/outputs (rendered with overbar / bubble) */
  activeLow?: boolean;
  /** Optional short tooltip description for pin inspector */
  description?: string;
}

/** Map from 1-based pin number to logic level */
export type PinLevelMap = Record<number, LogicLevel>;

/** Optional per-pin analog voltages (e.g. for Schmitt-trigger hysteresis) */
export type PinVoltageMap = Record<number, number | undefined>;

export interface EvaluationContext {
  /** Analog input voltages keyed by pin number when driven by analog source */
  analogInputs?: PinVoltageMap;
  /** Current simulation timestamp in nanoseconds */
  timeNs: number;
}

export interface EvaluationResult<TState = Record<string, unknown>> {
  /** Driven output logic levels keyed by 1-based output pin number */
  outputs: PinLevelMap;
  /** Updated internal sequential/hysteresis state */
  nextState: TState;
}

export interface GateGroup {
  label: string;
  inputPins: number[];
  outputPins: number[];
}

export interface DatasheetFunctionRow {
  inputs: Record<string, string>;
  outputs: Record<string, string>;
}

export interface ICDatasheetMeta {
  summary: string;
  /** Enables auto-generation of single-gate or full-IC truth tables */
  isCombinational: boolean;
  /** Groups multi-gate ICs (e.g. 4x 2-input NAND) for readable truth tables */
  gateGroups?: GateGroup[];
  /** Authentic datasheet function table for the datasheet viewer */
  functionTable?: DatasheetFunctionRow[];
  notes?: string[];
}

export interface ICDefinition<TState = Record<string, unknown>> {
  /** Primary part number, e.g. "74LS00" */
  id: string;
  /** Optional alternate/compatible part numbers for search (e.g. ["74HC191"]) */
  aliases?: string[];
  family: ICLogicFamily;
  description: string;
  category: ICCategory;
  /** false = Basic tab, true = Advanced tab (gold star badge) */
  premium: boolean;
  package: ICPackage;
  /** Exact 1..N physical DIP pin definitions */
  pins: readonly PinDefinition[];
  /** 1-based VCC pin number (e.g. 14, 16, or 5 for 74LS76/83/90/93) */
  vccPin: number;
  /** 1-based GND pin number (e.g. 7, 8, 10, 12, or 13) */
  gndPin: number;
  /** Typical propagation delay in nanoseconds */
  propagationDelayNs?: number;
  /** Optional initial internal state factory for sequential/Schmitt ICs */
  createInitialState?(): TState;
  /** Pure deterministic evaluation function */
  evaluate(
    inputs: PinLevelMap,
    state: TState,
    prevInputs: PinLevelMap,
    context?: EvaluationContext,
  ): EvaluationResult<TState>;
  /** Optional metadata powering Truth Table generator & Datasheet viewer */
  datasheet?: ICDatasheetMeta;
}
