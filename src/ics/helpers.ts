import type {
  DatasheetFunctionRow,
  GateGroup,
  ICDefinition,
  LogicLevel,
  PinDefinition,
  PinLevelMap,
  PinType,
  PinVoltageMap,
} from './schema';

export function inputPin(number: number, name: string, activeLow = false): PinDefinition {
  return { number, name, type: 'input', activeLow };
}

export function outputPin(
  number: number,
  name: string,
  type: Extract<PinType, 'output' | 'open-collector' | 'tristate'> = 'output',
  activeLow = false,
): PinDefinition {
  return { number, name, type, activeLow };
}

export function powerPin(number: number, name = 'VCC'): PinDefinition {
  return { number, name, type: 'power' };
}

export function gndPin(number: number, name = 'GND'): PinDefinition {
  return { number, name, type: 'gnd' };
}

export function ncPin(number: number): PinDefinition {
  return { number, name: 'NC', type: 'nc' };
}

export const QUAD_2IN_STANDARD_GATES: GateGroup[] = [
  { label: 'Gate 1 (1A, 1B → 1Y)', inputPins: [1, 2], outputPins: [3] },
  { label: 'Gate 2 (2A, 2B → 2Y)', inputPins: [4, 5], outputPins: [6] },
  { label: 'Gate 3 (3A, 3B → 3Y)', inputPins: [9, 10], outputPins: [8] },
  { label: 'Gate 4 (4A, 4B → 4Y)', inputPins: [12, 13], outputPins: [11] },
];

export const TRIPLE_3IN_STANDARD_GATES: GateGroup[] = [
  { label: 'Gate 1 (1A, 1B, 1C → 1Y)', inputPins: [1, 2, 13], outputPins: [12] },
  { label: 'Gate 2 (2A, 2B, 2C → 2Y)', inputPins: [3, 4, 5], outputPins: [6] },
  { label: 'Gate 3 (3A, 3B, 3C → 3Y)', inputPins: [9, 10, 11], outputPins: [8] },
];

export const DUAL_4IN_STANDARD_GATES: GateGroup[] = [
  { label: 'Gate 1 (1A, 1B, 1C, 1D → 1Y)', inputPins: [1, 2, 4, 5], outputPins: [6] },
  { label: 'Gate 2 (2A, 2B, 2C, 2D → 2Y)', inputPins: [9, 10, 12, 13], outputPins: [8] },
];

/**
 * Converts a standard digital output ('0' | '1' | 'Z' | 'X') to open-collector ('0' | 'Z' | 'X').
 */
export function toOpenCollector(level: LogicLevel): LogicLevel {
  return level === '1' ? 'Z' : level;
}

/**
 * Schmitt-trigger hysteresis thresholds (74LS14 / 74LS132):
 * V_T+ ≈ 1.7V (rising threshold), V_T- ≈ 0.9V (falling threshold).
 */
export const SCHMITT_VT_POS = 1.7;
export const SCHMITT_VT_NEG = 0.9;

export function resolveSchmittInput(
  pinNum: number,
  inputs: PinLevelMap,
  analogInputs: PinVoltageMap | undefined,
  prevLatch: LogicLevel | undefined,
): LogicLevel {
  const v = analogInputs?.[pinNum];
  if (v !== undefined) {
    if (v >= SCHMITT_VT_POS) return '1';
    if (v <= SCHMITT_VT_NEG) return '0';
    // Inside hysteresis deadband (0.9V..1.7V): retain previous digital input state
    return prevLatch === '0' || prevLatch === '1' ? prevLatch : '0';
  }
  return inputs[pinNum] ?? 'X';
}

export function buildQuad2InGateIC(opts: {
  id: string;
  description: string;
  premium: boolean;
  outputType?: 'output' | 'open-collector';
  outputActiveLow?: boolean;
  propagationDelayNs: number;
  summary: string;
  functionTable: DatasheetFunctionRow[];
  notes?: string[];
  gateFn: (a: LogicLevel | undefined, b: LogicLevel | undefined) => LogicLevel;
}): ICDefinition {
  const outType = opts.outputType ?? 'output';
  const activeLow = opts.outputActiveLow ?? false;

  return {
    id: opts.id,
    family: 'LS',
    description: opts.description,
    category: 'Gates',
    premium: opts.premium,
    package: 'DIP14',
    vccPin: 14,
    gndPin: 7,
    propagationDelayNs: opts.propagationDelayNs,
    pins: [
      inputPin(1, '1A'),
      inputPin(2, '1B'),
      outputPin(3, '1Y', outType, activeLow),
      inputPin(4, '2A'),
      inputPin(5, '2B'),
      outputPin(6, '2Y', outType, activeLow),
      gndPin(7),
      outputPin(8, '3Y', outType, activeLow),
      inputPin(9, '3A'),
      inputPin(10, '3B'),
      outputPin(11, '4Y', outType, activeLow),
      inputPin(12, '4A'),
      inputPin(13, '4B'),
      powerPin(14),
    ],
    evaluate: (inputs, state) => ({
      outputs: {
        3: opts.gateFn(inputs[1], inputs[2]),
        6: opts.gateFn(inputs[4], inputs[5]),
        8: opts.gateFn(inputs[9], inputs[10]),
        11: opts.gateFn(inputs[12], inputs[13]),
      },
      nextState: state,
    }),
    datasheet: {
      summary: opts.summary,
      isCombinational: true,
      gateGroups: QUAD_2IN_STANDARD_GATES,
      functionTable: opts.functionTable,
      notes: opts.notes,
    },
  };
}

export function buildTriple3InGateIC(opts: {
  id: string;
  description: string;
  propagationDelayNs: number;
  summary: string;
  functionTable: DatasheetFunctionRow[];
  gateFn: (
    a: LogicLevel | undefined,
    b: LogicLevel | undefined,
    c: LogicLevel | undefined,
  ) => LogicLevel;
}): ICDefinition {
  return {
    id: opts.id,
    family: 'LS',
    description: opts.description,
    category: 'Gates',
    premium: false,
    package: 'DIP14',
    vccPin: 14,
    gndPin: 7,
    propagationDelayNs: opts.propagationDelayNs,
    pins: [
      inputPin(1, '1A'),
      inputPin(2, '1B'),
      inputPin(3, '2A'),
      inputPin(4, '2B'),
      inputPin(5, '2C'),
      outputPin(6, '2Y'),
      gndPin(7),
      outputPin(8, '3Y'),
      inputPin(9, '3A'),
      inputPin(10, '3B'),
      inputPin(11, '3C'),
      outputPin(12, '1Y'),
      inputPin(13, '1C'),
      powerPin(14),
    ],
    evaluate: (inputs, state) => ({
      outputs: {
        12: opts.gateFn(inputs[1], inputs[2], inputs[13]),
        6: opts.gateFn(inputs[3], inputs[4], inputs[5]),
        8: opts.gateFn(inputs[9], inputs[10], inputs[11]),
      },
      nextState: state,
    }),
    datasheet: {
      summary: opts.summary,
      isCombinational: true,
      gateGroups: TRIPLE_3IN_STANDARD_GATES,
      functionTable: opts.functionTable,
    },
  };
}

export function buildDual4InGateIC(opts: {
  id: string;
  description: string;
  propagationDelayNs: number;
  summary: string;
  functionTable: DatasheetFunctionRow[];
  gateFn: (inputs: readonly (LogicLevel | undefined)[]) => LogicLevel;
}): ICDefinition {
  return {
    id: opts.id,
    family: 'LS',
    description: opts.description,
    category: 'Gates',
    premium: false,
    package: 'DIP14',
    vccPin: 14,
    gndPin: 7,
    propagationDelayNs: opts.propagationDelayNs,
    pins: [
      inputPin(1, '1A'),
      inputPin(2, '1B'),
      ncPin(3),
      inputPin(4, '1C'),
      inputPin(5, '1D'),
      outputPin(6, '1Y'),
      gndPin(7),
      outputPin(8, '2Y'),
      inputPin(9, '2A'),
      inputPin(10, '2B'),
      ncPin(11),
      inputPin(12, '2C'),
      inputPin(13, '2D'),
      powerPin(14),
    ],
    evaluate: (inputs, state) => ({
      outputs: {
        6: opts.gateFn([inputs[1], inputs[2], inputs[4], inputs[5]]),
        8: opts.gateFn([inputs[9], inputs[10], inputs[12], inputs[13]]),
      },
      nextState: state,
    }),
    datasheet: {
      summary: opts.summary,
      isCombinational: true,
      gateGroups: DUAL_4IN_STANDARD_GATES,
      functionTable: opts.functionTable,
    },
  };
}
