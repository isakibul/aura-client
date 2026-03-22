/**
 * Template Method Pattern
 * Defines skeleton of algorithm and lets subclasses override steps.
 */

class Game {
  play() {
    this.init();
    this.start();
    this.end();
  }

  init() {}
  start() {}
  end() {}
}