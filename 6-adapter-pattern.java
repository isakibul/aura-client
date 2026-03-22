/**
 * Adapter Pattern
 * Converts one interface into another expected by the client.
 */

class OldSystem {
  oldRequest() {
    return "Old response";
  }
}

class Adapter {
  /**
   * @param {OldSystem} oldSystem
   */
  constructor(oldSystem) {
    this.oldSystem = oldSystem;
  }

  /**
   * Unified request method
   * @returns {string}
   */
  request() {
    return this.oldSystem.oldRequest();
  }
}