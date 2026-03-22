/**
 * Composite Pattern
 * Treats individual objects and compositions uniformly.
 */

class File {
  /**
   * @param {string} name
   */
  constructor(name) {
    this.name = name;
  }

  show() {
    console.log(this.name);
  }
}

class Folder {
  /**
   * @param {string} name
   */
  constructor(name) {
    this.name = name;
    this.children = [];
  }

  /**
   * @param {File|Folder} item
   */
  add(item) {
    this.children.push(item);
  }

  show() {
    console.log(this.name);
    this.children.forEach(c => c.show());
  }
}