/**
 * Chain of Responsibility Pattern
 * Passes request along a chain of handlers.
 */

class Handler {
  /**
   * @param {Handler} handler
   */
  setNext(handler) {
    this.next = handler;
    return handler;
  }

  handle(request) {
    if (this.next) return this.next.handle(request);
  }
}