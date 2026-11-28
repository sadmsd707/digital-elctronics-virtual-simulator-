import { not4 } from '../../engine/logic';
import { gndPin, inputPin, outputPin, powerPin } from '../helpers';
import type { ICDefinition, LogicLevel } from '../schema';

const DATA_PINS = [4, 3, 2, 1, 15, 14, 13, 12] as const;

export const IC_74LS151: ICDefinition = {
  id: '74LS151',
  family: 'LS',
  description: 'Multiplexers (8-to-1 Line)',
  category: 'Decoders/Mux',
  premium: true,
  package: 'DIP16',
  vccPin: 16,
  gndPin: 8,
  propagationDelayNs: 20,
  pins: [
    inputPin(1, 'D3'),
    inputPin(2, 'D2'),
    inputPin(3, 'D1'),
    inputPin(4, 'D0'),
    outputPin(5, 'Y'),
    outputPin(6, 'W', 'output', true),
    inputPin(7, 'G#', true),
    gndPin(8),
    inputPin(9, 'C'),
    inputPin(10, 'B'),
    inputPin(11, 'A'),
    inputPin(12, 'D7'),
    inputPin(13, 'D6'),
    inputPin(14, 'D5'),
    inputPin(15, 'D4'),
    powerPin(16),
  ],
  evaluate: (inputs, state) => {
    const gBar = inputs[7];
    if (gBar === '1') {
      return { outputs: { 5: '0', 6: '1' }, nextState: state };
    }
    if (gBar !== '0') {
      return { outputs: { 5: 'X', 6: 'X' }, nextState: state };
    }

    const a = inputs[11];
    const b = inputs[10];
    const c = inputs[9];
    if (
      (a !== '0' && a !== '1') ||
      (b !== '0' && b !== '1') ||
      (c !== '0' && c !== '1')
    ) {
      return { outputs: { 5: 'X', 6: 'X' }, nextState: state };
    }

    const idx = (c === '1' ? 4 : 0) | (b === '1' ? 2 : 0) | (a === '1' ? 1 : 0);
    const dataPin = DATA_PINS[idx]!;
    const dVal = inputs[dataPin];
    const raw: LogicLevel = dVal === '0' || dVal === '1' ? dVal : 'X';

    return {
      outputs: {
        5: raw,
        6: not4(raw),
      },
      nextState: state,
    };
  },
  datasheet: {
    summary:
      '8-line to 1-line data selector/multiplexer with complementary outputs Y (true) and W (inverted) and active-low strobe G#.',
    isCombinational: true,
    functionTable: [
      { inputs: { 'G#': 'H', C: 'X', B: 'X', A: 'X' }, outputs: { Y: 'L', W: 'H' } },
      { inputs: { 'G#': 'L', 'C B A': '000..111' }, outputs: { Y: 'D(CBA)', W: '!D(CBA)' } },
    ],
  },
};
