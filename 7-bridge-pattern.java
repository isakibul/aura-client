/**
 * Bridge Pattern
 * Separates abstraction from implementation so both can vary independently.
 */

class RedColor {
  apply() {
    return "Red";
  }
}

class Circle {
  /**
   * @param {{apply: function}} color
   */
  constructor(color) {
    this.color = color;
  }

  /**
   * @returns {string}
   */
  draw() {
    return `Circle with ${this.color.apply()}`;
  }
}