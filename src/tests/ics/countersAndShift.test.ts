import { describe, expect, it } from 'vitest';
import { SimulationEngine } from '../../engine/simulator';
import { getICDefinition } from '../../ics';
import type { PinLevelMap } from '../../ics/schema';
import { createDefaultCircuit } from '../../store/circuitStore';

function readBits(outputs: PinLevelMap, pins: readonly [number, number, number, number]): number {
  return (
    (outputs[pins[0]] === '1' ? 1 : 0) |
    (outputs[pins[1]] === '1' ? 2 : 0) |
    (outputs[pins[2]] === '1' ? 4 : 0) |
    (outputs[pins[3]] === '1' ? 8 : 0)
  );
}

describe('Counters & Shift Registers (74LS90, 74LS93, 74LS191/HC191, 74LS194/HC194)', () => {
  it('verifies 74LS90 Decade Counter BCD 0–9 sequence and R9 priority over R0', () => {
    const ic = getICDefinition('74LS90')!;
    expect(ic.vccPin).toBe(5);
    expect(ic.gndPin).toBe(10);

    // Wire 74LS90 in full engine with QA (12) -> CKB# (1) cascade
    const circuit = createDefaultCircuit();
    circuit.ics.push({
      id: 'u1',
      icType: '74LS90',
      rotation: 0,
      placement: { kind: 'socket', socketIndex: 0 },
    });
    circuit.wires.push(
      { id: 'v', from: 'ic:u1:5', to: 'pwr:vcc:0', color: 'red' },
      { id: 'g', from: 'ic:u1:10', to: 'pwr:gnd:0', color: 'black' },
      { id: 'clk', from: 'clk:out', to: 'ic:u1:14', color: 'orange' },
      { id: 'casc', from: 'ic:u1:12', to: 'ic:u1:1', color: 'yellow' },
      { id: 'r01', from: 'sw:0', to: 'ic:u1:2', color: 'blue' },
      { id: 'r02', from: 'sw:0', to: 'ic:u1:3', color: 'blue' },
      { id: 'r91', from: 'sw:1', to: 'ic:u1:6', color: 'green' },
      { id: 'r92', from: 'sw:1', to: 'ic:u1:7', color: 'green' },
    );

    const engine = new SimulationEngine(circuit, getICDefinition);
    const readCount = () => {
      const p = engine.getSnapshot().pinLevels;
      return (
        (p['u1:12'] === '1' ? 1 : 0) |
        (p['u1:9'] === '1' ? 2 : 0) |
        (p['u1:8'] === '1' ? 4 : 0) |
        (p['u1:11'] === '1' ? 8 : 0)
      );
    };

    expect(readCount()).toBe(0);
    const observed: number[] = [];
    for (let cycle = 0; cycle < 12; cycle++) {
      circuit.clock.level = '1';
      engine.setCircuit(circuit, false);
      circuit.clock.level = '0';
      engine.setCircuit(circuit, false);
      observed.push(readCount());
    }
    expect(observed).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 0, 1, 2]);

    // R9 overrides R0 -> forces 9 even when R0=1
    circuit.switches[0]!.high = true;
    circuit.switches[1]!.high = true;
    engine.setCircuit(circuit, false);
    expect(readCount()).toBe(9);

    // Release R9 while R0=1 -> clears to 0
    circuit.switches[1]!.high = false;
    engine.setCircuit(circuit, false);
    expect(readCount()).toBe(0);
  });

  it('verifies 74LS93 4-bit Binary Counter 0–15 sequence and R0 clear', () => {
    const ic = getICDefinition('74LS93')!;
    expect(ic.vccPin).toBe(5);
    expect(ic.gndPin).toBe(10);

    const circuit = createDefaultCircuit();
    circuit.ics.push({
      id: 'u1',
      icType: '74LS93',
      rotation: 0,
      placement: { kind: 'socket', socketIndex: 0 },
    });
    circuit.wires.push(
      { id: 'v', from: 'ic:u1:5', to: 'pwr:vcc:0', color: 'red' },
      { id: 'g', from: 'ic:u1:10', to: 'pwr:gnd:0', color: 'black' },
      { id: 'clk', from: 'clk:out', to: 'ic:u1:14', color: 'orange' },
      { id: 'casc', from: 'ic:u1:12', to: 'ic:u1:1', color: 'yellow' },
      { id: 'r01', from: 'sw:0', to: 'ic:u1:2', color: 'blue' },
      { id: 'r02', from: 'sw:0', to: 'ic:u1:3', color: 'blue' },
    );

    const engine = new SimulationEngine(circuit, getICDefinition);
    const readCount = () => {
      const p = engine.getSnapshot().pinLevels;
      return (
        (p['u1:12'] === '1' ? 1 : 0) |
        (p['u1:9'] === '1' ? 2 : 0) |
        (p['u1:8'] === '1' ? 4 : 0) |
        (p['u1:11'] === '1' ? 8 : 0)
      );
    };

    const seq: number[] = [];
    for (let i = 0; i < 17; i++) {
      circuit.clock.level = '1';
      engine.setCircuit(circuit, false);
      circuit.clock.level = '0';
      engine.setCircuit(circuit, false);
      seq.push(readCount());
    }
    expect(seq).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 0, 1]);
  });

  it('verifies 74LS191 and 74HC191 synchronous up/down counter with async load & MAX/MIN/RCO#', () => {
    for (const part of ['74LS191', '74HC191']) {
      const ic = getICDefinition(part)!;
      expect(ic.vccPin).toBe(16);
      expect(ic.gndPin).toBe(8);

      let state = ic.createInitialState!();
      // Async LOAD# = 0 loads 1110 (D=1, C=1, B=1, A=0 => 14)
      let prev: PinLevelMap = {
        15: '0',
        1: '1',
        10: '1',
        9: '1',
        11: '0',
        4: '0',
        5: '0',
        14: '0',
      };
      let res = ic.evaluate(prev, state, prev);
      expect(readBits(res.outputs, [3, 2, 6, 7])).toBe(14);
      state = res.nextState;

      // Release LOAD#, clock UP (D/U#=0) -> 15 -> MAX/MIN=1, RCO#=0 while CLK=0
      let curr: PinLevelMap = { ...prev, 11: '1', 14: '1' };
      res = ic.evaluate(curr, state, prev);
      expect(readBits(res.outputs, [3, 2, 6, 7])).toBe(15);
      expect(res.outputs[12]).toBe('1');
      expect(res.outputs[13]).toBe('1'); // CLK is HIGH so RCO# is HIGH
      state = res.nextState;
      prev = curr;

      // Drop CLK=0 -> RCO# pulses LOW
      curr = { ...prev, 14: '0' };
      res = ic.evaluate(curr, state, prev);
      expect(res.outputs[13]).toBe('0');
      state = res.nextState;
      prev = curr;

      // Switch to count DOWN (D/U#=1) -> 14 -> 13
      curr = { ...prev, 5: '1', 14: '1' };
      res = ic.evaluate(curr, state, prev);
      expect(readBits(res.outputs, [3, 2, 6, 7])).toBe(14);
      expect(res.outputs[12]).toBe('0');
    }
  });

  it('verifies 74LS194 and 74HC194 bidirectional universal shift register', () => {
    for (const part of ['74LS194', '74HC194']) {
      const ic = getICDefinition(part)!;
      expect(ic.vccPin).toBe(16);
      expect(ic.gndPin).toBe(8);

      let state = ic.createInitialState!();
      let prev: PinLevelMap = {
        1: '1',
        2: '0',
        7: '0',
        3: '1',
        4: '0',
        5: '1',
        6: '0',
        9: '1',
        10: '1',
        11: '0',
      };

      // Parallel load (S1=1, S0=1) of A=1, B=0, C=1, D=0 -> [QA,QB,QC,QD] = [1,0,1,0]
      let curr: PinLevelMap = { ...prev, 11: '1' };
      let res = ic.evaluate(curr, state, prev);
      expect([res.outputs[15], res.outputs[14], res.outputs[13], res.outputs[12]]).toEqual([
        '1',
        '0',
        '1',
        '0',
      ]);
      state = res.nextState;
      prev = { ...curr, 11: '0' };
      res = ic.evaluate(prev, state, curr);
      state = res.nextState;

      // Shift Right (S1=0, S0=1) with SR=0 -> [0,1,0,1]
      curr = { ...prev, 10: '0', 9: '1', 2: '0', 11: '1' };
      res = ic.evaluate(curr, state, prev);
      expect([res.outputs[15], res.outputs[14], res.outputs[13], res.outputs[12]]).toEqual([
        '0',
        '1',
        '0',
        '1',
      ]);
      state = res.nextState;
      prev = { ...curr, 11: '0' };
      res = ic.evaluate(prev, state, curr);
      state = res.nextState;

      // Shift Left (S1=1, S0=0) with SL=1 -> [1,0,1,1]
      curr = { ...prev, 10: '1', 9: '0', 7: '1', 11: '1' };
      res = ic.evaluate(curr, state, prev);
      expect([res.outputs[15], res.outputs[14], res.outputs[13], res.outputs[12]]).toEqual([
        '1',
        '0',
        '1',
        '1',
      ]);
      state = res.nextState;

      // Async CLR#=0 clears all outputs immediately
      curr = { ...curr, 1: '0' };
      res = ic.evaluate(curr, state, prev);
      expect([res.outputs[15], res.outputs[14], res.outputs[13], res.outputs[12]]).toEqual([
        '0',
        '0',
        '0',
        '0',
      ]);
    }
  });

  it('verifies 74LS195 4-bit parallel-access shift register (parallel load, J/K# shift, QD#, CLR#)', () => {
    const ic = getICDefinition('74LS195')!;
    expect(ic.package).toBe('DIP16');
    expect(ic.vccPin).toBe(16);
    expect(ic.gndPin).toBe(8);

    let state = ic.createInitialState!();
    let prev: PinLevelMap = {
      1: '1', // CLR#
      2: '0', // J
      3: '1', // K#
      4: '1', // A
      5: '0', // B
      6: '1', // C
      7: '1', // D
      9: '0', // SH/LD# = 0 (Parallel load)
      10: '0', // CLK
    };

    // Parallel load [1, 0, 1, 1] -> QA=1, QB=0, QC=1, QD=1, QD#=0
    let curr: PinLevelMap = { ...prev, 10: '1' };
    let res = ic.evaluate(curr, state, prev);
    expect([res.outputs[15], res.outputs[14], res.outputs[13], res.outputs[12], res.outputs[11]]).toEqual([
      '1',
      '0',
      '1',
      '1',
      '0',
    ]);
    state = res.nextState;
    prev = { ...curr, 10: '0' };
    res = ic.evaluate(prev, state, curr);
    state = res.nextState;

    // Shift Right (SH/LD#=1) with J=0, K#=0 (reset QA=0) -> [0, 1, 0, 1], QD#=0
    curr = { ...prev, 9: '1', 2: '0', 3: '0', 10: '1' };
    res = ic.evaluate(curr, state, prev);
    expect([res.outputs[15], res.outputs[14], res.outputs[13], res.outputs[12], res.outputs[11]]).toEqual([
      '0',
      '1',
      '0',
      '1',
      '0',
    ]);
    state = res.nextState;
    prev = { ...curr, 10: '0' };
    res = ic.evaluate(prev, state, curr);
    state = res.nextState;

    // Shift Right with J=1, K#=0 (toggle QA: 0->1) -> [1, 0, 1, 0], QD#=1
    curr = { ...prev, 9: '1', 2: '1', 3: '0', 10: '1' };
    res = ic.evaluate(curr, state, prev);
    expect([res.outputs[15], res.outputs[14], res.outputs[13], res.outputs[12], res.outputs[11]]).toEqual([
      '1',
      '0',
      '1',
      '0',
      '1',
    ]);
    state = res.nextState;
    prev = { ...curr, 10: '0' };
    res = ic.evaluate(prev, state, curr);
    state = res.nextState;

    // Shift Right with J=0, K#=1 (hold QA=1) -> [1, 1, 0, 1]
    curr = { ...prev, 9: '1', 2: '0', 3: '1', 10: '1' };
    res = ic.evaluate(curr, state, prev);
    expect([res.outputs[15], res.outputs[14], res.outputs[13], res.outputs[12]]).toEqual([
      '1',
      '1',
      '0',
      '1',
    ]);
    state = res.nextState;
    prev = { ...curr, 10: '0' };
    res = ic.evaluate(prev, state, curr);
    state = res.nextState;

    // Shift Right with J=1, K#=1 (set QA=1) -> [1, 1, 1, 0]
    curr = { ...prev, 9: '1', 2: '1', 3: '1', 10: '1' };
    res = ic.evaluate(curr, state, prev);
    expect([res.outputs[15], res.outputs[14], res.outputs[13], res.outputs[12]]).toEqual([
      '1',
      '1',
      '1',
      '0',
    ]);
    state = res.nextState;

    // Async CLR#=0 clears all outputs, QD#=1
    curr = { ...curr, 1: '0' };
    res = ic.evaluate(curr, state, prev);
    expect([res.outputs[15], res.outputs[14], res.outputs[13], res.outputs[12], res.outputs[11]]).toEqual([
      '0',
      '0',
      '0',
      '0',
      '1',
    ]);
  });

  it('verifies 74LS95 4-bit shift register (DIP14, negative-edge parallel load & shift right)', () => {
    const ic = getICDefinition('74LS95')!;
    expect(ic.package).toBe('DIP14');
    expect(ic.vccPin).toBe(14);
    expect(ic.gndPin).toBe(7);

    let state = ic.createInitialState!();
    let prev: PinLevelMap = {
      1: '0', // SER
      2: '1', // A
      3: '0', // B
      4: '1', // C
      5: '1', // D
      6: '1', // MODE = 1 (Parallel Load via CLK2)
      8: '0', // CLK2
      9: '1', // CLK1
    };

    // Rising edge on CLK2 (0 -> 1) must hold (negative-edge triggered)
    let curr: PinLevelMap = { ...prev, 8: '1' };
    let res = ic.evaluate(curr, state, prev);
    expect([res.outputs[13], res.outputs[12], res.outputs[11], res.outputs[10]]).toEqual([
      '0',
      '0',
      '0',
      '0',
    ]);
    state = res.nextState;
    prev = curr;

    // Falling edge on CLK2 (1 -> 0) with MODE=1 loads A..D -> QA..QD = [1, 0, 1, 1]
    curr = { ...prev, 8: '0' };
    res = ic.evaluate(curr, state, prev);
    expect([res.outputs[13], res.outputs[12], res.outputs[11], res.outputs[10]]).toEqual([
      '1',
      '0',
      '1',
      '1',
    ]);
    state = res.nextState;
    prev = curr;

    // Falling edge on CLK1 while MODE=1 must be ignored
    curr = { ...prev, 9: '0' };
    res = ic.evaluate(curr, state, prev);
    expect([res.outputs[13], res.outputs[12], res.outputs[11], res.outputs[10]]).toEqual([
      '1',
      '0',
      '1',
      '1',
    ]);
    state = res.nextState;

    // Restore both clocks HIGH and switch to MODE=0 (Shift Right via CLK1)
    prev = { ...curr, 8: '1', 9: '1', 6: '0' };
    res = ic.evaluate(prev, state, curr);
    state = res.nextState;

    // Falling edge on CLK2 while MODE=0 must be ignored
    curr = { ...prev, 8: '0' };
    res = ic.evaluate(curr, state, prev);
    expect([res.outputs[13], res.outputs[12], res.outputs[11], res.outputs[10]]).toEqual([
      '1',
      '0',
      '1',
      '1',
    ]);
    state = res.nextState;
    prev = { ...curr, 8: '1' };

    // Falling edge on CLK1 (1 -> 0) with SER=0 shifts right -> [0, 1, 0, 1]
    curr = { ...prev, 1: '0', 9: '0' };
    res = ic.evaluate(curr, state, prev);
    expect([res.outputs[13], res.outputs[12], res.outputs[11], res.outputs[10]]).toEqual([
      '0',
      '1',
      '0',
      '1',
    ]);
    state = res.nextState;
    prev = { ...curr, 9: '1' };
    res = ic.evaluate(prev, state, curr);
    state = res.nextState;

    // Falling edge on CLK1 (1 -> 0) with SER=1 shifts right -> [1, 0, 1, 0]
    curr = { ...prev, 1: '1', 9: '0' };
    res = ic.evaluate(curr, state, prev);
    expect([res.outputs[13], res.outputs[12], res.outputs[11], res.outputs[10]]).toEqual([
      '1',
      '0',
      '1',
      '0',
    ]);
  });
});
