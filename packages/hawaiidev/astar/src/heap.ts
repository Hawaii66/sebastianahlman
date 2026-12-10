export type HeapNode<T> = {
  node: T;
  f: number;
  g: number;
};

/** Min-heap by f, then g as tie-break. */
export class MinHeap<T> {
  private readonly items: HeapNode<T>[] = [];

  get size(): number {
    return this.items.length;
  }

  push(entry: HeapNode<T>): void {
    this.items.push(entry);
    this.bubbleUp(this.items.length - 1);
  }

  pop(): HeapNode<T> | undefined {
    const first = this.items[0];
    const last = this.items.pop();
    if (first === undefined || last === undefined) {
      return undefined;
    }
    if (this.items.length > 0) {
      this.items[0] = last;
      this.bubbleDown(0);
    }
    return first;
  }

  peek(): HeapNode<T> | undefined {
    return this.items[0];
  }

  values(): T[] {
    return this.items.map((item) => item.node);
  }

  private bubbleUp(index: number): void {
    let i = index;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      const a = this.items[i];
      const b = this.items[parent];
      if (!a || !b || !Less(a, b)) break;
      this.items[i] = b;
      this.items[parent] = a;
      i = parent;
    }
  }

  private bubbleDown(index: number): void {
    let i = index;
    const length = this.items.length;
    for (;;) {
      const left = i * 2 + 1;
      const right = left + 1;
      let smallest = i;
      const current = this.items[smallest];
      const leftItem = this.items[left];
      if (left < length && leftItem && current && Less(leftItem, current)) {
        smallest = left;
      }
      const smallestItem = this.items[smallest];
      const rightItem = this.items[right];
      if (
        right < length &&
        rightItem &&
        smallestItem &&
        Less(rightItem, smallestItem)
      ) {
        smallest = right;
      }
      if (smallest === i) break;
      const a = this.items[i];
      const b = this.items[smallest];
      if (!a || !b) break;
      this.items[i] = b;
      this.items[smallest] = a;
      i = smallest;
    }
  }
}

function Less<T>(a: HeapNode<T>, b: HeapNode<T>): boolean {
  if (a.f !== b.f) return a.f < b.f;
  return a.g < b.g;
}
