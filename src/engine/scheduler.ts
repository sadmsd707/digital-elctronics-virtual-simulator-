import type { PinLevelMap } from '../ics/schema';

export interface TimedICEvent {
  timeNs: number;
  seq: number;
  icId: string;
  outputs: PinLevelMap;
  nextState: Record<string, unknown>;
}

function outputsEqual(a: PinLevelMap, b: PinLevelMap): boolean {
  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  if (keysA.length !== keysB.length) return false;
  for (const k of keysA) {
    const num = Number(k);
    if (a[num] !== b[num]) return false;
  }
  return true;
}

/**
 * Deterministic min-heap priority queue ordered by (timeNs, seq)
 * with inertial-delay deduplication per IC.
 */
export class DelayEventQueue {
  private items: TimedICEvent[] = [];
  private latestPendingByIc = new Map<string, TimedICEvent>();
  private nextSeq = 0;

  get size(): number {
    return this.items.length;
  }

  clear(): void {
    this.items = [];
    this.latestPendingByIc.clear();
    this.nextSeq = 0;
  }

  peek(): TimedICEvent | undefined {
    this.pruneCancelledTop();
    return this.items[0];
  }

  /**
   * Schedules a new output transition for icId using inertial delay semantics:
   * - If an active pending event for icId already carries identical outputs, keeps it.
   * - Otherwise supersedes any earlier pending event for icId.
   */
  schedule(
    timeNs: number,
    icId: string,
    outputs: PinLevelMap,
    nextState: Record<string, unknown>,
  ): void {
    const existing = this.latestPendingByIc.get(icId);
    if (existing && outputsEqual(existing.outputs, outputs)) {
      existing.nextState = nextState;
      return;
    }

    const event: TimedICEvent = {
      timeNs,
      seq: this.nextSeq++,
      icId,
      outputs,
      nextState,
    };
    this.latestPendingByIc.set(icId, event);
    this.items.push(event);
    this.bubbleUp(this.items.length - 1);
  }

  cancelIc(icId: string): void {
    this.latestPendingByIc.delete(icId);
  }

  popAllAtNextTimestamp(): TimedICEvent[] {
    const first = this.peek();
    if (!first) return [];
    const targetTime = first.timeNs;
    const batch: TimedICEvent[] = [];

    while (true) {
      this.pruneCancelledTop();
      const top = this.items[0];
      if (!top || top.timeNs !== targetTime) break;
      const popped = this.popRaw();
      if (popped && this.latestPendingByIc.get(popped.icId) === popped) {
        this.latestPendingByIc.delete(popped.icId);
        batch.push(popped);
      }
    }

    return batch;
  }

  private pruneCancelledTop(): void {
    while (this.items.length > 0) {
      const top = this.items[0]!;
      if (this.latestPendingByIc.get(top.icId) === top) break;
      this.popRaw();
    }
  }

  private popRaw(): TimedICEvent | undefined {
    if (this.items.length === 0) return undefined;
    const top = this.items[0];
    const last = this.items.pop();
    if (this.items.length > 0 && last) {
      this.items[0] = last;
      this.sinkDown(0);
    }
    return top;
  }

  private compare(a: TimedICEvent, b: TimedICEvent): number {
    if (a.timeNs !== b.timeNs) return a.timeNs - b.timeNs;
    return a.seq - b.seq;
  }

  private bubbleUp(index: number): void {
    let idx = index;
    while (idx > 0) {
      const parent = Math.floor((idx - 1) / 2);
      const currItem = this.items[idx]!;
      const parentItem = this.items[parent]!;
      if (this.compare(currItem, parentItem) >= 0) break;
      this.items[idx] = parentItem;
      this.items[parent] = currItem;
      idx = parent;
    }
  }

  private sinkDown(index: number): void {
    let idx = index;
    const len = this.items.length;
    while (true) {
      const left = idx * 2 + 1;
      const right = idx * 2 + 2;
      let smallest = idx;
      if (left < len && this.compare(this.items[left]!, this.items[smallest]!) < 0) {
        smallest = left;
      }
      if (right < len && this.compare(this.items[right]!, this.items[smallest]!) < 0) {
        smallest = right;
      }
      if (smallest === idx) break;
      const tmp = this.items[idx]!;
      this.items[idx] = this.items[smallest]!;
      this.items[smallest] = tmp;
      idx = smallest;
    }
  }
}
