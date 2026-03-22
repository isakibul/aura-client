/**
 * Observer Pattern
 * Defines one-to-many dependency between objects.
 */

class Subject {
  constructor() {
    this.observers = [];
  }

  /**
   * @param {Function} fn
   */
  subscribe(fn) {
    this.observers.push(fn);
  }

  /**
   * @param {any} data
   */
  notify(data) {
    this.observers.forEach(fn => fn(data));
  }
}