// A first-in-first-out queue built from a linked list.
// enqueue and dequeue are both O(1). With a plain array, shift() has to move
// every remaining element, which is O(n).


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
}
