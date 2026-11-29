import { isPosedge, not4 } from '../../engine/logic';
import { gndPin, inputPin, outputPin, powerPin } from '../helpers';
import type { ICDefinition, LogicLevel } from '../schema';

interface Shift195State extends Record<string, unknown> {
  qa: LogicLevel;
  qb: LogicLevel;
  qc: LogicLevel;
  qd: LogicLevel;
}

function normBit(v: LogicLevel | undefined): LogicLevel {
  return v === '0' || v === '1' ? v : 'X';
}

export const IC_74LS195: ICDefinition<Shift195State> = {
  id: '74LS195',
  family: 'LS',
  description: '4-Bit Parallel-Access Shift Register',
  category: 'Shift registers',
  premium: true,
  package: 'DIP16',
  vccPin: 16,
  gndPin: 8,
  propagationDelayNs: 18,
  createInitialState: () => ({ qa: '0', qb: '0', qc: '0', qd: '0' }),
  pins: [
    inputPin(1, 'CLR#', true),
    inputPin(2, 'J'),
    inputPin(3, 'K#', true),
    inputPin(4, 'A'),
    inputPin(5, 'B'),
    inputPin(6, 'C'),
    inputPin(7, 'D'),
    gndPin(8),
    inputPin(9, 'SH/LD#', true),
    inputPin(10, 'CLK'),
    outputPin(11, 'QD#', 'output', true),
    outputPin(12, 'QD'),
    outputPin(13, 'QC'),
    outputPin(14, 'QB'),
    outputPin(15, 'QA'),
    powerPin(16),
  ],
  evaluate: (inputs, state, prevInputs) => {
    let qa = state.qa ?? '0';
    let qb = state.qb ?? '0';
    let qc = state.qc ?? '0';
    let qd = state.qd ?? '0';

    if (inputs[1] === '0') {
      qa = '0';
      qb = '0';
      qc = '0';
      qd = '0';
    } else if (isPosedge(prevInputs[10], inputs[10])) {
      const shLd = inputs[9];
      if (shLd === '0') {
        // Synchronous Parallel Load (A..D -> QA..QD)
        qa = normBit(inputs[4]);
        qb = normBit(inputs[5]);
        qc = normBit(inputs[6]);
        qd = normBit(inputs[7]);
      } else if (shLd === '1') {
        // Synchronous Shift Right (QA -> QB -> QC -> QD), J/K# feeds QA
        const oldQa = qa;
        const oldQb = qb;
        const oldQc = qc;
        const j = inputs[2];
        const kBar = inputs[3];

        if (j === '0' && kBar === '1') {
          qa = oldQa;
        } else if (j === '0' && kBar === '0') {
          qa = '0';
        } else if (j === '1' && kBar === '1') {
          qa = '1';
        } else if (j === '1' && kBar === '0') {
          qa = not4(oldQa);
        } else {
          qa = 'X';
        }

        qb = oldQa;
        qc = oldQb;
        qd = oldQc;
      } else {
        qa = 'X';
        qb = 'X';
        qc = 'X';
        qd = 'X';
      }
    }

    return {
      outputs: {
        15: qa,
        14: qb,
        13: qc,
        12: qd,
        11: not4(qd),
      },
      nextState: { qa, qb, qc, qd },
    };
  },
  datasheet: {
    summary:
      '4-bit parallel-access shift register with asynchronous CLR#, synchronous parallel load (SH/LD#=L), shift-right with J/K# serial inputs (SH/LD#=H), and complementary QD# output.',
    isCombinational: false,
    functionTable: [
      { inputs: { 'CLR#': 'L', 'SH/LD#': 'X', CLK: 'X', J: 'X', 'K#': 'X' }, outputs: { QA: 'L', QB: 'L', QC: 'L', QD: 'L', 'QD#': 'H' } },
      { inputs: { 'CLR#': 'H', 'SH/LD#': 'L', CLK: '↑', 'A..D': 'a..d' }, outputs: { QA: 'a', QB: 'b', QC: 'c', QD: 'd', 'QD#': '!d' } },
      { inputs: { 'CLR#': 'H', 'SH/LD#': 'H', CLK: '↑', J: 'L', 'K#': 'H' }, outputs: { QA: 'QA0', QB: 'QA0', QC: 'QB0', QD: 'QC0' } },
      { inputs: { 'CLR#': 'H', 'SH/LD#': 'H', CLK: '↑', J: 'L', 'K#': 'L' }, outputs: { QA: 'L', QB: 'QA0', QC: 'QB0', QD: 'QC0' } },
      { inputs: { 'CLR#': 'H', 'SH/LD#': 'H', CLK: '↑', J: 'H', 'K#': 'H' }, outputs: { QA: 'H', QB: 'QA0', QC: 'QB0', QD: 'QC0' } },
      { inputs: { 'CLR#': 'H', 'SH/LD#': 'H', CLK: '↑', J: 'H', 'K#': 'L' }, outputs: { QA: '!QA0', QB: 'QA0', QC: 'QB0', QD: 'QC0' } },
    ],
    notes: ['Tie J (pin 2) and K# (pin 3) together to use as a standard single-wire D serial input.'],
  },
};
