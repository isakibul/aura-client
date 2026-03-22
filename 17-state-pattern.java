/**
 * State Pattern
 * Allows object behavior to change when state changes.
 */

class OnState {
  handle() {
    console.log("ON");
  }
}

class OffState {
  handle() {
    console.log("OFF");
  }
}