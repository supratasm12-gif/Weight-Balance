/**
 * Manages a high-DPI responsive 2D canvas mapped to a fixed virtual coordinate space.
 */
class ResponsiveCanvas {
  constructor(canvas, container, virtualWidth, virtualHeight) {
    this.canvas = canvas;
    this.container = container;
    this.ctx = canvas.getContext("2d");
    this.virtualWidth = virtualWidth;
    this.virtualHeight = virtualHeight;

    this.scale = 1;
    this.offsetX = 0;
    this.offsetY = 0;
    this.dpr = 1;

    this._onResize = this.resize.bind(this);
    window.addEventListener("resize", this._onResize);
    if (typeof ResizeObserver !== "undefined") {
      this._observer = new ResizeObserver(this._onResize);
      this._observer.observe(this.container);
    }

    this.resize();
  }

  resize() {
    const rect = this.container.getBoundingClientRect();
    const cssWidth = Math.max(1, Math.floor(rect.width));
    const cssHeight = Math.max(1, Math.floor(rect.height));
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.width = Math.floor(cssWidth * this.dpr);
    this.canvas.height = Math.floor(cssHeight * this.dpr);
    this.canvas.style.width = `${cssWidth}px`;
    this.canvas.style.height = `${cssHeight}px`;

    // Fit virtual space inside the container while preserving aspect ratio
    const scaleX = cssWidth / this.virtualWidth;
    const scaleY = cssHeight / this.virtualHeight;
    this.scale = Math.min(scaleX, scaleY);
    this.offsetX = (cssWidth - this.virtualWidth * this.scale) / 2;
    this.offsetY = (cssHeight - this.virtualHeight * this.scale) / 2;
  }

  /**
   * Clears the canvas and applies the virtual coordinate transform.
   */
  beginFrame(bgColor) {
    const ctx = this.ctx;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, this.canvas.width / this.dpr, this.canvas.height / this.dpr);

    ctx.translate(this.offsetX, this.offsetY);
    ctx.scale(this.scale, this.scale);
  }

  /**
   * Converts a pointer event position into virtual canvas coordinates.
   */
  toVirtualCoords(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: (clientX - rect.left - this.offsetX) / this.scale,
      y: (clientY - rect.top - this.offsetY) / this.scale,
    };
  }

  destroy() {
    window.removeEventListener("resize", this._onResize);
    if (this._observer) {
      this._observer.disconnect();
    }
  }
}

window.ResponsiveCanvas = ResponsiveCanvas;
