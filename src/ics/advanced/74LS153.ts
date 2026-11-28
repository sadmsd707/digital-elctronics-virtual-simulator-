import { gndPin, inputPin, outputPin, powerPin } from '../helpers';
import type { GateGroup, ICDefinition, LogicLevel } from '../schema';

const DUAL_4TO1_GROUPS: GateGroup[] = [
  { label: 'Mux 1 (1G#, A, B, 1C0..1C3 → 1Y)', inputPins: [1, 14, 2, 6, 5, 4, 3], outputPins: [7] },
  { label: 'Mux 2 (2G#, A, B, 2C0..2C3 → 2Y)', inputPins: [15, 14, 2, 10, 11, 12, 13], outputPins: [9] },
];

function eval4to1(
  gBar: LogicLevel | undefined,
  a: LogicLevel | undefined,
  b: LogicLevel | undefined,
  c0: LogicLevel | undefined,
  c1: LogicLevel | undefined,
  c2: LogicLevel | undefined,
  c3: LogicLevel | undefined,
): LogicLevel {
  if (gBar === '1') return '0';
  if (gBar !== '0') return 'X';
  if ((a !== '0' && a !== '1') || (b !== '0' && b !== '1')) return 'X';
  const idx = (b === '1' ? 2 : 0) | (a === '1' ? 1 : 0);
  const selected = [c0, c1, c2, c3][idx];
  return selected === '0' || selected === '1' ? selected : 'X';
}

export const IC_74LS153: ICDefinition = {
  id: '74LS153',
  family: 'LS',
  description: 'Dual 4-Line to 1-Line Multiplexer',
  category: 'Decoders/Mux',
  premium: true,
  package: 'DIP16',
  vccPin: 16,
  gndPin: 8,
  propagationDelayNs: 18,
  pins: [
    inputPin(1, '1G#', true),
    inputPin(2, 'B'),
    inputPin(3, '1C3'),
    inputPin(4, '1C2'),
    inputPin(5, '1C1'),
    inputPin(6, '1C0'),
    outputPin(7, '1Y'),
    gndPin(8),
    outputPin(9, '2Y'),
    inputPin(10, '2C0'),
    inputPin(11, '2C1'),
    inputPin(12, '2C2'),
    inputPin(13, '2C3'),
    inputPin(14, 'A'),
    inputPin(15, '2G#', true),
    powerPin(16),
  ],
  evaluate: (inputs, state) => ({
    outputs: {
      7: eval4to1(inputs[1], inputs[14], inputs[2], inputs[6], inputs[5], inputs[4], inputs[3]),
      9: eval4to1(inputs[15], inputs[14], inputs[2], inputs[10], inputs[11], inputs[12], inputs[13]),
    },
    nextState: state,
  }),
  datasheet: {
    summary:
      'Dual 4-to-1 line data selectors/multiplexers sharing select lines A (pin 14) and B (pin 2), with individual active-low strobes 1G#, 2G#.',
    isCombinational: true,
    gateGroups: DUAL_4TO1_GROUPS,
    functionTable: [
      { inputs: { 'G#': 'H', B: 'X', A: 'X' }, outputs: { Y: 'L' } },
      { inputs: { 'G#': 'L', B: 'L', A: 'L' }, outputs: { Y: 'C0' } },
      { inputs: { 'G#': 'L', B: 'L', A: 'H' }, outputs: { Y: 'C1' } },
      { inputs: { 'G#': 'L', B: 'H', A: 'L' }, outputs: { Y: 'C2' } },
      { inputs: { 'G#': 'L', B: 'H', A: 'H' }, outputs: { Y: 'C3' } },
    ],
  },
};
