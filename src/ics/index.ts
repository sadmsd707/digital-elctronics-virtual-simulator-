export * from './schema';

import { IC_74LS00 } from './basic/74LS00';
import { IC_74LS02 } from './basic/74LS02';
import { IC_74LS03 } from './basic/74LS03';
import { IC_74LS04 } from './basic/74LS04';
import { IC_74LS05 } from './basic/74LS05';
import { IC_74LS08 } from './basic/74LS08';
import { IC_74LS10 } from './basic/74LS10';
import { IC_74LS11 } from './basic/74LS11';
import { IC_74LS14 } from './basic/74LS14';
import { IC_74LS20 } from './basic/74LS20';
import { IC_74LS21 } from './basic/74LS21';
import { IC_74LS27 } from './basic/74LS27';
import { IC_74LS32 } from './basic/74LS32';

import { IC_74LS30 } from './advanced/74LS30';
import { IC_74LS38 } from './advanced/74LS38';
import { IC_74LS74 } from './advanced/74LS74';
import { IC_74LS76 } from './advanced/74LS76';
import { IC_74LS83 } from './advanced/74LS83';
import { IC_74LS85 } from './advanced/74LS85';
import { IC_74LS86 } from './advanced/74LS86';
import { IC_74LS90 } from './advanced/74LS90';
import { IC_74LS93 } from './advanced/74LS93';
import { IC_74LS95 } from './advanced/74LS95';
import { IC_74LS132 } from './advanced/74LS132';
import { IC_74LS138 } from './advanced/74LS138';
import { IC_74LS139 } from './advanced/74LS139';
import { IC_74LS151 } from './advanced/74LS151';
import { IC_74LS153 } from './advanced/74LS153';
import { IC_74HC191, IC_74LS191 } from './advanced/74LS191';
import { IC_74HC194, IC_74LS194 } from './advanced/74LS194';
import { IC_74LS195 } from './advanced/74LS195';

import type { ICDefinition } from './schema';

export const IC_LIST: readonly ICDefinition[] = [
  // Basic (13 ICs)
  IC_74LS00,
  IC_74LS02,
  IC_74LS03,
  IC_74LS04,
  IC_74LS05,
  IC_74LS08,
  IC_74LS10,
  IC_74LS11,
  IC_74LS14,
  IC_74LS20,
  IC_74LS21,
  IC_74LS27,
  IC_74LS32,

  // Advanced (18 ICs matching exact catalog order)
  IC_74LS30,
  IC_74LS38,
  IC_74LS74,
  IC_74LS76,
  IC_74LS83,
  IC_74LS85,
  IC_74LS86,
  IC_74LS90,
  IC_74LS93,
  IC_74LS95,
  IC_74HC191,
  IC_74HC194,
  IC_74LS132,
  IC_74LS138,
  IC_74LS139,
  IC_74LS151,
  IC_74LS153,
  IC_74LS191,
  IC_74LS194,
  IC_74LS195,
];

export const IC_CATALOG: Readonly<Record<string, ICDefinition>> = Object.fromEntries(
  IC_LIST.flatMap((ic) => {
    const entries: [string, ICDefinition][] = [[ic.id, ic]];
    for (const alias of ic.aliases ?? []) {
      entries.push([alias, ic]);
    }
    return entries;
  }),
);

export function getICDefinition(id: string): ICDefinition | undefined {
  return IC_CATALOG[id];
}

/** Strip TTL/CMOS family letters (e.g. "74LS95" -> "7495") for flexible catalog search. */
function normalizeICNumber(value: string): string {
  return value.toLowerCase().replace(/\s+/g, '').replace(/^74(?:ls|hc|hct|als|f|s)/, '74');
}

/** Returns true if an IC matches a user search string by ID, family-less 74xx number, alias, category, or description. */
export function matchesICQuery(ic: ICDefinition, rawQuery: string): boolean {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return true;
  const compactQ = q.replace(/\s+/g, '');
  const numericId = normalizeICNumber(ic.id);
  const matchesAlias =
    ic.aliases?.some(
      (a) =>
        a.toLowerCase().includes(q) ||
        a.toLowerCase().includes(compactQ) ||
        normalizeICNumber(a).includes(compactQ),
    ) ?? false;

  return (
    ic.id.toLowerCase().includes(q) ||
    ic.id.toLowerCase().includes(compactQ) ||
    numericId.includes(compactQ) ||
    ic.description.toLowerCase().includes(q) ||
    ic.category.toLowerCase().includes(q) ||
    matchesAlias
  );
}
