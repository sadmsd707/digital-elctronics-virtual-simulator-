import { gndPin, inputPin, outputPin, powerPin } from '../helpers';
import type { ICDefinition, PinLevelMap } from '../schema';

const OUTPUT_PINS_Y0_TO_Y7 = [15, 14, 13, 12, 11, 10, 9, 7] as const;

export const IC_74LS138: ICDefinition = {
  id: '74LS138',
  family: 'LS',
  description: 'Decoders (3-to-8 Line)',
  category: 'Decoders/Mux',
  premium: true,
  package: 'DIP16',
  vccPin: 16,
  gndPin: 8,
  propagationDelayNs: 22,
  pins: [
    inputPin(1, 'A'),
    inputPin(2, 'B'),
    inputPin(3, 'C'),
    inputPin(4, 'G2A#', true),
    inputPin(5, 'G2B#', true),
    inputPin(6, 'G1'),
    outputPin(7, 'Y7#', 'output', true),
    gndPin(8),
    outputPin(9, 'Y6#', 'output', true),
    outputPin(10, 'Y5#', 'output', true),
    outputPin(11, 'Y4#', 'output', true),
    outputPin(12, 'Y3#', 'output', true),
    outputPin(13, 'Y2#', 'output', true),
    outputPin(14, 'Y1#', 'output', true),
    outputPin(15, 'Y0#', 'output', true),
    powerPin(16),
  ],
  evaluate: (inputs, state) => {
    const g2a = inputs[4];
    const g2b = inputs[5];
    const g1 = inputs[6];

    const outputs: PinLevelMap = {};

    // Disabled if any enable is in its inactive state
    if (g1 === '0' || g2a === '1' || g2b === '1') {
      for (const pin of OUTPUT_PINS_Y0_TO_Y7) outputs[pin] = '1';
      return { outputs, nextState: state };
    }

    if (g1 !== '1' || g2a !== '0' || g2b !== '0') {
      for (const pin of OUTPUT_PINS_Y0_TO_Y7) outputs[pin] = 'X';
      return { outputs, nextState: state };
    }

    const a = inputs[1];
    const b = inputs[2];
    const c = inputs[3];
    if (
      (a !== '0' && a !== '1') ||
      (b !== '0' && b !== '1') ||
      (c !== '0' && c !== '1')
    ) {
      for (const pin of OUTPUT_PINS_Y0_TO_Y7) outputs[pin] = 'X';
      return { outputs, nextState: state };
    }

    const selected = (c === '1' ? 4 : 0) | (b === '1' ? 2 : 0) | (a === '1' ? 1 : 0);
    OUTPUT_PINS_Y0_TO_Y7.forEach((pin, idx) => {
      outputs[pin] = idx === selected ? '0' : '1';
    });

    return { outputs, nextState: state };
  },
  datasheet: {
    summary:
      '3-line to 8-line decoder/demultiplexer with active-low outputs (Y0#–Y7#) and three enable inputs (G1, G2A#, G2B#).',
    isCombinational: true,
    functionTable: [
      { inputs: { G1: 'L', 'G2A#': 'X', 'G2B#': 'X', C: 'X', B: 'X', A: 'X' }, outputs: { 'Y0#..Y7#': 'All H' } },
      { inputs: { G1: 'X', 'G2A#': 'H', 'G2B#': 'X', C: 'X', B: 'X', A: 'X' }, outputs: { 'Y0#..Y7#': 'All H' } },
      { inputs: { G1: 'X', 'G2A#': 'X', 'G2B#': 'H', C: 'X', B: 'X', A: 'X' }, outputs: { 'Y0#..Y7#': 'All H' } },
      { inputs: { G1: 'H', 'G2A#': 'L', 'G2B#': 'L', C: '0..1', B: '0..1', A: '0..1' }, outputs: { 'Y(CBA)#': 'L (others H)' } },
    ],
  },
};
