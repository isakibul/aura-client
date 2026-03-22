/**
 * Decorator Pattern
 * Adds behavior dynamically without modifying original class.
 */

class Coffee {
  /**
   * @returns {number}
   */
  cost() {
    return 10;
  }
}

class MilkDecorator {
  /**
   * @param {Coffee} coffee
   */
  constructor(coffee) {
    this.coffee = coffee;
  }

  /**
   * @returns {number}
   */
  cost() {
    return this.coffee.cost() + 5;
  }
}