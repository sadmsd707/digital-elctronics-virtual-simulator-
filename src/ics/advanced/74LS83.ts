import { gndPin, inputPin, outputPin, powerPin } from '../helpers';
import type { ICDefinition, LogicLevel } from '../schema';

function fullAdderBit(
  a: LogicLevel | undefined,
  b: LogicLevel | undefined,
  cin: LogicLevel | undefined,
): { sum: LogicLevel; cout: LogicLevel } {
  const known = [a, b, cin].filter((v) => v === '0' || v === '1');
  if (known.length === 3) {
    const total = (a === '1' ? 1 : 0) + (b === '1' ? 1 : 0) + (cin === '1' ? 1 : 0);
    return {
      sum: total & 1 ? '1' : '0',
      cout: total >= 2 ? '1' : '0',
    };
  }
  // Carry is deterministic if two known inputs agree
  const ones = known.filter((v) => v === '1').length;
  const zeros = known.filter((v) => v === '0').length;
  const cout: LogicLevel = ones >= 2 ? '1' : zeros >= 2 ? '0' : 'X';
  return { sum: 'X', cout };
}

export const IC_74LS83: ICDefinition = {
  id: '74LS83',
  family: 'LS',
  description: '4-Bit Binary Full Adder',
  category: 'Arithmetic',
  premium: true,
  package: 'DIP16',
  vccPin: 5,
  gndPin: 12,
  propagationDelayNs: 24,
  pins: [
    inputPin(1, 'A4'),
    outputPin(2, 'S3'),
    inputPin(3, 'A3'),
    inputPin(4, 'B3'),
    powerPin(5),
    outputPin(6, 'S2'),
    inputPin(7, 'B2'),
    inputPin(8, 'A2'),
    outputPin(9, 'S1'),
    inputPin(10, 'A1'),
    inputPin(11, 'B1'),
    gndPin(12),
    inputPin(13, 'C0'),
    outputPin(14, 'C4'),
    outputPin(15, 'S4'),
    inputPin(16, 'B4'),
  ],
  evaluate: (inputs, state) => {
    const b1 = fullAdderBit(inputs[10], inputs[11], inputs[13]);
    const b2 = fullAdderBit(inputs[8], inputs[7], b1.cout);
    const b3 = fullAdderBit(inputs[3], inputs[4], b2.cout);
    const b4 = fullAdderBit(inputs[1], inputs[16], b3.cout);

    return {
      outputs: {
        9: b1.sum,
        6: b2.sum,
        2: b3.sum,
        15: b4.sum,
        14: b4.cout,
      },
      nextState: state,
    };
  },
  datasheet: {
    summary:
      '4-bit binary full adder with fast carry (A1–A4 + B1–B4 + C0 → S1–S4, C4). Non-standard power pins: VCC=5, GND=12.',
    isCombinational: true,
    functionTable: [
      { inputs: { A: '0000', B: '0000', C0: '0' }, outputs: { 'S4..S1': '0000', C4: '0' } },
      { inputs: { A: '0101', B: '0011', C0: '0' }, outputs: { 'S4..S1': '1000', C4: '0' } },
      { inputs: { A: '1111', B: '0001', C0: '0' }, outputs: { 'S4..S1': '0000', C4: '1' } },
    ],
    notes: ['VCC is Pin 5, GND is Pin 12 (unlike 74LS283).'],
  },
};
