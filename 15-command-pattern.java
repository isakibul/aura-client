/**
 * Command Pattern
 * Encapsulates a request as an object.
 */

class Light {
  on() {}
}

class LightOnCommand {
  /**
   * @param {Light} light
   */
  constructor(light) {
    this.light = light;
  }

  execute() {
    this.light.on();
  }
}