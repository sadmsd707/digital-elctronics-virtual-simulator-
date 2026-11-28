import { describe, expect, it } from 'vitest';
import { SimulationEngine } from '../../engine/simulator';
import type { CircuitSpec } from '../../engine/types';
import { getICDefinition } from '../../ics';
import { createDefaultCircuit } from '../../store/circuitStore';

function buildPoweredNandCircuit(): CircuitSpec {
  const circuit = createDefaultCircuit();
  circuit.ics.push({
    id: 'u1',
    icType: '74LS00',
    label: 'U1',
    rotation: 0,
    placement: { kind: 'breadboard', board: 0, col: 5 },
  });
  // Power VCC (pin 14 -> col 5 row a..e) and GND (pin 7 -> col 11 row f..j) via breadboard rails!
  circuit.wires.push(
    { id: 'w_vcc', from: 'bb:0:a:5', to: 'bb:0:top_vcc:5', color: 'red' },
    { id: 'w_gnd', from: 'bb:0:j:11', to: 'bb:0:bot_gnd:11', color: 'black' },
    { id: 'w_in1', from: 'sw:0', to: 'bb:0:h:5', color: 'blue' }, // pin 1
    { id: 'w_in2', from: 'sw:1', to: 'bb:0:h:6', color: 'green' }, // pin 2
    { id: 'w_out', from: 'bb:0:h:7', to: 'led:0', color: 'yellow' }, // pin 3
  );
  return circuit;
}

describe('SimulationEngine', () => {
  it('simulates a powered 74LS00 NAND gate wired through breadboard strips', () => {
    const circuit = buildPoweredNandCircuit();
    const engine = new SimulationEngine(circuit, getICDefinition);

    // SW0=0, SW1=0 -> NAND = 1
    expect(engine.getSnapshot().ledLevels[0]).toBe('1');
    expect(engine.getSnapshot().unpoweredIcIds).toEqual([]);

    // SW0=1, SW1=0 -> NAND = 1
    circuit.switches[0]!.high = true;
    expect(engine.setCircuit(circuit, false).ledLevels[0]).toBe('1');

    // SW0=1, SW1=1 -> NAND = 0
    circuit.switches[1]!.high = true;
    expect(engine.setCircuit(circuit, false).ledLevels[0]).toBe('0');
  });

  it('outputs X and emits NO_POWER when VCC or GND is disconnected or power is OFF', () => {
    const circuit = buildPoweredNandCircuit();
    circuit.wires = circuit.wires.filter((w) => w.id !== 'w_vcc');
    const engine = new SimulationEngine(circuit, getICDefinition);

    const snap = engine.getSnapshot();
    expect(snap.unpoweredIcIds).toContain('u1');
    expect(snap.pinLevels['u1:3']).toBe('X');
    expect(snap.ledLevels[0]).toBe('X');
    expect(snap.diagnostics.some((d) => d.code === 'NO_POWER' && d.icId === 'u1')).toBe(true);

    // Restore VCC, turn master power OFF
    circuit.wires.push({ id: 'w_vcc', from: 'bb:0:a:5', to: 'bb:0:top_vcc:5', color: 'red' });
    circuit.powerOn = false;
    const offSnap = engine.setCircuit(circuit, true);
    expect(offSnap.pinLevels['u1:3']).toBe('X');
    expect(offSnap.diagnostics.some((d) => d.code === 'POWER_OFF')).toBe(true);
  });

  it('supports configurable floatingNetMode (X vs 1) and FLOATING_INPUT warnings', () => {
    const circuit = buildPoweredNandCircuit();
    // Disconnect SW1 from pin 2 (leaving pin 2 floating)
    circuit.wires = circuit.wires.filter((w) => w.id !== 'w_in2');
    circuit.switches[0]!.high = true; // pin 1 = 1, pin 2 = floating

    const engine = new SimulationEngine(circuit, getICDefinition);
    let snap = engine.getSnapshot();
    expect(snap.pinLevels['u1:2']).toBe('Z');
    expect(snap.pinLevels['u1:3']).toBe('X'); // 1 NAND X = X
    expect(snap.diagnostics.some((d) => d.code === 'FLOATING_INPUT' && d.pinNumber === 2)).toBe(true);

    // Switch floatingNetMode to TTL float-high ('1')
    circuit.floatingNetMode = '1';
    snap = engine.setCircuit(circuit, false);
    expect(snap.pinLevels['u1:3']).toBe('0'); // 1 NAND 1 = 0
  });

  it('propagates multi-stage combinational logic (74LS04 -> 74LS08 -> 74LS32)', () => {
    const circuit = createDefaultCircuit();
    circuit.ics.push(
      { id: 'inv', icType: '74LS04', rotation: 0, placement: { kind: 'free', x: 300, y: 150 } },
      { id: 'and', icType: '74LS08', rotation: 0, placement: { kind: 'free', x: 500, y: 150 } },
      { id: 'or', icType: '74LS32', rotation: 0, placement: { kind: 'free', x: 700, y: 150 } },
    );
    circuit.wires.push(
      { id: 'p1', from: 'ic:inv:14', to: 'pwr:vcc:0', color: 'red' },
      { id: 'g1', from: 'ic:inv:7', to: 'pwr:gnd:0', color: 'black' },
      { id: 'p2', from: 'ic:and:14', to: 'pwr:vcc:0', color: 'red' },
      { id: 'g2', from: 'ic:and:7', to: 'pwr:gnd:0', color: 'black' },
      { id: 'p3', from: 'ic:or:14', to: 'pwr:vcc:0', color: 'red' },
      { id: 'g3', from: 'ic:or:7', to: 'pwr:gnd:0', color: 'black' },

      // Output = (!SW0 & SW1) | SW2
      { id: 'w1', from: 'sw:0', to: 'ic:inv:1', color: 'blue' },
      { id: 'w2', from: 'ic:inv:2', to: 'ic:and:1', color: 'blue' },
      { id: 'w3', from: 'sw:1', to: 'ic:and:2', color: 'green' },
      { id: 'w4', from: 'ic:and:3', to: 'ic:or:1', color: 'yellow' },
      { id: 'w5', from: 'sw:2', to: 'ic:or:2', color: 'orange' },
      { id: 'w6', from: 'ic:or:3', to: 'led:0', color: 'red' },
    );

    const engine = new SimulationEngine(circuit, getICDefinition);
    // SW0=0, SW1=0, SW2=0 => (!0 & 0) | 0 = 0
    expect(engine.getSnapshot().ledLevels[0]).toBe('0');

    // SW0=0, SW1=1, SW2=0 => (!0 & 1) | 0 = 1
    circuit.switches[1]!.high = true;
    expect(engine.setCircuit(circuit, false).ledLevels[0]).toBe('1');

    // SW0=1, SW1=1, SW2=0 => (!1 & 1) | 0 = 0
    circuit.switches[0]!.high = true;
    expect(engine.setCircuit(circuit, false).ledLevels[0]).toBe('0');

    // SW0=1, SW1=1, SW2=1 => (!1 & 1) | 1 = 1
    circuit.switches[2]!.high = true;
    expect(engine.setCircuit(circuit, false).ledLevels[0]).toBe('1');
  });

  it('simulates a 74LS00 seated in a Universal IC Socket wired via socket pins', () => {
    const circuit = createDefaultCircuit();
    circuit.ics.push({
      id: 'u1',
      icType: '74LS00',
      label: 'U1',
      rotation: 0,
      placement: { kind: 'socket', socketIndex: 0 },
    });
    circuit.wires.push(
      { id: 'v', from: 'sock:0:16', to: 'pwr:vcc:0', color: 'red' }, // pin 14 -> +5V rail
      { id: 'g', from: 'sock:0:7', to: 'pwr:gnd:0', color: 'black' }, // pin 7 -> GND rail
      { id: 'a', from: 'sw:0', to: 'sock:0:1', color: 'blue' }, // pin 1
      { id: 'b', from: 'sw:1', to: 'sock:0:2', color: 'green' }, // pin 2
      { id: 'y', from: 'sock:0:3', to: 'led:0', color: 'red' }, // pin 3
    );

    const engine = new SimulationEngine(circuit, getICDefinition);
    expect(engine.getSnapshot().unpoweredIcIds).toEqual([]);
    expect(engine.getSnapshot().ledLevels[0]).toBe('1');

    circuit.switches[0]!.high = true;
    circuit.switches[1]!.high = true;
    expect(engine.setCircuit(circuit, false).ledLevels[0]).toBe('0');
  });

  it('detects gated odd-gate ring oscillator without hanging', () => {
    const circuit = createDefaultCircuit();
    circuit.ics.push({
      id: 'nand',
      icType: '74LS00',
      rotation: 0,
      placement: { kind: 'free', x: 300, y: 150 },
    });
    circuit.wires.push(
      { id: 'p', from: 'ic:nand:14', to: 'pwr:vcc:0', color: 'red' },
      { id: 'g', from: 'ic:nand:7', to: 'pwr:gnd:0', color: 'black' },
      // Gate 1 enabled by SW0: 1A=SW0, 1B=3Y, 1Y->(2A,2B)->2Y->(3A,3B)->3Y->1B
      { id: 'en', from: 'sw:0', to: 'ic:nand:1', color: 'green' },
      { id: 'r1', from: 'ic:nand:3', to: 'ic:nand:4', color: 'blue' },
      { id: 'r2', from: 'ic:nand:3', to: 'ic:nand:5', color: 'blue' },
      { id: 'r3', from: 'ic:nand:6', to: 'ic:nand:9', color: 'blue' },
      { id: 'r4', from: 'ic:nand:6', to: 'ic:nand:10', color: 'blue' },
      { id: 'r5', from: 'ic:nand:8', to: 'ic:nand:2', color: 'blue' },
    );

    // SW0=0 initializes loop cleanly to steady state (1Y=1, 2Y=0, 3Y=1)
    circuit.switches[0]!.high = false;
    const engine = new SimulationEngine(circuit, getICDefinition);
    expect(engine.getSnapshot().diagnostics.some((d) => d.code === 'OSCILLATION')).toBe(false);

    // SW0=1 closes odd-inversion loop -> triggers OSCILLATION guard
    circuit.switches[0]!.high = true;
    const oscSnap = engine.setCircuit(circuit, false);
    expect(oscSnap.diagnostics.some((d) => d.code === 'OSCILLATION')).toBe(true);
  });

  it('supports propagation-delay mode timeline stepping', () => {
    const circuit = createDefaultCircuit();
    circuit.simulationMode = 'delay';
    circuit.ics.push(
      { id: 'inv', icType: '74LS04', rotation: 0, placement: { kind: 'free', x: 300, y: 150 } },
      { id: 'and', icType: '74LS08', rotation: 0, placement: { kind: 'free', x: 500, y: 150 } },
    );
    circuit.wires.push(
      { id: 'p1', from: 'ic:inv:14', to: 'pwr:vcc:0', color: 'red' },
      { id: 'g1', from: 'ic:inv:7', to: 'pwr:gnd:0', color: 'black' },
      { id: 'p2', from: 'ic:and:14', to: 'pwr:vcc:0', color: 'red' },
      { id: 'g2', from: 'ic:and:7', to: 'pwr:gnd:0', color: 'black' },
      { id: 'w1', from: 'sw:0', to: 'ic:inv:1', color: 'blue' },
      { id: 'w2', from: 'ic:inv:2', to: 'ic:and:1', color: 'blue' },
      { id: 'w3', from: 'sw:1', to: 'ic:and:2', color: 'green' },
      { id: 'w4', from: 'ic:and:3', to: 'led:0', color: 'yellow' },
    );

    circuit.switches[0]!.high = false;
    circuit.switches[1]!.high = true;

    const engine = new SimulationEngine(circuit, getICDefinition);
    // At t=0, outputs are still initial 'X', event scheduled at t=10ns
    expect(engine.getSnapshot().timeNs).toBe(0);
    expect(engine.getSnapshot().pinLevels['inv:2']).toBe('X');

    // Step to t=10ns -> inv updates to '1', schedules AND gate for t=20ns
    const s10 = engine.stepDelayEvent();
    expect(s10.timeNs).toBe(10);
    expect(s10.pinLevels['inv:2']).toBe('1');
    expect(s10.ledLevels[0]).toBe('X');
    expect(s10.pendingEventCount).toBeGreaterThan(0);

    // Step to t=20ns -> AND output becomes '1'
    const s20 = engine.stepDelayEvent();
    expect(s20.timeNs).toBe(20);
    expect(s20.ledLevels[0]).toBe('1');

    // Toggle SW0=1 -> propagates through inv (+10ns) and AND (+10ns)
    circuit.switches[0]!.high = true;
    engine.setCircuit(circuit, false);
    const s40 = engine.advanceDelayBy(20);
    expect(s40.timeNs).toBe(40);
    expect(s40.ledLevels[0]).toBe('0');
  });
});
