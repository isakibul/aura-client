/**
 * Mediator Pattern
 * Centralizes communication between objects.
 */

class ChatRoom {
  /**
   * @param {string} message
   * @param {string} user
   */
  send(message, user) {
    console.log(`${user}: ${message}`);
  }
}