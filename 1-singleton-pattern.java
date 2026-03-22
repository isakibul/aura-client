/**
 * Singleton class - ensures only one instance exists
 */
class Singleton {
  /**
   * @private
   * @type {Singleton}
   */
  static instance;

  constructor() {
    if (Singleton.instance) {
      return Singleton.instance;
    }

    /**
     * Example state
     * @type {number}
     */
    this.value = Math.random();

    Singleton.instance = this;
  }

  /**
   * Get the single instance
   * @returns {Singleton}
   */
  static getInstance() {
    if (!Singleton.instance) {
      Singleton.instance = new Singleton();
    }
    return Singleton.instance;
  }
}