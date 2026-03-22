/**
 * Employee class supporting cloning
 */
class Employee {
  /**
   * @param {string} name
   */
  constructor(name) {
    this.name = name;
  }

  /**
   * Clone current object
   * @returns {Employee}
   */
  clone() {
    return new Employee(this.name);
  }
}