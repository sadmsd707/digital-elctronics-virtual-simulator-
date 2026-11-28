import { nor4 } from '../../engine/logic';
import { gndPin, inputPin, outputPin, powerPin } from '../helpers';
import type { GateGroup, ICDefinition } from '../schema';

const QUAD_NOR_GATES: GateGroup[] = [
  { label: 'Gate 1 (1A, 1B → 1Y)', inputPins: [2, 3], outputPins: [1] },
  { label: 'Gate 2 (2A, 2B → 2Y)', inputPins: [5, 6], outputPins: [4] },
  { label: 'Gate 3 (3A, 3B → 3Y)', inputPins: [8, 9], outputPins: [10] },
  { label: 'Gate 4 (4A, 4B → 4Y)', inputPins: [11, 12], outputPins: [13] },
];

export const IC_74LS02: ICDefinition = {
  id: '74LS02',
  family: 'LS',
  description: 'Quad 2-input NOR gates',
  category: 'Gates',
  premium: false,
  package: 'DIP14',
  vccPin: 14,
  gndPin: 7,
  propagationDelayNs: 12,
  pins: [
    outputPin(1, '1Y'),
    inputPin(2, '1A'),
    inputPin(3, '1B'),
    outputPin(4, '2Y'),
    inputPin(5, '2A'),
    inputPin(6, '2B'),
    gndPin(7),
    inputPin(8, '3A'),
    inputPin(9, '3B'),
    outputPin(10, '3Y'),
    inputPin(11, '4A'),
    inputPin(12, '4B'),
    outputPin(13, '4Y'),
    powerPin(14),
  ],
  evaluate: (inputs, state) => ({
    outputs: {
      1: nor4([inputs[2], inputs[3]]),
      4: nor4([inputs[5], inputs[6]]),
      10: nor4([inputs[8], inputs[9]]),
      13: nor4([inputs[11], inputs[12]]),
    },
    nextState: state,
  }),
  datasheet: {
    summary:
      'Contains four independent 2-input positive-NOR gates (Y = !(A + B)) with outputs on pins 1, 4, 10, 13.',
    isCombinational: true,
    gateGroups: QUAD_NOR_GATES,
    functionTable: [
      { inputs: { A: 'L', B: 'L' }, outputs: { Y: 'H' } },
      { inputs: { A: 'L', B: 'H' }, outputs: { Y: 'L' } },
      { inputs: { A: 'H', B: 'L' }, outputs: { Y: 'L' } },
      { inputs: { A: 'H', B: 'H' }, outputs: { Y: 'L' } },
    ],
  },
};
