import { or4 } from '../../engine/logic';
import { buildQuad2InGateIC } from '../helpers';

export const IC_74LS32 = buildQuad2InGateIC({
  id: '74LS32',
  description: 'Quad 2-input OR gates',
  premium: false,
  propagationDelayNs: 12,
  summary: 'Contains four independent 2-input positive-OR gates (Y = A + B).',
  functionTable: [
    { inputs: { A: 'L', B: 'L' }, outputs: { Y: 'L' } },
    { inputs: { A: 'L', B: 'H' }, outputs: { Y: 'H' } },
    { inputs: { A: 'H', B: 'L' }, outputs: { Y: 'H' } },
    { inputs: { A: 'H', B: 'H' }, outputs: { Y: 'H' } },
  ],
  gateFn: (a, b) => or4([a, b]),
});
