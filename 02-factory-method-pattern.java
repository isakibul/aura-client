/**
 * @interface Vehicle
 */
/**
 * @function drive
 */

/**
 * Car implementation
 */
class Car {
  /**
   * @returns {void}
   */
  drive() {
    console.log("Driving Car");
  }
}

/**
 * Bike implementation
 */
class Bike {
  drive() {
    console.log("Driving Bike");
  }
}

/**
 * Factory for creating vehicles
 */
class VehicleFactory {
  /**
   * Create a vehicle based on type
   * @param {string} type
   * @returns {Car|Bike|null}
   */
  static getVehicle(type) {
    if (type === "car") return new Car();
    if (type === "bike") return new Bike();
    return null;
  }
}