
// A first-in-first-out queue built from a linked list.

export class Queue {
  #head = null;
  #tail = null;
  #size = 0;

  // Add a person to the end of the queue.
  enqueue(value) {
    const newNode = {
      value,
      next: null
    };

    if (this.#tail === null) {
      this.#head = newNode;
      this.#tail = newNode;
    } else {
      this.#tail.next = newNode;
      this.#tail = newNode;
    }

    this.#size++;
    return this.#size;
  }

  // Remove and return the person at the front.
  dequeue() {
    if (this.#head === null) {
      return undefined;
    }

    const removedValue = this.#head.value;
    this.#head = this.#head.next;

    if (this.#head === null) {
      this.#tail = null;
    }

    this.#size--;
    return removedValue;
  }

  // View the person at the front without removing them.
  peek() {
    return this.#head === null ? undefined : this.#head.value;
  }

  // Return the number of people waiting.
  get size() {
    return this.#size;
  }

  // Return all queued values without removing them.
  toArray() {
    const items = [];
    let current = this.#head;

    while (current !== null) {
      items.push(current.value);
      current = current.next;
    }

    return items;
  }
}
