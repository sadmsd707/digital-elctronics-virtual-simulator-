import { nand4 } from '../../engine/logic';
import { buildQuad2InGateIC, toOpenCollector } from '../helpers';

export const IC_74LS38 = buildQuad2InGateIC({
  id: '74LS38',
  description: 'Quad 2-input NAND buffer (open-collector)',
  premium: true,
  outputType: 'open-collector',
  propagationDelayNs: 18,
  summary:
    'Quad 2-input positive-NAND buffer with high-current open-collector outputs; requires pull-up resistor to +5V.',
  functionTable: [
    { inputs: { A: 'L', B: 'L' }, outputs: { Y: 'Z (High w/ pull-up)' } },
    { inputs: { A: 'L', B: 'H' }, outputs: { Y: 'Z (High w/ pull-up)' } },
    { inputs: { A: 'H', B: 'L' }, outputs: { Y: 'Z (High w/ pull-up)' } },
    { inputs: { A: 'H', B: 'H' }, outputs: { Y: 'L' } },
  ],
  notes: ['Open-collector buffer outputs support wired-AND with pull-up resistor.'],
  gateFn: (a, b) => toOpenCollector(nand4([a, b])),
});
