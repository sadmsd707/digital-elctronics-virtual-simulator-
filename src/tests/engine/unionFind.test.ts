import { describe, expect, it } from 'vitest';
import { UnionFind } from '../../engine/unionFind';

describe('UnionFind', () => {
  it('keeps distinct elements in separate groups initially', () => {
    const uf = new UnionFind();
    uf.add('a');
    uf.add('b');
    expect(uf.find('a')).not.toBe(uf.find('b'));
  });

  it('merges transitive chains and produces deterministic groups', () => {
    const uf = new UnionFind();
    uf.union('a', 'b');
    uf.union('c', 'd');
    uf.union('b', 'c');

    const root = uf.find('d');
    expect(uf.find('a')).toBe(root);
    expect(uf.find('b')).toBe(root);
    expect(uf.find('c')).toBe(root);

    const groups = uf.groups();
    expect(groups.size).toBe(1);
    expect(groups.get(root)?.sort()).toEqual(['a', 'b', 'c', 'd']);
  });
});
