import { describe, expect, it } from 'vitest';
import { routeOrthogonalWire } from '../../components/canvas/wireRouter';
import { getICDefinition } from '../../ics';
import { createDefaultCircuit } from '../../store/circuitStore';
import {
  findNextAvailableSocket,
  getSocketCenter,
  getSocketPinPosition,
  hitTestTerminal,
  snapPointToUniversalSocket,
} from '../../utils/breadboardLayout';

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
});
