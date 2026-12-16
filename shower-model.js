/* AI-assisted calculation model. Independent of rendering and frame rate. */
(function (root) {
  'use strict';
  class ShowerModel {
    constructor() {
      this.capacity = 80;
      this.maximum = 130;
      this.flow = 13;
      this.speed = 10;
      this.reset();
    }
    reset(flow = this.flow, targetSeconds = null) {
      this.flow = flow;
      this.targetSeconds = targetSeconds;
      this.litres = 0;
      this.seconds = 0;
      this.state = 'ready';
    }
    get retained() { return Math.min(this.litres, this.capacity); }
    get overflow() { return Math.max(0, this.litres - this.capacity); }
    get finished() {
      return this.litres >= this.maximum - 1e-8 ||
        (this.targetSeconds !== null && this.seconds >= this.targetSeconds - 1e-8);
    }
    start() {
      if (this.finished) this.reset(this.flow, this.targetSeconds);
      this.state = 'running';
    }
    pause() { if (this.state === 'running') this.state = 'paused'; }
    setFlow(flow) {
      if (!Number.isFinite(flow) || flow <= 0 || flow > 20) return;
      this.pause();
      this.flow = flow;
      // Changing the next flow never rewrites water already used or elapsed time.
      this.targetSeconds = null;
    }
    seek(litres) {
      if (!Number.isFinite(litres)) return;
      this.targetSeconds = null;
      this.litres = Math.max(0, Math.min(this.maximum, litres));
      this.seconds = this.litres / this.flow * 60;
      this.state = this.finished ? 'complete' : this.litres ? 'paused' : 'ready';
    }
    advance(realSeconds) {
      if (this.state !== 'running' || !Number.isFinite(realSeconds) || realSeconds <= 0) return;
      const remainingVolumeTime = (this.maximum - this.litres) / this.flow * 60;
      const remainingPlanTime = this.targetSeconds === null ? Infinity : this.targetSeconds - this.seconds;
      const seconds = Math.max(0, Math.min(realSeconds * this.speed, remainingVolumeTime, remainingPlanTime));
      this.seconds += seconds;
      this.litres = Math.min(this.maximum, this.litres + this.flow * seconds / 60);
      if (this.finished) this.state = 'complete';
    }
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = ShowerModel;
  else root.ShowerModel = ShowerModel;
})(typeof window !== 'undefined' ? window : globalThis);
