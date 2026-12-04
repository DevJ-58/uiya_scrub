export class LegacyCanvasFallback {
  constructor(canvas) {
    this.canvas = canvas;
  }
  activate() {
    this.canvas.hidden = false;
  }
  dispose() {}
}
