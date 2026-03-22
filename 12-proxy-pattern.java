/**
 * Proxy Pattern
 * Controls access to another object.
 */

class RealImage {
  display() {}
}

class ProxyImage {
  constructor() {
    this.real = new RealImage();
  }

  /**
   * Adds control before access
   */
  display() {
    console.log("Loading...");
    this.real.display();
  }
}