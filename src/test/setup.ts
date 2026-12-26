// jsdom does not implement HTMLElement.prototype.innerText; polyfill it to mirror textContent
if (typeof HTMLElement !== 'undefined' && !('innerText' in HTMLElement.prototype)) {
  Object.defineProperty(HTMLElement.prototype, 'innerText', {
    get() {
      return this.textContent ?? ''
    },
    set(val: string) {
      this.textContent = val
    },
    configurable: true,
  })
}
