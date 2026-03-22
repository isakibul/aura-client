/**
 * Flyweight Pattern
 * Shares common data to reduce memory usage.
 */

class Character {
  /**
   * @param {string} char
   */
  constructor(char) {
    this.char = char;
  }
}

class CharacterFactory {
  constructor() {
    this.pool = {};
  }

  /**
   * Returns shared instance of character
   * @param {string} char
   * @returns {Character}
   */
  get(char) {
    if (!this.pool[char]) {
      this.pool[char] = new Character(char);
    }
    return this.pool[char];
  }
}