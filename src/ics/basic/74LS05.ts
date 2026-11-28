import { not4 } from '../../engine/logic';
import { gndPin, inputPin, outputPin, powerPin, toOpenCollector } from '../helpers';
import type { GateGroup, ICDefinition } from '../schema';

const HEX_OC_GATES: GateGroup[] = [
  { label: 'Inverter 1 (1A → 1Y)', inputPins: [1], outputPins: [2] },
  { label: 'Inverter 2 (2A → 2Y)', inputPins: [3], outputPins: [4] },
  { label: 'Inverter 3 (3A → 3Y)', inputPins: [5], outputPins: [6] },
  { label: 'Inverter 4 (4A → 4Y)', inputPins: [9], outputPins: [8] },
  { label: 'Inverter 5 (5A → 5Y)', inputPins: [11], outputPins: [10] },
  { label: 'Inverter 6 (6A → 6Y)', inputPins: [13], outputPins: [12] },
];

export const IC_74LS05: ICDefinition = {
  id: '74LS05',
  family: 'LS',
  description: 'Hex Inverters (open-collector)',
  category: 'Gates',
  premium: false,
  package: 'DIP14',
  vccPin: 14,
  gndPin: 7,
  propagationDelayNs: 18,
  pins: [
    inputPin(1, '1A'),
    outputPin(2, '1Y', 'open-collector'),
    inputPin(3, '2A'),
    outputPin(4, '2Y', 'open-collector'),
    inputPin(5, '3A'),
    outputPin(6, '3Y', 'open-collector'),
    gndPin(7),
    outputPin(8, '4Y', 'open-collector'),
    inputPin(9, '4A'),
    outputPin(10, '5Y', 'open-collector'),
    inputPin(11, '5A'),
    outputPin(12, '6Y', 'open-collector'),
    inputPin(13, '6A'),
    powerPin(14),
  ],
  evaluate: (inputs, state) => ({
    outputs: {
      2: toOpenCollector(not4(inputs[1])),
      4: toOpenCollector(not4(inputs[3])),
      6: toOpenCollector(not4(inputs[5])),
      8: toOpenCollector(not4(inputs[9])),
      10: toOpenCollector(not4(inputs[11])),
      12: toOpenCollector(not4(inputs[13])),
    },
    nextState: state,
  }),
  datasheet: {
    summary: 'Contains six independent inverters with open-collector outputs.',
    isCombinational: true,
    gateGroups: HEX_OC_GATES,
    functionTable: [
      { inputs: { A: 'L' }, outputs: { Y: 'Z (High w/ pull-up)' } },
      { inputs: { A: 'H' }, outputs: { Y: 'L' } },
    ],
    notes: ['Requires external pull-up resistor to +5V for logic HIGH output.'],
  },
};
