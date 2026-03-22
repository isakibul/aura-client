/**
 * Facade Pattern
 * Provides a simplified interface to a complex subsystem.
 */

class CPU {
  start() {}
}

class Memory {
  load() {}
}

class Computer {
  constructor() {
    this.cpu = new CPU();
    this.memory = new Memory();
  }

  /**
   * Simplified method to start system
   */
  start() {
    this.cpu.start();
    this.memory.load();
  }
}