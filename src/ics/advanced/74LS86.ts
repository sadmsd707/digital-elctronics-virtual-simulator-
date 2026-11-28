import { xor4 } from '../../engine/logic';
import { buildQuad2InGateIC } from '../helpers';

export const IC_74LS86 = buildQuad2InGateIC({
  id: '74LS86',
  description: 'Quad 2-input XOR gates',
  premium: true,
  propagationDelayNs: 14,
  summary: 'Contains four independent 2-input exclusive-OR gates (Y = A ⊕ B).',
  functionTable: [
    { inputs: { A: 'L', B: 'L' }, outputs: { Y: 'L' } },
    { inputs: { A: 'L', B: 'H' }, outputs: { Y: 'H' } },
    { inputs: { A: 'H', B: 'L' }, outputs: { Y: 'H' } },
    { inputs: { A: 'H', B: 'H' }, outputs: { Y: 'L' } },
  ],
  gateFn: (a, b) => xor4(a, b),
});
