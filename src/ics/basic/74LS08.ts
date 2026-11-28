import { and4 } from '../../engine/logic';
import { buildQuad2InGateIC } from '../helpers';

export const IC_74LS08 = buildQuad2InGateIC({
  id: '74LS08',
  description: 'Quad 2-input AND gates',
  premium: false,
  propagationDelayNs: 10,
  summary: 'Contains four independent 2-input positive-AND gates (Y = A · B).',
  functionTable: [
    { inputs: { A: 'L', B: 'L' }, outputs: { Y: 'L' } },
    { inputs: { A: 'L', B: 'H' }, outputs: { Y: 'L' } },
    { inputs: { A: 'H', B: 'L' }, outputs: { Y: 'L' } },
    { inputs: { A: 'H', B: 'H' }, outputs: { Y: 'H' } },
  ],
  gateFn: (a, b) => and4([a, b]),
});
