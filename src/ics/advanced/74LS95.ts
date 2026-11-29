import { isNegedge } from '../../engine/logic';
import { gndPin, inputPin, outputPin, powerPin } from '../helpers';
import type { ICDefinition, LogicLevel } from '../schema';

interface Shift95State extends Record<string, unknown> {
  qa: LogicLevel;
  qb: LogicLevel;
  qc: LogicLevel;
  qd: LogicLevel;
}

function normBit(v: LogicLevel | undefined): LogicLevel {
  return v === '0' || v === '1' ? v : 'X';
}

export const IC_74LS95: ICDefinition<Shift95State> = {
  id: '74LS95',
  family: 'LS',
  description: '4-Bit Parallel-Access Shift Register',
  category: 'Shift registers',
  aliases: ['7495'],
  premium: true,
  package: 'DIP14',
  vccPin: 14,
  gndPin: 7,
  propagationDelayNs: 18,
  createInitialState: () => ({ qa: '0', qb: '0', qc: '0', qd: '0' }),
  pins: [
    inputPin(1, 'SER'),
    inputPin(2, 'A'),
    inputPin(3, 'B'),
    inputPin(4, 'C'),
    inputPin(5, 'D'),
    inputPin(6, 'MODE'),
    gndPin(7),
    inputPin(8, 'CLK2'),
    inputPin(9, 'CLK1'),
    outputPin(10, 'QD'),
    outputPin(11, 'QC'),
    outputPin(12, 'QB'),
    outputPin(13, 'QA'),
    powerPin(14),
  ],
  evaluate: (inputs, state, prevInputs) => {
    let qa = state.qa ?? '0';
    let qb = state.qb ?? '0';
    let qc = state.qc ?? '0';
    let qd = state.qd ?? '0';

    const mode = inputs[6];
    const clk1Negedge = isNegedge(prevInputs[9], inputs[9]);
    const clk2Negedge = isNegedge(prevInputs[8], inputs[8]);

    if (mode === '0') {
      if (clk1Negedge) {
        // Right shift (SER -> QA -> QB -> QC -> QD) on CLK1 falling edge
        const oldQa = qa;
        const oldQb = qb;
        const oldQc = qc;
        qa = normBit(inputs[1]);
        qb = oldQa;
        qc = oldQb;
        qd = oldQc;
      }
    } else if (mode === '1') {
      if (clk2Negedge) {
        // Parallel load (A..D -> QA..QD) on CLK2 falling edge
        qa = normBit(inputs[2]);
        qb = normBit(inputs[3]);
        qc = normBit(inputs[4]);
        qd = normBit(inputs[5]);
      }
    } else if (clk1Negedge || clk2Negedge) {
      qa = 'X';
      qb = 'X';
      qc = 'X';
      qd = 'X';
    }

    return {
      outputs: {
        13: qa,
        12: qb,
        11: qc,
        10: qd,
      },
      nextState: { qa, qb, qc, qd },
    };
  },
  datasheet: {
    summary:
      '4-bit parallel-in/parallel-out shift register with negative-edge clocking: MODE=L shifts right (SER -> QA -> QD) on CLK1 falling edge; MODE=H parallel-loads A..D on CLK2 falling edge.',
    isCombinational: false,
    functionTable: [
      { inputs: { MODE: 'H', CLK2: '↓', CLK1: 'X', SER: 'X', 'A..D': 'a..d' }, outputs: { QA: 'a', QB: 'b', QC: 'c', QD: 'd' } },
      { inputs: { MODE: 'L', CLK2: 'X', CLK1: '↓', SER: 'H', 'A..D': 'X' }, outputs: { QA: 'H', QB: 'QA0', QC: 'QB0', QD: 'QC0' } },
      { inputs: { MODE: 'L', CLK2: 'X', CLK1: '↓', SER: 'L', 'A..D': 'X' }, outputs: { QA: 'L', QB: 'QA0', QC: 'QB0', QD: 'QC0' } },
      { inputs: { MODE: 'H', CLK2: 'H/L/↑', CLK1: 'X', SER: 'X', 'A..D': 'X' }, outputs: { QA: 'QA0', QB: 'QB0', QC: 'QC0', QD: 'QD0' } },
      { inputs: { MODE: 'L', CLK2: 'X', CLK1: 'H/L/↑', SER: 'X', 'A..D': 'X' }, outputs: { QA: 'QA0', QB: 'QB0', QC: 'QC0', QD: 'QD0' } },
    ],
    notes: [
      'Both CLK1 (pin 9, shift) and CLK2 (pin 8, parallel load) are negative-edge (high-to-low) triggered.',
      'To avoid false clocking on the 74LS95, switch MODE only while CLK1 and CLK2 are at the same static logic level (typically HIGH).',
    ],
  },
};
