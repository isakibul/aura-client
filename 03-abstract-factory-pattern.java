/**
 * Button interface (conceptual)
 */

/**
 * Windows Button
 */
class WindowsButton {
  /**
   * @returns {void}
   */
  render() {
    console.log("Windows Button");
  }
}

/**
 * Mac Button
 */
class MacButton {
  render() {
    console.log("Mac Button");
  }
}

/**
 * Abstract Factory interface
 */
class GUIFactory {
  /**
   * @returns {WindowsButton|MacButton}
   */
  createButton() {}
}

/**
 * Windows Factory
 */
class WindowsFactory {
  /**
   * @returns {WindowsButton}
   */
  createButton() {
    return new WindowsButton();
  }
}

/**
 * Mac Factory
 */
class MacFactory {
  createButton() {
    return new MacButton();
  }
}