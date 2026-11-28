import { gndPin, inputPin, outputPin, powerPin } from '../helpers';
import type { ICDefinition, LogicLevel } from '../schema';

export const IC_74LS85: ICDefinition = {
  id: '74LS85',
  family: 'LS',
  description: '4-Bit Magnitude comparators',
  category: 'Arithmetic',
  premium: true,
  package: 'DIP16',
  vccPin: 16,
  gndPin: 8,
  propagationDelayNs: 24,
  pins: [
    inputPin(1, 'B3'),
    inputPin(2, 'I(A<B)'),
    inputPin(3, 'I(A=B)'),
    inputPin(4, 'I(A>B)'),
    outputPin(5, 'O(A>B)'),
    outputPin(6, 'O(A=B)'),
    outputPin(7, 'O(A<B)'),
    gndPin(8),
    inputPin(9, 'B0'),
    inputPin(10, 'A0'),
    inputPin(11, 'B1'),
    inputPin(12, 'A1'),
    inputPin(13, 'A2'),
    inputPin(14, 'B2'),
    inputPin(15, 'A3'),
    powerPin(16),
  ],
  evaluate: (inputs, state) => {
    const pairs: [LogicLevel | undefined, LogicLevel | undefined][] = [
      [inputs[15], inputs[1]], // MSB bit 3
      [inputs[13], inputs[14]], // bit 2
      [inputs[12], inputs[11]], // bit 1
      [inputs[10], inputs[9]], // LSB bit 0
    ];

    for (const [aBit, bBit] of pairs) {
      if ((aBit !== '0' && aBit !== '1') || (bBit !== '0' && bBit !== '1')) {
        return { outputs: { 5: 'X', 6: 'X', 7: 'X' }, nextState: state };
      }
      if (aBit === '1' && bBit === '0') {
        return { outputs: { 5: '1', 6: '0', 7: '0' }, nextState: state };
      }
      if (aBit === '0' && bBit === '1') {
        return { outputs: { 5: '0', 6: '0', 7: '1' }, nextState: state };
      }
    }

    // All 4 bits equal: resolve cascade inputs I(A<B)=2, I(A=B)=3, I(A>B)=4
    const iLt = inputs[2];
    const iEq = inputs[3];
    const iGt = inputs[4];

    if (iEq === '1') {
      return { outputs: { 5: '0', 6: '1', 7: '0' }, nextState: state };
    }
    if (iEq !== '0') {
      return { outputs: { 5: 'X', 6: 'X', 7: 'X' }, nextState: state };
    }
    if ((iLt !== '0' && iLt !== '1') || (iGt !== '0' && iGt !== '1')) {
      return { outputs: { 5: 'X', 6: '0', 7: 'X' }, nextState: state };
    }

    if (iGt === '1' && iLt === '0') {
      return { outputs: { 5: '1', 6: '0', 7: '0' }, nextState: state };
    }
    if (iGt === '0' && iLt === '1') {
      return { outputs: { 5: '0', 6: '0', 7: '1' }, nextState: state };
    }
    if (iGt === '1' && iLt === '1') {
      return { outputs: { 5: '0', 6: '0', 7: '0' }, nextState: state };
    }
    // iGt === '0' && iLt === '0' && iEq === '0' => O(A>B)=H, O(A=B)=L, O(A<B)=H per TI datasheet
    return { outputs: { 5: '1', 6: '0', 7: '1' }, nextState: state };
  },
  datasheet: {
    summary:
      'Compares two 4-bit binary or BCD words (A3..A0 vs B3..B0) with active-high cascading inputs I(A<B), I(A=B), I(A>B).',
    isCombinational: true,
    functionTable: [
      { inputs: { 'A vs B': 'A > B', 'I(<)': 'X', 'I(=)': 'X', 'I(>)': 'X' }, outputs: { 'O(>)': 'H', 'O(=)': 'L', 'O(<)': 'L' } },
      { inputs: { 'A vs B': 'A < B', 'I(<)': 'X', 'I(=)': 'X', 'I(>)': 'X' }, outputs: { 'O(>)': 'L', 'O(=)': 'L', 'O(<)': 'H' } },
      { inputs: { 'A vs B': 'A = B', 'I(<)': 'X', 'I(=)': 'H', 'I(>)': 'X' }, outputs: { 'O(>)': 'L', 'O(=)': 'H', 'O(<)': 'L' } },
      { inputs: { 'A vs B': 'A = B', 'I(<)': 'L', 'I(=)': 'L', 'I(>)': 'H' }, outputs: { 'O(>)': 'H', 'O(=)': 'L', 'O(<)': 'L' } },
      { inputs: { 'A vs B': 'A = B', 'I(<)': 'H', 'I(=)': 'L', 'I(>)': 'L' }, outputs: { 'O(>)': 'L', 'O(=)': 'L', 'O(<)': 'H' } },
      { inputs: { 'A vs B': 'A = B', 'I(<)': 'H', 'I(=)': 'L', 'I(>)': 'H' }, outputs: { 'O(>)': 'L', 'O(=)': 'L', 'O(<)': 'L' } },
      { inputs: { 'A vs B': 'A = B', 'I(<)': 'L', 'I(=)': 'L', 'I(>)': 'L' }, outputs: { 'O(>)': 'H', 'O(=)': 'L', 'O(<)': 'H' } },
    ],
  },
};
