import { isNegedge } from '../../engine/logic';
import { gndPin, inputPin, ncPin, outputPin, powerPin } from '../helpers';
import type { ICDefinition } from '../schema';

interface BinaryCounterState extends Record<string, unknown> {
  qa: number;
  mod8: number;
}

export const IC_74LS93: ICDefinition<BinaryCounterState> = {
  id: '74LS93',
  family: 'LS',
  description: 'Binary Counter (4-bit)',
  category: 'Counters',
  premium: true,
  package: 'DIP14',
  vccPin: 5,
  gndPin: 10,
  propagationDelayNs: 22,
  createInitialState: () => ({ qa: 0, mod8: 0 }),
  pins: [
    inputPin(1, 'CKB#', true),
    inputPin(2, 'R0(1)'),
    inputPin(3, 'R0(2)'),
    ncPin(4),
    powerPin(5),
    ncPin(6),
    ncPin(7),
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
    let mod8 = state.mod8 ?? 0;

    const reset = inputs[2] === '1' && inputs[3] === '1';
    if (reset) {
      qa = 0;
      mod8 = 0;
    } else {
      if (isNegedge(prevInputs[14], inputs[14])) {
        qa = qa ? 0 : 1;
      }
      if (isNegedge(prevInputs[1], inputs[1])) {
        mod8 = (mod8 + 1) & 0x7;
      }
    }

    return {
      outputs: {
        12: qa ? '1' : '0',
        9: mod8 & 1 ? '1' : '0',
        8: mod8 & 2 ? '1' : '0',
        11: mod8 & 4 ? '1' : '0',
      },
      nextState: { qa, mod8 },
    };
  },
  datasheet: {
    summary:
      '4-bit binary ripple counter with divide-by-2 and divide-by-8 sections (wire QA pin 12 to CKB# pin 1 for 0–15 count). VCC=5, GND=10.',
    isCombinational: false,
    functionTable: [
      { inputs: { 'R0(1)': 'H', 'R0(2)': 'H' }, outputs: { QD: 'L', QC: 'L', QB: 'L', QA: 'L' } },
      { inputs: { 'R0(1)': 'L', 'CKA#': '↓' }, outputs: { QA: 'Toggle' } },
      { inputs: { 'R0(1)': 'L', 'CKB#': '↓' }, outputs: { 'QD-QB': 'Mod-8 Binary' } },
    ],
    notes: ['VCC is Pin 5, GND is Pin 10.'],
  },
};
