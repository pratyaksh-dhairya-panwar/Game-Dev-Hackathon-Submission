export class Input {
  constructor() {
    this.keys = new Set();
    addEventListener('keydown', e => this.keys.add(e.code));
    addEventListener('keyup',   e => this.keys.delete(e.code));
  }
  left()  { return this.keys.has('ArrowLeft') || this.keys.has('KeyA'); }
  right() { return this.keys.has('ArrowRight') || this.keys.has('KeyD'); }
  jump()  { return this.keys.has('Space') || this.keys.has('ArrowUp') || this.keys.has('KeyW'); }
}
