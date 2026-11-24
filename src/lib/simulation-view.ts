import { Application, Container } from "pixi.js";

/** A responsive 2D viewport. Simulation stepping stays with the caller. */
export async function createSimulationView(canvas: HTMLCanvasElement, width = 720, height = 420) {
  const app = new Application();
  await app.init({
    canvas, width, height, backgroundAlpha: 0, antialias: true,
    resolution: Math.min(window.devicePixelRatio || 1, 2), autoDensity: true,
    preference: ["webgl", "canvas"], autoStart: false, sharedTicker: false
  });
  const world = new Container();
  app.stage.addChild(world);
  canvas.style.width = "100%";
  canvas.style.height = "auto";
  let destroyed = false;
  let previousWidth = 0;
  let update: ((now: number) => void) | undefined;
  const resize = () => {
    const nextWidth = canvas.parentElement?.clientWidth || width;
    if (destroyed || nextWidth === previousWidth) return;
    previousWidth = nextWidth;
    app.renderer.resize(nextWidth, nextWidth * height / width);
    world.scale.set(nextWidth / width);
    app.render();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(canvas.parentElement!);
  resize();
  app.ticker.add(() => update?.(performance.now()));

  return {
    world,
    setUpdate(callback: (now: number) => void) { update = callback; },
    start() { if (!destroyed) app.start(); },
    stop() { if (!destroyed) app.stop(); },
    render() { if (!destroyed) app.render(); },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      observer.disconnect();
      app.destroy({ removeView: false }, { children: true, context: true });
    }
  };
}

export type SimulationView = Awaited<ReturnType<typeof createSimulationView>>;
