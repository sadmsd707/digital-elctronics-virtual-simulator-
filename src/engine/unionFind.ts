/**
 * Path-compressed Union-Find (Disjoint Set) with deterministic root choice
 * so net IDs remain stable across compilations where possible.
 */
export class UnionFind {
  private parent = new Map<string, string>();
  private rank = new Map<string, number>();

  add(item: string): void {
    if (!this.parent.has(item)) {
      this.parent.set(item, item);
      this.rank.set(item, 0);
    }
  }

  find(item: string): string {
    this.add(item);
    let root = item;
    while (this.parent.get(root) !== root) {
      root = this.parent.get(root)!;
    }
    // Path compression
    let curr = item;
    while (curr !== root) {
      const next = this.parent.get(curr)!;
      this.parent.set(curr, root);
      curr = next;
    }
    return root;
  }

  union(a: string, b: string): string {
    const rootA = this.find(a);
    const rootB = this.find(b);
    if (rootA === rootB) return rootA;

    const rankA = this.rank.get(rootA) ?? 0;
    const rankB = this.rank.get(rootB) ?? 0;

    if (rankA < rankB) {
      this.parent.set(rootA, rootB);
      return rootB;
    }
    if (rankA > rankB) {
      this.parent.set(rootB, rootA);
      return rootA;
    }
    // Tie-break lexicographically for deterministic canonical roots
    if (rootA <= rootB) {
      this.parent.set(rootB, rootA);
      this.rank.set(rootA, rankA + 1);
      return rootA;
    }
    this.parent.set(rootA, rootB);
    this.rank.set(rootB, rankB + 1);
    return rootB;
  }

  groups(): Map<string, string[]> {
    const result = new Map<string, string[]>();
    for (const item of this.parent.keys()) {
      const root = this.find(item);
      let list = result.get(root);
      if (!list) {
        list = [];
        result.set(root, list);
      }
      list.push(item);
    }
    return result;
  }
}
