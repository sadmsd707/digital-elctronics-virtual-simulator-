import { describe, expect, it } from 'vitest';
import { routeOrthogonalWire } from '../../components/canvas/wireRouter';
import { SimulationEngine } from '../../engine/simulator';
import { getICDefinition } from '../../ics';
import { createDefaultCircuit, useCircuitStore } from '../../store/circuitStore';
import {
  findNextAvailableSocket,
  getCanvasHeight,
  getLedSocketPosition,
  getSocketCenter,
  getSocketPinPosition,
  getSwitchSocketPosition,
  hitTestTerminal,
  snapPointToUniversalSocket,
} from '../../utils/breadboardLayout';
import { deserializeCircuitFromJson, serializeCircuitToJson } from '../../utils/serialization';

describe('wireRouter & universal socket layout', () => {
  it('routes straight and orthogonal Manhattan wire paths', () => {
    const straight = routeOrthogonalWire({ x: 10, y: 20 }, { x: 100, y: 20 });
    expect(straight.pathD).toBe('M 10 20 L 100 20');

    const bent = routeOrthogonalWire({ x: 10, y: 20 }, { x: 110, y: 80 }, 2);
    expect(bent.points).toHaveLength(4);
    expect(bent.pathD).toContain('Q ');
  });

  it('snaps universal socket drops and finds next unoccupied socket', () => {
    const c0 = getSocketCenter(0);
    expect(snapPointToUniversalSocket(c0.x, c0.y, 1)).toBe(0);

    const c3 = getSocketCenter(3);
    expect(snapPointToUniversalSocket(c3.x, c3.y, 1)).toBe(3);

    const circuit = createDefaultCircuit();
    expect(circuit.switches).toHaveLength(10);
    expect(circuit.leds).toHaveLength(10);
    expect(circuit.leds.every((led) => led.color === 'red')).toBe(true);
    expect(circuit.sevenSegments).toHaveLength(2);

    circuit.ics.push({
      id: 'u1',
      icType: '74LS00',
      rotation: 0,
      placement: { kind: 'socket', socketIndex: 0 },
    });

    expect(findNextAvailableSocket(circuit.ics)).toBe(1);
  });

  it('hit-tests placed IC pins and universal socket pins accurately', () => {
    const circuit = createDefaultCircuit();
    circuit.ics.push({
      id: 'u1',
      icType: '74LS00',
      rotation: 0,
      placement: { kind: 'socket', socketIndex: 0 },
    });

    // Pin 1 of DIP14 sits on socket 0 pin 1
    const pin1Pos = getSocketPinPosition(0, 1)!;
    const hit = hitTestTerminal(pin1Pos.x, pin1Pos.y, circuit, getICDefinition);
    expect(hit?.terminalId).toBe('ic:u1:1');

    // Empty socket 1 pin 14 resolves to sock:1:14
    const sockPin14 = getSocketPinPosition(1, 14)!;
    const sockHit = hitTestTerminal(sockPin14.x, sockPin14.y, circuit, getICDefinition);
    expect(sockHit?.terminalId).toBe('sock:1:14');
  });

  it('supports configurable input switch & output LED counts, layout, pruning, simulation, and JSON round-trip', () => {
    useCircuitStore.getState().setCircuit(createDefaultCircuit());
    const store = useCircuitStore.getState();

    store.setInputCount(16);
    store.setOutputCount(16);
    store.toggleSwitch(0);
    store.toggleSwitch(15);

    const icId = store.placeIC('74LS00', { kind: 'socket', socketIndex: 0 })!;
    store.addWire(`ic:${icId}:14`, 'pwr:vcc:0', 'red');
    store.addWire(`ic:${icId}:7`, 'pwr:gnd:0', 'black');
    store.addWire('sw:15', `ic:${icId}:1`, 'blue');
    store.addWire('sw:0', `ic:${icId}:2`, 'green');
    store.addWire(`ic:${icId}:3`, 'led:15', 'red');

    const circuit16 = useCircuitStore.getState().circuit;
    expect(circuit16.switches).toHaveLength(16);
    expect(circuit16.leds).toHaveLength(16);
    expect(getCanvasHeight(1, 10)).toBe(768);
    expect(getCanvasHeight(1, 16)).toBeGreaterThan(768);

    // Row 1 hit-testing on sw:15 and led:15
    const sw15Pos = getSwitchSocketPosition(15, 1);
    const led15Pos = getLedSocketPosition(15, circuit16.leds.length);
    expect(hitTestTerminal(sw15Pos.x, sw15Pos.y, circuit16, getICDefinition)?.terminalId).toBe('sw:15');
    expect(hitTestTerminal(led15Pos.x, led15Pos.y, circuit16, getICDefinition)?.terminalId).toBe('led:15');

    // Simulate SW15=1 NAND SW0=1 -> LED15=0
    const engine = new SimulationEngine(circuit16, getICDefinition);
    expect(engine.getSnapshot().ledLevels[15]).toBe('0');

    // JSON round-trip preserves 16 inputs & 16 outputs
    const roundTripped = deserializeCircuitFromJson(serializeCircuitToJson(circuit16));
    expect(roundTripped.switches).toHaveLength(16);
    expect(roundTripped.leds).toHaveLength(16);
    expect(roundTripped.switches[15]?.high).toBe(true);

    // Shrinking prunes out-of-range wires and preserves in-range connections
    useCircuitStore.getState().setInputCount(4);
    useCircuitStore.getState().setOutputCount(4);
    const shrunk = useCircuitStore.getState().circuit;
    expect(shrunk.switches).toHaveLength(4);
    expect(shrunk.leds).toHaveLength(4);
    expect(shrunk.wires.some((w) => w.from === 'sw:15' || w.to === 'led:15')).toBe(false);
    expect(shrunk.wires.some((w) => w.from === 'sw:0')).toBe(true);
  });
});
