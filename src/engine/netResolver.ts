import type { LogicLevel } from '../ics/schema';
import type { ResistiveBridge } from './netlistCompiler';
import type { Diagnostic, DriverStrength, NetId } from './types';

export type DriverKind =
  | 'power'
  | 'gnd'
  | 'input-source'
  | 'push-pull'
  | 'open-collector'
  | 'tristate'
  | 'resistor';

export interface NetDriver {
  sourceId: string;
  kind: DriverKind;
  strength: DriverStrength;
  voltage?: number;
  icId?: string;
  pinNumber?: number;
}

export interface NetResolutionOutput {
  netLevels: Record<NetId, LogicLevel>;
  netVoltages: Record<NetId, number | undefined>;
  diagnostics: Diagnostic[];
}

function isPushPullActive(driver: NetDriver): boolean {
  if (driver.kind === 'open-collector' || driver.kind === 'resistor') {
    return false;
  }
  if (driver.kind === 'tristate') {
    return driver.strength !== 'hiZ';
  }
  return true;
}

function getEffectiveVoltage(drivers: readonly NetDriver[]): number | undefined {
  // Average or take explicit analog source voltage; if strong digital drivers exist,
  // convert digital 0/1 to 0.2V / 3.5V TTL nominal levels.
  const analogValues: number[] = [];
  for (const d of drivers) {
    if (d.voltage !== undefined) {
      analogValues.push(d.voltage);
    }
  }
  if (analogValues.length > 0) {
    const sum = analogValues.reduce((acc, v) => acc + v, 0);
    return sum / analogValues.length;
  }
  return undefined;
}

function resolveSingleNet(
  netId: NetId,
  drivers: readonly NetDriver[],
): { level: LogicLevel; voltage: number | undefined; shortDiag?: Diagnostic } {
  let hasStrong0 = false;
  let hasStrong1 = false;
  let hasStrongX = false;
  let hasWeak0 = false;
  let hasWeak1 = false;
  let pushPullCount = 0;

  for (const d of drivers) {
    if (isPushPullActive(d)) {
      pushPullCount++;
    }
    switch (d.strength) {
      case 'strong0':
        hasStrong0 = true;
        break;
      case 'strong1':
        hasStrong1 = true;
        break;
      case 'strongX':
        hasStrongX = true;
        break;
      case 'weak0':
        hasWeak0 = true;
        break;
      case 'weak1':
        hasWeak1 = true;
        break;
      case 'hiZ':
        break;
    }
  }

  let level: LogicLevel;
  if (hasStrongX || (hasStrong0 && hasStrong1)) {
    level = 'X';
  } else if (hasStrong0) {
    level = '0';
  } else if (hasStrong1) {
    level = '1';
  } else if (hasWeak0 && hasWeak1) {
    level = 'X';
  } else if (hasWeak0) {
    level = '0';
  } else if (hasWeak1) {
    level = '1';
  } else {
    level = 'Z';
  }

  let shortDiag: Diagnostic | undefined;
  const conflict = hasStrong0 && hasStrong1;
  if (pushPullCount >= 2 || conflict) {
    shortDiag = {
      code: 'SHORTED_OUTPUTS',
      severity: 'error',
      netId,
      message: conflict
        ? `Short circuit / bus contention on ${netId}: conflicting strong 0 and strong 1 drivers.`
        : `Multiple push-pull drivers connected together on ${netId}.`,
    };
  }

  let voltage = getEffectiveVoltage(drivers);
  if (voltage === undefined) {
    if (level === '0') voltage = 0.2;
    else if (level === '1') voltage = 3.5;
  }

  return { level, voltage, shortDiag };
}

/**
 * Resolves all nets given active component drivers and resistive pull bridges.
 */
export function resolveAllNets(
  netIds: readonly NetId[],
  driversByNet: Map<NetId, NetDriver[]>,
  bridges: readonly ResistiveBridge[],
): NetResolutionOutput {
  // Clone driver lists so resistive bridge injections don't mutate caller state
  const working = new Map<NetId, NetDriver[]>();
  for (const netId of netIds) {
    working.set(netId, [...(driversByNet.get(netId) ?? [])]);
  }

  // First pass: check strong levels on each net so resistors can pull bridged nets
  const preLevel = new Map<NetId, LogicLevel>();
  for (const netId of netIds) {
    const res = resolveSingleNet(netId, working.get(netId) ?? []);
    preLevel.set(netId, res.level);
  }

  // Inject weak pull-up / pull-down drivers across resistive bridges
  for (const bridge of bridges) {
    const levelA = preLevel.get(bridge.netA);
    const levelB = preLevel.get(bridge.netB);
    if (levelA === '1' && levelB !== '1') {
      working.get(bridge.netB)?.push({
        sourceId: `res:${bridge.id}`,
        kind: 'resistor',
        strength: 'weak1',
      });
    } else if (levelA === '0' && levelB !== '0') {
      working.get(bridge.netB)?.push({
        sourceId: `res:${bridge.id}`,
        kind: 'resistor',
        strength: 'weak0',
      });
    }
    if (levelB === '1' && levelA !== '1') {
      working.get(bridge.netA)?.push({
        sourceId: `res:${bridge.id}`,
        kind: 'resistor',
        strength: 'weak1',
      });
    } else if (levelB === '0' && levelA !== '0') {
      working.get(bridge.netA)?.push({
        sourceId: `res:${bridge.id}`,
        kind: 'resistor',
        strength: 'weak0',
      });
    }
  }

  const netLevels: Record<NetId, LogicLevel> = {};
  const netVoltages: Record<NetId, number | undefined> = {};
  const diagnostics: Diagnostic[] = [];

  for (const netId of netIds) {
    const { level, voltage, shortDiag } = resolveSingleNet(netId, working.get(netId) ?? []);
    netLevels[netId] = level;
    netVoltages[netId] = voltage;
    if (shortDiag) {
      diagnostics.push(shortDiag);
    }
  }

  return { netLevels, netVoltages, diagnostics };
}
