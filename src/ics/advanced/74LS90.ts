import { isNegedge } from '../../engine/logic';
import { gndPin, inputPin, ncPin, outputPin, powerPin } from '../helpers';
import type { ICDefinition } from '../schema';

interface DecadeState extends Record<string, unknown> {
  qa: number;
  qb: number;
  qc: number;
  qd: number;
}

export const IC_74LS90: ICDefinition<DecadeState> = {
  id: '74LS90',
  family: 'LS',
  description: 'Decade Counter',
  category: 'Counters',
  premium: true,
  package: 'DIP14',
  vccPin: 5,
  gndPin: 10,
  propagationDelayNs: 22,
  createInitialState: () => ({ qa: 0, qb: 0, qc: 0, qd: 0 }),
  pins: [
    inputPin(1, 'CKB#', true),
    inputPin(2, 'R0(1)'),
    inputPin(3, 'R0(2)'),
    ncPin(4),
    powerPin(5),
    inputPin(6, 'R9(1)'),
    inputPin(7, 'R9(2)'),
    outputPin(8, 'QC'),
    outputPin(9, 'QB'),
    gndPin(10),
    outputPin(11, 'QD'),
    outputPin(12, 'QA'),
    ncPin(13),
    inputPin(14, 'CKA#', true),
  ],
  evaluate: (inputs, state, prevInputs) => {
    let qa = state.qa ?? 0;
    let qb = state.qb ?? 0;
    let qc = state.qc ?? 0;
    let qd = state.qd ?? 0;

    const r9 = inputs[6] === '1' && inputs[7] === '1';
    const r0 = inputs[2] === '1' && inputs[3] === '1';

    if (r9) {
      // Async Set-to-9 overrides Reset-to-0
      qd = 1;
      qc = 0;
      qb = 0;
      qa = 1;
    } else if (r0) {
      qd = 0;
      qc = 0;
      qb = 0;
      qa = 0;
    } else {
      if (isNegedge(prevInputs[14], inputs[14])) {
        qa = qa ? 0 : 1;
      }
      if (isNegedge(prevInputs[1], inputs[1])) {
        const nextQb = !qd && !qb ? 1 : 0;
        const nextQc = qb !== qc ? 1 : 0;
        const nextQd = qb && qc ? 1 : 0;
        qb = nextQb;
        qc = nextQc;
        qd = nextQd;
      }
    }

    return {
      outputs: {
        12: qa ? '1' : '0',
        9: qb ? '1' : '0',
        8: qc ? '1' : '0',
        11: qd ? '1' : '0',
      },
      nextState: { qa, qb, qc, qd },
    };
  },
  datasheet: {
    summary:
      'Divide-by-2 and divide-by-5 ripple counter (wire QA pin 12 to CKB# pin 1 for BCD 0–9 counting). VCC=5, GND=10.',
    isCombinational: false,
    functionTable: [
      { inputs: { 'R0(1)': 'H', 'R0(2)': 'H', 'R9(1)': 'L', 'R9(2)': 'X' }, outputs: { QD: 'L', QC: 'L', QB: 'L', QA: 'L' } },
      { inputs: { 'R0(1)': 'X', 'R0(2)': 'X', 'R9(1)': 'H', 'R9(2)': 'H' }, outputs: { QD: 'H', QC: 'L', QB: 'L', QA: 'H' } },
      { inputs: { 'R0(1)': 'L', 'R9(1)': 'L', 'CKA#': '↓' }, outputs: { QA: 'Toggle' } },
      { inputs: { 'R0(1)': 'L', 'R9(1)': 'L', 'CKB#': '↓' }, outputs: { 'QD-QB': 'Mod-5 Count' } },
    ],
    notes: ['VCC is Pin 5, GND is Pin 10. Negative-edge triggered on CKA# and CKB#.'],
  },
};
