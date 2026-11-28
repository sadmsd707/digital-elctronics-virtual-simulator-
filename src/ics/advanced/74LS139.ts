import { gndPin, inputPin, outputPin, powerPin } from '../helpers';
import type { GateGroup, ICDefinition, LogicLevel } from '../schema';

const DUAL_2TO4_GROUPS: GateGroup[] = [
  { label: 'Decoder 1 (1G#, 1A, 1B → 1Y0#..1Y3#)', inputPins: [1, 2, 3], outputPins: [4, 5, 6, 7] },
  { label: 'Decoder 2 (2G#, 2A, 2B → 2Y0#..2Y3#)', inputPins: [15, 14, 13], outputPins: [12, 11, 10, 9] },
];

function eval2to4(
  gBar: LogicLevel | undefined,
  a: LogicLevel | undefined,
  b: LogicLevel | undefined,
): [LogicLevel, LogicLevel, LogicLevel, LogicLevel] {
  if (gBar === '1') return ['1', '1', '1', '1'];
  if (gBar !== '0') return ['X', 'X', 'X', 'X'];
  if ((a !== '0' && a !== '1') || (b !== '0' && b !== '1')) {
    return ['X', 'X', 'X', 'X'];
  }
  const idx = (b === '1' ? 2 : 0) | (a === '1' ? 1 : 0);
  return [
    idx === 0 ? '0' : '1',
    idx === 1 ? '0' : '1',
    idx === 2 ? '0' : '1',
    idx === 3 ? '0' : '1',
  ];
}

export const IC_74LS139: ICDefinition = {
  id: '74LS139',
  family: 'LS',
  description: 'Demultiplexers / Dual 2-to-4 Decoder',
  category: 'Decoders/Mux',
  premium: true,
  package: 'DIP16',
  vccPin: 16,
  gndPin: 8,
  propagationDelayNs: 20,
  pins: [
    inputPin(1, '1G#', true),
    inputPin(2, '1A'),
    inputPin(3, '1B'),
    outputPin(4, '1Y0#', 'output', true),
    outputPin(5, '1Y1#', 'output', true),
    outputPin(6, '1Y2#', 'output', true),
    outputPin(7, '1Y3#', 'output', true),
    gndPin(8),
    outputPin(9, '2Y3#', 'output', true),
    outputPin(10, '2Y2#', 'output', true),
    outputPin(11, '2Y1#', 'output', true),
    outputPin(12, '2Y0#', 'output', true),
    inputPin(13, '2B'),
    inputPin(14, '2A'),
    inputPin(15, '2G#', true),
    powerPin(16),
  ],
  evaluate: (inputs, state) => {
    const [y10, y11, y12, y13] = eval2to4(inputs[1], inputs[2], inputs[3]);
    const [y20, y21, y22, y23] = eval2to4(inputs[15], inputs[14], inputs[13]);

    return {
      outputs: {
        4: y10,
        5: y11,
        6: y12,
        7: y13,
        12: y20,
        11: y21,
        10: y22,
        9: y23,
      },
      nextState: state,
    };
  },
  datasheet: {
    summary: 'Dual independent 2-to-4 line decoders/demultiplexers with active-low enable (G#) and outputs (Y0#–Y3#).',
    isCombinational: true,
    gateGroups: DUAL_2TO4_GROUPS,
    functionTable: [
      { inputs: { 'G#': 'H', B: 'X', A: 'X' }, outputs: { 'Y0#': 'H', 'Y1#': 'H', 'Y2#': 'H', 'Y3#': 'H' } },
      { inputs: { 'G#': 'L', B: 'L', A: 'L' }, outputs: { 'Y0#': 'L', 'Y1#': 'H', 'Y2#': 'H', 'Y3#': 'H' } },
      { inputs: { 'G#': 'L', B: 'L', A: 'H' }, outputs: { 'Y0#': 'H', 'Y1#': 'L', 'Y2#': 'H', 'Y3#': 'H' } },
      { inputs: { 'G#': 'L', B: 'H', A: 'L' }, outputs: { 'Y0#': 'H', 'Y1#': 'H', 'Y2#': 'L', 'Y3#': 'H' } },
      { inputs: { 'G#': 'L', B: 'H', A: 'H' }, outputs: { 'Y0#': 'H', 'Y1#': 'H', 'Y2#': 'H', 'Y3#': 'L' } },
    ],
  },
};
