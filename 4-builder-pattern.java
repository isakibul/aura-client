/**
 * Student class (complex object)
 */
class Student {
  /**
   * @param {Builder} builder
   */
  constructor(builder) {
    /**
     * @type {string}
     */
    this.name = builder.name;

    /**
     * @type {number}
     */
    this.age = builder.age;
  }
}

/**
 * Builder for Student
 */
class StudentBuilder {
  constructor() {
    this.name = "";
    this.age = 0;
  }

  /**
   * Set name
   * @param {string} name
   * @returns {StudentBuilder}
   */
  setName(name) {
    this.name = name;
    return this;
  }

  /**
   * Set age
   * @param {number} age
   * @returns {StudentBuilder}
   */
  setAge(age) {
    this.age = age;
    return this;
  }

  /**
   * Build final object
   * @returns {Student}
   */
  build() {
    return new Student(this);
  }
}