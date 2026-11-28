import { nand4 } from '../../engine/logic';
import { buildQuad2InGateIC, toOpenCollector } from '../helpers';

export const IC_74LS03 = buildQuad2InGateIC({
  id: '74LS03',
  description: 'Quad 2-input NAND gates (open-collector)',
  premium: false,
  outputType: 'open-collector',
  propagationDelayNs: 18,
  summary:
    'Contains four independent 2-input NAND gates with open-collector outputs; requires an external pull-up resistor for HIGH output and supports wired-AND.',
  functionTable: [
    { inputs: { A: 'L', B: 'L' }, outputs: { Y: 'Z (High w/ pull-up)' } },
    { inputs: { A: 'L', B: 'H' }, outputs: { Y: 'Z (High w/ pull-up)' } },
    { inputs: { A: 'H', B: 'L' }, outputs: { Y: 'Z (High w/ pull-up)' } },
    { inputs: { A: 'H', B: 'H' }, outputs: { Y: 'L' } },
  ],
  notes: ['Open-collector outputs pull LOW (0) or float (Z). Add a pull-up resistor to +5V.'],
  gateFn: (a, b) => toOpenCollector(nand4([a, b])),
});
