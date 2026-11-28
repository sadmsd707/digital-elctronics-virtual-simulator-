import { isPosedge } from '../../engine/logic';
import { gndPin, inputPin, outputPin, powerPin } from '../helpers';
import type { ICDefinition, ICLogicFamily, LogicLevel } from '../schema';

interface Shift194State extends Record<string, unknown> {
  qa: LogicLevel;
  qb: LogicLevel;
  qc: LogicLevel;
  qd: LogicLevel;
}

function normBit(v: LogicLevel | undefined): LogicLevel {
  return v === '0' || v === '1' ? v : 'X';
}

export function create194ShiftRegister(
  id: string,
  family: ICLogicFamily,
  propagationDelayNs: number,
): ICDefinition<Shift194State> {
  return {
    id,
    family,
    description: 'Bidirectional Universal Shift Register',
    category: 'Shift registers',
    premium: true,
    package: 'DIP16',
    vccPin: 16,
    gndPin: 8,
    propagationDelayNs,
    createInitialState: () => ({ qa: '0', qb: '0', qc: '0', qd: '0' }),
    pins: [
      inputPin(1, 'CLR#', true),
      inputPin(2, 'SR'),
      inputPin(3, 'A'),
      inputPin(4, 'B'),
      inputPin(5, 'C'),
      inputPin(6, 'D'),
      inputPin(7, 'SL'),
      gndPin(8),
      inputPin(9, 'S0'),
      inputPin(10, 'S1'),
      inputPin(11, 'CLK'),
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
      } else if (isPosedge(prevInputs[11], inputs[11])) {
        const s0 = inputs[9];
        const s1 = inputs[10];

        if (s1 === '1' && s0 === '1') {
          // Parallel load
          qa = normBit(inputs[3]);
          qb = normBit(inputs[4]);
          qc = normBit(inputs[5]);
          qd = normBit(inputs[6]);
        } else if (s1 === '0' && s0 === '1') {
          // Shift right: SR -> QA -> QB -> QC -> QD
          const oldQa = qa;
          const oldQb = qb;
          const oldQc = qc;
          qa = normBit(inputs[2]);
          qb = oldQa;
          qc = oldQb;
          qd = oldQc;
        } else if (s1 === '1' && s0 === '0') {
          // Shift left: SL -> QD -> QC -> QB -> QA
          const oldQd = qd;
          const oldQc = qc;
          const oldQb = qb;
          qd = normBit(inputs[7]);
          qc = oldQd;
          qb = oldQc;
          qa = oldQb;
        }
        // s1=0, s0=0 => Hold
      }

      return {
        outputs: {
          15: qa,
          14: qb,
          13: qc,
          12: qd,
        },
        nextState: { qa, qb, qc, qd },
      };
    },
    datasheet: {
      summary:
        '4-bit bidirectional universal shift register supporting synchronous parallel load, shift right, shift left, and hold with async CLR#.',
      isCombinational: false,
      functionTable: [
        { inputs: { 'CLR#': 'L', S1: 'X', S0: 'X', CLK: 'X' }, outputs: { QA: 'L', QB: 'L', QC: 'L', QD: 'L' } },
        { inputs: { 'CLR#': 'H', S1: 'L', S0: 'L', CLK: '↑' }, outputs: { QA: 'QA0', QB: 'QB0', QC: 'QC0', QD: 'QD0' } },
        { inputs: { 'CLR#': 'H', S1: 'L', S0: 'H', CLK: '↑' }, outputs: { QA: 'SR', QB: 'QAn', QC: 'QBn', QD: 'QCn' } },
        { inputs: { 'CLR#': 'H', S1: 'H', S0: 'L', CLK: '↑' }, outputs: { QA: 'QBn', QB: 'QCn', QC: 'QDn', QD: 'SL' } },
        { inputs: { 'CLR#': 'H', S1: 'H', S0: 'H', CLK: '↑' }, outputs: { QA: 'A', QB: 'B', QC: 'C', QD: 'D' } },
      ],
    },
  };
}

export const IC_74LS194 = create194ShiftRegister('74LS194', 'LS', 18);
export const IC_74HC194 = create194ShiftRegister('74HC194', 'HC', 12);
