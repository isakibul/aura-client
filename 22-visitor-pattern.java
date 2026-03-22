/**
 * Visitor Pattern
 * Adds new operations without modifying objects.
 */

class Visitor {
  /**
   * @param {Element} element
   */
  visit(element) {
    return element.accept(this);
  }
}

class Element {
  /**
   * @param {Visitor} visitor
   */
  accept(visitor) {
    return visitor.visit(this);
  }
}