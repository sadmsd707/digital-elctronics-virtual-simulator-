import { nand4 } from '../../engine/logic';
import {
  QUAD_2IN_STANDARD_GATES,
  gndPin,
  inputPin,
  outputPin,
  powerPin,
  resolveSchmittInput,
} from '../helpers';
import type { ICDefinition, LogicLevel, PinLevelMap } from '../schema';

interface SchmittQuadState extends Record<string, unknown> {
  latchedInputs: Record<number, LogicLevel>;
}

const GATE_PINS: readonly [number, number, number][] = [
  [1, 2, 3],
  [4, 5, 6],
  [9, 10, 8],
  [12, 13, 11],
];

export const IC_74LS132: ICDefinition<SchmittQuadState> = {
  id: '74LS132',
  family: 'LS',
  description: 'Quad 2-input NAND Schmitt Trigger',
  category: 'Gates',
  premium: true,
  package: 'DIP14',
  vccPin: 14,
  gndPin: 7,
  propagationDelayNs: 15,
  createInitialState: () => ({ latchedInputs: {} }),
  pins: [
    inputPin(1, '1A'),
    inputPin(2, '1B'),
    outputPin(3, '1Y'),
    inputPin(4, '2A'),
    inputPin(5, '2B'),
    outputPin(6, '2Y'),
    gndPin(7),
    outputPin(8, '3Y'),
    inputPin(9, '3A'),
    inputPin(10, '3B'),
    outputPin(11, '4Y'),
    inputPin(12, '4A'),
    inputPin(13, '4B'),
    powerPin(14),
  ],
  evaluate: (inputs, state, _prev, context) => {
    const prevLatches = state.latchedInputs ?? {};
    const nextLatches: Record<number, LogicLevel> = {};
    const outputs: PinLevelMap = {};

    for (const [aPin, bPin, yPin] of GATE_PINS) {
      const a = resolveSchmittInput(aPin, inputs, context?.analogInputs, prevLatches[aPin]);
      const b = resolveSchmittInput(bPin, inputs, context?.analogInputs, prevLatches[bPin]);
      nextLatches[aPin] = a;
      nextLatches[bPin] = b;
      outputs[yPin] = nand4([a, b]);
    }

    return {
      outputs,
      nextState: { latchedInputs: nextLatches },
    };
  },
  datasheet: {
    summary:
      'Quad 2-input positive-NAND Schmitt triggers (VT+ = 1.7V, VT- = 0.9V typical hysteresis).',
    isCombinational: true,
    gateGroups: QUAD_2IN_STANDARD_GATES,
    functionTable: [
      { inputs: { A: 'L', B: 'L' }, outputs: { Y: 'H' } },
      { inputs: { A: 'L', B: 'H' }, outputs: { Y: 'H' } },
      { inputs: { A: 'H', B: 'L' }, outputs: { Y: 'H' } },
      { inputs: { A: 'H', B: 'H' }, outputs: { Y: 'L' } },
    ],
  },
};
