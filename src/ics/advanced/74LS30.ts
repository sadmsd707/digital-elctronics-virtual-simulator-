import { nand4 } from '../../engine/logic';
import { gndPin, inputPin, ncPin, outputPin, powerPin } from '../helpers';
import type { ICDefinition } from '../schema';

export const IC_74LS30: ICDefinition = {
  id: '74LS30',
  family: 'LS',
  description: '8-input NAND gate',
  category: 'Gates',
  premium: true,
  package: 'DIP14',
  vccPin: 14,
  gndPin: 7,
  propagationDelayNs: 12,
  pins: [
    inputPin(1, 'A'),
    inputPin(2, 'B'),
    inputPin(3, 'C'),
    inputPin(4, 'D'),
    inputPin(5, 'E'),
    inputPin(6, 'F'),
    gndPin(7),
    outputPin(8, 'Y'),
    ncPin(9),
    ncPin(10),
    inputPin(11, 'G'),
    inputPin(12, 'H'),
    ncPin(13),
    powerPin(14),
  ],
  evaluate: (inputs, state) => ({
    outputs: {
      8: nand4([
        inputs[1],
        inputs[2],
        inputs[3],
        inputs[4],
        inputs[5],
        inputs[6],
        inputs[11],
        inputs[12],
      ]),
    },
    nextState: state,
  }),
  datasheet: {
    summary: 'Single 8-input positive-NAND gate (Y = !(A·B·C·D·E·F·G·H)). Pins 9, 10, 13 are NC.',
    isCombinational: true,
    functionTable: [
      { inputs: { 'A–H': 'All H' }, outputs: { Y: 'L' } },
      { inputs: { 'A–H': 'Any L' }, outputs: { Y: 'H' } },
    ],
  },
};
