/**
 * Iterator Pattern
 * Provides sequential access to elements.
 */

class Iterator {
  /**
   * @param {Array<any>} items
   */
  constructor(items) {
    this.items = items;
    this.index = 0;
  }

  next() {
    return this.items[this.index++];
  }

  hasNext() {
    return this.index < this.items.length;
  }
}