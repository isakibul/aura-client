/**
 * Interpreter Pattern
 * Evaluates grammar or expressions.
 */

class TerminalExpression {
  /**
   * @param {string} context
   * @returns {boolean}
   */
  interpret(context) {
    return context.includes("hello");
  }
}