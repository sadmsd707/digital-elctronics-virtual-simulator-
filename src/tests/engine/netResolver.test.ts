import { describe, expect, it } from 'vitest';
import { resolveAllNets, type NetDriver } from '../../engine/netResolver';

describe('netResolver', () => {
  it('resolves empty nets to Z', () => {
    const drivers = new Map<string, NetDriver[]>();
    const result = resolveAllNets(['net_0'], drivers, []);
    expect(result.netLevels.net_0).toBe('Z');
    expect(result.diagnostics).toHaveLength(0);
  });

  it('resolves strong 0 overriding weak 1 pull-up (wired-AND)', () => {
    const drivers = new Map<string, NetDriver[]>([
      ['vcc', [{ sourceId: 'rail:vcc', kind: 'power', strength: 'strong1' }]],
      [
        'oc_net',
        [
          { sourceId: 'ic:u1:3', kind: 'open-collector', strength: 'strong0' },
          { sourceId: 'ic:u1:6', kind: 'open-collector', strength: 'hiZ' },
        ],
      ],
    ]);

    const res = resolveAllNets(
      ['vcc', 'oc_net'],
      drivers,
      [{ id: 'r1', netA: 'vcc', netB: 'oc_net', ohms: 4700 }],
    );

    expect(res.netLevels.oc_net).toBe('0');
    expect(res.diagnostics).toHaveLength(0);
  });

  it('pulls open-collector net high when all OC outputs are Hi-Z with pull-up', () => {
    const drivers = new Map<string, NetDriver[]>([
      ['vcc', [{ sourceId: 'rail:vcc', kind: 'power', strength: 'strong1' }]],
      [
        'oc_net',
        [
          { sourceId: 'ic:u1:3', kind: 'open-collector', strength: 'hiZ' },
          { sourceId: 'ic:u1:6', kind: 'open-collector', strength: 'hiZ' },
        ],
      ],
    ]);

    const res = resolveAllNets(
      ['vcc', 'oc_net'],
      drivers,
      [{ id: 'r1', netA: 'vcc', netB: 'oc_net', ohms: 4700 }],
    );

    expect(res.netLevels.oc_net).toBe('1');
    expect(res.diagnostics).toHaveLength(0);
  });

  it('detects contention and flags SHORTED_OUTPUTS when strong 0 and strong 1 collide', () => {
    const drivers = new Map<string, NetDriver[]>([
      [
        'net_0',
        [
          { sourceId: 'ic:u1:3', kind: 'push-pull', strength: 'strong1' },
          { sourceId: 'ic:u2:3', kind: 'push-pull', strength: 'strong0' },
        ],
      ],
    ]);

    const res = resolveAllNets(['net_0'], drivers, []);
    expect(res.netLevels.net_0).toBe('X');
    expect(res.diagnostics).toHaveLength(1);
    expect(res.diagnostics[0]?.code).toBe('SHORTED_OUTPUTS');
  });

  it('warns on multiple push-pull outputs on same net even if both drive 1', () => {
    const drivers = new Map<string, NetDriver[]>([
      [
        'net_0',
        [
          { sourceId: 'ic:u1:3', kind: 'push-pull', strength: 'strong1' },
          { sourceId: 'ic:u2:3', kind: 'push-pull', strength: 'strong1' },
        ],
      ],
    ]);

    const res = resolveAllNets(['net_0'], drivers, []);
    expect(res.netLevels.net_0).toBe('1');
    expect(res.diagnostics.some((d) => d.code === 'SHORTED_OUTPUTS')).toBe(true);
  });
});
