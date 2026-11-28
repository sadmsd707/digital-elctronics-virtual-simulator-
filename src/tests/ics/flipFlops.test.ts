import { describe, expect, it } from 'vitest';
import { getICDefinition } from '../../ics';
import type { PinLevelMap } from '../../ics/schema';

describe('Flip-Flops (74LS74 & 74LS76)', () => {
  it('verifies 74LS74 Dual Positive-Edge D Flip-Flop async & posedge behavior', () => {
    const ic = getICDefinition('74LS74')!;
    expect(ic.vccPin).toBe(14);
    expect(ic.gndPin).toBe(7);

    let state = ic.createInitialState!();
    let prev: PinLevelMap = { 1: '1', 2: '0', 3: '0', 4: '1', 10: '1', 11: '0', 12: '0', 13: '1' };

    // Async Preset FF1 (pin 4 = 0)
    let curr: PinLevelMap = { ...prev, 4: '0' };
    let res = ic.evaluate(curr, state, prev);
    expect(res.outputs[5]).toBe('1');
    expect(res.outputs[6]).toBe('0');
    state = res.nextState;
    prev = curr;

    // Async Clear FF1 (pin 1 = 0, pin 4 = 1)
    curr = { ...prev, 4: '1', 1: '0' };
    res = ic.evaluate(curr, state, prev);
    expect(res.outputs[5]).toBe('0');
    expect(res.outputs[6]).toBe('1');
    state = res.nextState;
    prev = curr;

    // Both PRE#=0 and CLR#=0 -> Q=1 and Q#=1
    curr = { ...prev, 4: '0', 1: '0' };
    res = ic.evaluate(curr, state, prev);
    expect(res.outputs[5]).toBe('1');
    expect(res.outputs[6]).toBe('1');
    state = res.nextState;
    prev = curr;

    // Release async, change D=1 while CLK=0 (should NOT latch yet)
    curr = { ...prev, 4: '1', 1: '1', 2: '1', 3: '0' };
    res = ic.evaluate(curr, state, prev);
    state = res.nextState;
    prev = curr;
    const beforeClk = res.outputs[5];

    // Rising edge on 1CLK (0 -> 1) latches D=1 -> Q=1, Q#=0
    curr = { ...prev, 3: '1' };
    res = ic.evaluate(curr, state, prev);
    expect(res.outputs[5]).toBe('1');
    expect(res.outputs[6]).toBe('0');
    expect(beforeClk).toBe('0');
    state = res.nextState;
    prev = curr;

    // Test FF2 on falling edge (1 -> 0) should hold Q2
    curr = { ...prev, 12: '1', 11: '1' };
    res = ic.evaluate(curr, state, prev);
    expect(res.outputs[9]).toBe('1');
    state = res.nextState;
    prev = curr;

    curr = { ...prev, 12: '0', 11: '0' }; // falling edge holds
    res = ic.evaluate(curr, state, prev);
    expect(res.outputs[9]).toBe('1');
  });

  it('verifies 74LS76 Master-Slave J-K Flip-Flop (VCC=5, GND=13, 1s catching & negedge slave transfer)', () => {
    const ic = getICDefinition('74LS76')!;
    expect(ic.package).toBe('DIP16');
    expect(ic.vccPin).toBe(5);
    expect(ic.gndPin).toBe(13);

    let state = ic.createInitialState!();
    let prev: PinLevelMap = {
      1: '0',
      2: '1',
      3: '1',
      4: '0',
      14: '0',
      6: '0',
      7: '1',
      8: '1',
      9: '0',
      12: '0',
    };

    // Async Clear FF1 -> Q1=0, Q1#=1
    let curr: PinLevelMap = { ...prev, 3: '0' };
    let res = ic.evaluate(curr, state, prev);
    expect(res.outputs[16]).toBe('0');
    expect(res.outputs[15]).toBe('1');
    state = res.nextState;
    prev = curr;

    // Release Clear, set J=1, K=0, raise CLK=1 (master captures, slave MUST still hold 0!)
    curr = { ...prev, 3: '1', 4: '1', 14: '0', 1: '1' };
    res = ic.evaluate(curr, state, prev);
    expect(res.outputs[16]).toBe('0'); // Slave has NOT updated yet while CLK=1
    state = res.nextState;
    prev = curr;

    // Drop J back to 0 while CLK=1 (1s-catching!), then falling edge CLK: 1->0 transfers master=1 to slave!
    curr = { ...prev, 4: '0', 1: '1' };
    res = ic.evaluate(curr, state, prev);
    expect(res.outputs[16]).toBe('0');
    state = res.nextState;
    prev = curr;

    curr = { ...prev, 1: '0' }; // falling edge
    res = ic.evaluate(curr, state, prev);
    expect(res.outputs[16]).toBe('1');
    expect(res.outputs[15]).toBe('0');
    state = res.nextState;
    prev = curr;

    // Toggle mode J=1, K=1: pulse high then low -> toggles Q1 to 0
    curr = { ...prev, 4: '1', 14: '1', 1: '1' };
    res = ic.evaluate(curr, state, prev);
    state = res.nextState;
    prev = curr;

    curr = { ...prev, 1: '0' };
    res = ic.evaluate(curr, state, prev);
    expect(res.outputs[16]).toBe('0');
    expect(res.outputs[15]).toBe('1');
  });
});
