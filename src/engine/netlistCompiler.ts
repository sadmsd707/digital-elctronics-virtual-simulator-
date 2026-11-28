import type { ICDefinition } from '../ics/schema';
import {
  getBreadboardHoleForICPin,
  getBreadboardStripKey,
  getPinCountForPackage,
  icPinTerminalId,
  parseBreadboardHoleId,
} from './breadboard';
import {
  UNIVERSAL_SOCKET_COUNT,
  UNIVERSAL_SOCKET_PIN_COUNT,
  getSocketPinForICPin,
  universalSocketTerminalId,
} from './sockets';
import type { CircuitSpec, CompiledNet, NetId, TerminalId } from './types';
import { UnionFind } from './unionFind';

export const POWER_RAIL_STRIP = 'rail:vcc';
export const GND_RAIL_STRIP = 'rail:gnd';

export interface ResistiveBridge {
  id: string;
  netA: NetId;
  netB: NetId;
  ohms: number;
}

export interface CompiledNetlist {
  nets: Record<NetId, CompiledNet>;
  terminalToNet: Record<TerminalId, NetId>;
  stripToNet: Record<string, NetId>;
  bridges: ResistiveBridge[];
  powerNetId: NetId;
  gndNetId: NetId;
}

function registerTerminal(uf: UnionFind, terminalId: TerminalId): void {
  uf.add(terminalId);
  const parsed = parseBreadboardHoleId(terminalId);
  if (parsed) {
    const stripKey = getBreadboardStripKey(parsed);
    uf.add(stripKey);
    uf.union(terminalId, stripKey);
  }
}

/**
 * Compiles breadboard strips, IC pins, power/ground rails, trainer kit terminals,
 * wires, and resistors into electrical nets via Union-Find.
 */
export function compileNetlist(
  circuit: CircuitSpec,
  icLookup: (icType: string) => ICDefinition | undefined,
): CompiledNetlist {
  const uf = new UnionFind();

  // Power and ground supply rails and header sockets
  uf.add(POWER_RAIL_STRIP);
  uf.add(GND_RAIL_STRIP);
  for (let i = 0; i < 16; i++) {
    const vccTerm = `pwr:vcc:${i}`;
    const gndTerm = `pwr:gnd:${i}`;
    uf.add(vccTerm);
    uf.add(gndTerm);
    uf.union(vccTerm, POWER_RAIL_STRIP);
    uf.union(gndTerm, GND_RAIL_STRIP);
  }

  // Register Universal IC Socket terminals so pre-wired sockets exist in netlist
  for (let s = 0; s < UNIVERSAL_SOCKET_COUNT; s++) {
    for (let p = 1; p <= UNIVERSAL_SOCKET_PIN_COUNT; p++) {
      uf.add(universalSocketTerminalId(s, p));
    }
  }

  // Trainer deck peripherals
  for (const sw of circuit.switches) {
    uf.add(`sw:${sw.id}`);
  }
  for (const btn of circuit.buttons) {
    uf.add(`btn:${btn.id}`);
  }
  for (const analog of circuit.analogSources) {
    uf.add(`analog:${analog.id}`);
  }
  for (const led of circuit.leds) {
    uf.add(`led:${led.id}`);
  }
  for (const seg of circuit.sevenSegments) {
    for (let p = 0; p < 8; p++) {
      uf.add(`seg:${seg.id}:${p}`);
    }
  }
  uf.add('clk:out');

  // Placed IC pins + automatic breadboard strip seating
  for (const ic of circuit.ics) {
    const def = icLookup(ic.icType);
    const pinCount = def ? def.pins.length : getPinCountForPackage('DIP14');
    for (let pinNum = 1; pinNum <= pinCount; pinNum++) {
      const pinTerm = icPinTerminalId(ic.id, pinNum);
      uf.add(pinTerm);

      if (def && ic.placement.kind === 'socket') {
        const socketPin = getSocketPinForICPin(def.package, ic.rotation, pinNum);
        if (socketPin !== null) {
          const sockTerm = universalSocketTerminalId(ic.placement.socketIndex, socketPin);
          uf.add(sockTerm);
          uf.union(pinTerm, sockTerm);
        }
      } else if (def && ic.placement.kind === 'breadboard') {
        const hole = getBreadboardHoleForICPin(
          def.package,
          ic.placement.board,
          ic.placement.col,
          ic.rotation,
          pinNum,
        );
        if (hole) {
          const stripKey = getBreadboardStripKey(hole);
          uf.add(stripKey);
          uf.union(pinTerm, stripKey);
        }
      }
    }
  }

  // Wires merge terminals (and their breadboard strips)
  for (const wire of circuit.wires) {
    registerTerminal(uf, wire.from);
    registerTerminal(uf, wire.to);
    uf.union(wire.from, wire.to);
  }

  // Register resistor terminals without merging their two sides
  for (const res of circuit.resistors) {
    registerTerminal(uf, res.from);
    registerTerminal(uf, res.to);
  }

  const groups = uf.groups();
  const powerRoot = uf.find(POWER_RAIL_STRIP);
  const gndRoot = uf.find(GND_RAIL_STRIP);

  const nets: Record<NetId, CompiledNet> = {};
  const terminalToNet: Record<TerminalId, NetId> = {};
  const stripToNet: Record<string, NetId> = {};

  // Deterministic sorted net naming
  const sortedRoots = [...groups.keys()].sort();
  sortedRoots.forEach((root, idx) => {
    const netId = `net_${idx}`;
    const members = groups.get(root) ?? [];
    const sortedMembers = [...members].sort();

    for (const member of sortedMembers) {
      if (member.startsWith('strip:') || member.startsWith('rail:')) {
        stripToNet[member] = netId;
      } else {
        terminalToNet[member] = netId;
      }
    }

    nets[netId] = {
      id: netId,
      terminals: sortedMembers,
      hasPowerRail: root === powerRoot,
      hasGndRail: root === gndRoot,
    };
  });

  const powerNetId = stripToNet[POWER_RAIL_STRIP] ?? 'net_0';
  const gndNetId = stripToNet[GND_RAIL_STRIP] ?? 'net_1';

  const bridges: ResistiveBridge[] = [];
  for (const res of circuit.resistors) {
    const netA = resolveTerminalToNet(res.from, terminalToNet, stripToNet);
    const netB = resolveTerminalToNet(res.to, terminalToNet, stripToNet);
    if (netA && netB && netA !== netB) {
      bridges.push({ id: res.id, netA, netB, ohms: res.ohms });
    }
  }

  return {
    nets,
    terminalToNet,
    stripToNet,
    bridges,
    powerNetId,
    gndNetId,
  };
}

/**
 * Resolves any terminal (including unconnected breadboard holes via their strip)
 * to a compiled NetId if present.
 */
export function resolveTerminalToNet(
  terminalId: TerminalId,
  terminalToNet: Record<TerminalId, NetId>,
  stripToNet: Record<string, NetId>,
): NetId | undefined {
  const direct = terminalToNet[terminalId];
  if (direct) return direct;
  const parsed = parseBreadboardHoleId(terminalId);
  if (!parsed) return undefined;
  return stripToNet[getBreadboardStripKey(parsed)];
}
