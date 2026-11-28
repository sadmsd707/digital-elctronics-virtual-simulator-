import { describe, expect, it } from 'vitest';
import { getBreadboardHoleForICPin, getBreadboardStripKey, parseBreadboardHoleId } from '../../engine/breadboard';
import { isStrongDriver, xnor4 } from '../../engine/logic';
import { DelayEventQueue } from '../../engine/scheduler';
import { SimulationEngine } from '../../engine/simulator';
import { parseUniversalSocketTerminalId } from '../../engine/sockets';
import { generateTruthTables } from '../../engine/truthTable';
import { getICDefinition } from '../../ics';
import { createDefaultCircuit } from '../../store/circuitStore';

describe('Scheduler, Logic, and Scale Stress Tests', () => {
  it('covers logic helpers and breadboard/socket parsing guards', () => {
    expect(xnor4('0', '0')).toBe('1');
    expect(xnor4('0', '1')).toBe('0');
    expect(isStrongDriver('strong1')).toBe(true);
    expect(isStrongDriver('weak1')).toBe(false);
    expect(isStrongDriver('hiZ')).toBe(false);

    expect(parseBreadboardHoleId('invalid')).toBeNull();
    expect(parseBreadboardHoleId('bb:9:a:1')).toBeNull();
    expect(getBreadboardStripKey({ board: 0, row: 'top_vcc', col: 1 })).toBe('rail:vcc');
    expect(getBreadboardStripKey({ board: 0, row: 'bot_gnd', col: 1 })).toBe('rail:gnd');
    expect(getBreadboardHoleForICPin('DIP14', 0, 1, 90, 1)).toBeNull();
    expect(getBreadboardHoleForICPin('DIP14', 0, 1, 0, 99)).toBeNull();

    expect(parseUniversalSocketTerminalId('bad')).toBeNull();
    expect(parseUniversalSocketTerminalId('sock:999:1')).toBeNull();
  });

  it('handles DelayEventQueue inertial replacement, cancel, and empty pop', () => {
    const q = new DelayEventQueue();
    expect(q.peek()).toBeUndefined();
    expect(q.popAllAtNextTimestamp()).toEqual([]);

    q.schedule(20, 'u1', { 3: '1' }, {});
    // Supersede u1 with different output at earlier/later timestamp
    q.schedule(25, 'u1', { 3: '0' }, {});
    // Schedule u2 at 10ns
    q.schedule(10, 'u2', { 2: '1' }, {});
    q.schedule(10, 'u2', { 2: '1' }, { updated: true }); // dedup keep

    const first = q.popAllAtNextTimestamp();
    expect(first).toHaveLength(1);
    expect(first[0]?.icId).toBe('u2');

    const second = q.popAllAtNextTimestamp();
    expect(second).toHaveLength(1);
    expect(second[0]?.timeNs).toBe(25);
    expect(second[0]?.outputs[3]).toBe('0');

    q.schedule(30, 'u3', { 2: '1' }, {});
    q.cancelIc('u3');
    expect(q.peek()).toBeUndefined();
  });

  it('handles push buttons, resetSimulationState, unknown IC, and non-combinational truth table', () => {
    const circuit = createDefaultCircuit();
    circuit.ics.push(
      { id: 'u1', icType: '74LS04', rotation: 0, placement: { kind: 'socket', socketIndex: 0 } },
      { id: 'bad', icType: 'NON_EXISTENT', rotation: 0, placement: { kind: 'socket', socketIndex: 1 } },
    );
    circuit.wires.push(
      { id: 'v', from: 'ic:u1:14', to: 'pwr:vcc:0', color: 'red' },
      { id: 'g', from: 'ic:u1:7', to: 'pwr:gnd:0', color: 'black' },
      { id: 'b', from: 'btn:0', to: 'ic:u1:1', color: 'blue' },
      { id: 'o', from: 'ic:u1:2', to: 'led:0', color: 'red' },
    );

    const engine = new SimulationEngine(circuit, getICDefinition);
    expect(engine.getSnapshot().ledLevels[0]).toBe('1');
    expect(engine.getSnapshot().diagnostics.some((d) => d.code === 'UNKNOWN_IC')).toBe(true);

    circuit.buttons[0]!.pressed = true;
    expect(engine.setCircuit(circuit, false).ledLevels[0]).toBe('0');
    expect(engine.resetSimulationState().ledLevels[0]).toBe('0');
    expect(generateTruthTables(getICDefinition('74LS74')!)).toEqual([]);
  });

  it('simulates 32 ICs in under 50ms per update', () => {
    const circuit = createDefaultCircuit();
    for (let i = 0; i < 32; i++) {
      const id = `u${i}`;
      circuit.ics.push({
        id,
        icType: '74LS04',
        rotation: 0,
        placement: { kind: 'socket', socketIndex: i },
      });
      circuit.wires.push(
        { id: `v${i}`, from: `ic:${id}:14`, to: `pwr:vcc:${i % 12}`, color: 'red' },
        { id: `g${i}`, from: `ic:${id}:7`, to: `pwr:gnd:${i % 12}`, color: 'black' },
      );
      if (i === 0) {
        circuit.wires.push({ id: 'in0', from: 'sw:0', to: 'ic:u0:1', color: 'blue' });
      } else {
        circuit.wires.push({
          id: `c${i}`,
          from: `ic:u${i - 1}:2`,
          to: `ic:u${i}:1`,
          color: 'blue',
        });
      }
    }
    circuit.wires.push({ id: 'out', from: 'ic:u31:2', to: 'led:0', color: 'red' });

    const engine = new SimulationEngine(circuit, getICDefinition);
    const t0 = performance.now();
    circuit.switches[0]!.high = true;
    const snap = engine.setCircuit(circuit, false);
    const elapsedMs = performance.now() - t0;

    // 32 inverters in series = even inversions -> SW0=1 => LED0=1
    expect(snap.ledLevels[0]).toBe('1');
    expect(elapsedMs).toBeLessThan(50);
  });
});
