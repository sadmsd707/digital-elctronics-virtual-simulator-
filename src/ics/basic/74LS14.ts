import { not4 } from '../../engine/logic';
import { gndPin, inputPin, outputPin, powerPin, resolveSchmittInput } from '../helpers';
import type { GateGroup, ICDefinition, LogicLevel, PinLevelMap } from '../schema';

interface SchmittHexState extends Record<string, unknown> {
  latchedInputs: Record<number, LogicLevel>;
}

const HEX_SCHMITT_GATES: GateGroup[] = [
  { label: 'Inverter 1 (1A → 1Y)', inputPins: [1], outputPins: [2] },
  { label: 'Inverter 2 (2A → 2Y)', inputPins: [3], outputPins: [4] },
  { label: 'Inverter 3 (3A → 3Y)', inputPins: [5], outputPins: [6] },
  { label: 'Inverter 4 (4A → 4Y)', inputPins: [9], outputPins: [8] },
  { label: 'Inverter 5 (5A → 5Y)', inputPins: [11], outputPins: [10] },
  { label: 'Inverter 6 (6A → 6Y)', inputPins: [13], outputPins: [12] },
];

const PAIRS: readonly [number, number][] = [
  [1, 2],
  [3, 4],
  [5, 6],
  [9, 8],
  [11, 10],
  [13, 12],
];

export const IC_74LS14: ICDefinition<SchmittHexState> = {
  id: '74LS14',
  family: 'LS',
  description: 'Hex Inverters (Schmitt trigger)',
  category: 'Gates',
  premium: false,
  package: 'DIP14',
  vccPin: 14,
  gndPin: 7,
  propagationDelayNs: 15,
  createInitialState: () => ({ latchedInputs: {} }),
  pins: [
    inputPin(1, '1A'),
    outputPin(2, '1Y'),
    inputPin(3, '2A'),
    outputPin(4, '2Y'),
    inputPin(5, '3A'),
    outputPin(6, '3Y'),
    gndPin(7),
    outputPin(8, '4Y'),
    inputPin(9, '4A'),
    outputPin(10, '5Y'),
    inputPin(11, '5A'),
    outputPin(12, '6Y'),
    inputPin(13, '6A'),
    powerPin(14),
  ],
  evaluate: (inputs, state, _prev, context) => {
    const prevLatches = state.latchedInputs ?? {};
    const nextLatches: Record<number, LogicLevel> = {};
    const outputs: PinLevelMap = {};

    for (const [inPin, outPin] of PAIRS) {
      const effectiveIn = resolveSchmittInput(
        inPin,
        inputs,
        context?.analogInputs,
        prevLatches[inPin],
      );
      nextLatches[inPin] = effectiveIn;
      outputs[outPin] = not4(effectiveIn);
    }

    return {
      outputs,
      nextState: { latchedInputs: nextLatches },
    };
  },
  datasheet: {
    summary:
      'Contains six inverters with Schmitt-trigger inputs (typical thresholds VT+ = 1.7V, VT- = 0.9V, hysteresis = 0.8V).',
    isCombinational: true,
    gateGroups: HEX_SCHMITT_GATES,
    functionTable: [
      { inputs: { 'A (<0.9V / L)': 'L' }, outputs: { Y: 'H' } },
      { inputs: { 'A (>1.7V / H)': 'H' }, outputs: { Y: 'L' } },
    ],
    notes: ['Hysteresis retains previous output while analog input stays between 0.9V and 1.7V.'],
  },
};
