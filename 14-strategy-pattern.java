/**
 * Strategy Pattern
 * Allows selecting algorithm at runtime.
 */

class Add {
  execute(a, b) {
    return a + b;
  }
}

class Multiply {
  execute(a, b) {
    return a * b;
  }
}

class Context {
  /**
   * @param {{execute: function}} strategy
   */
  setStrategy(strategy) {
    this.strategy = strategy;
  }

  /**
   * @param {number} a
   * @param {number} b
   */
  execute(a, b) {
    return this.strategy.execute(a, b);
  }
}