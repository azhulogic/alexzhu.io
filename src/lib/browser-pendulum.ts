// Python advances the model; PixiJS renders a snapshot of its state.
import { createSimulationView, type SimulationView } from "./simulation-view";
import { createPendulumScene, type PendulumSnapshot } from "./pendulum-scene";
const runtimeUrl = "https://cdn.jsdelivr.net/pyodide/v314.0.7/full/pyodide.mjs";

interface PythonProxy { destroy(): void }
interface PythonPendulum extends PythonProxy {
  advance(now: number): void;
  snapshot_json(): string;
  reset(): void;
  pause_clock(): void;
  toggle(): void;
  single_step(): void;
  model_ready(): boolean;
  is_running(): boolean;
  telemetry(): string;
  configure(x: number, angle: number, kp: number, ki: number, kd: number): void;
}
interface PythonRuntime {
  runPython(source: string): unknown;
  FS: {
    mkdirTree(path: string): void;
    writeFile(path: string, source: string, options: { encoding: string }): void;
  };
}

let runtimePromise: Promise<PythonRuntime> | undefined;

function loadRuntime(sources: Record<string, string>): Promise<PythonRuntime> {
  runtimePromise ??= import(/* @vite-ignore */ runtimeUrl)
    .then(async ({ loadPyodide }) => {
      const runtime: PythonRuntime = await loadPyodide();
      const root = "/home/pyodide/simulations";
      runtime.FS.mkdirTree(`${root}/pendulum`);
      runtime.FS.writeFile(`${root}/__init__.py`, "", { encoding: "utf8" });
      runtime.FS.writeFile(`${root}/pendulum/__init__.py`, "", { encoding: "utf8" });
      for (const [path, source] of Object.entries(sources)) {
        runtime.FS.writeFile(`${root}/pendulum/${path.split("/").pop()}`, source, { encoding: "utf8" });
      }
      runtime.runPython("import sys; sys.path.insert(0, '/home/pyodide')");
      return runtime;
    })
    .catch((error) => { runtimePromise = undefined; throw error; });
  return runtimePromise!;
}

export function mountPendulums(sources: Record<string, string>): void {
  document.querySelectorAll<HTMLElement>(".pendulum-demo").forEach(async (demo) => {
    const canvas = demo.querySelector("canvas");
    const reset = demo.querySelector<HTMLButtonElement>('[data-action="reset"]');
    const run = demo.querySelector<HTMLButtonElement>('[data-action="run"]');
    const step = demo.querySelector<HTMLButtonElement>('[data-action="step"]');
    const telemetry = demo.querySelector<HTMLOutputElement>("[data-telemetry]");
    const status = demo.querySelector<HTMLElement>("[data-pendulum-status]");
    if (!canvas || !reset || !run || !step || !telemetry || !status) return;

    let pendulum: PythonPendulum | undefined;
    let view: SimulationView | undefined;
    let disposed = false;
    const listeners = new AbortController();
    function dispose(): void {
      disposed = true;
      view?.stop();
      listeners.abort();
      view?.destroy();
      view = undefined;
      pendulum?.destroy();
      pendulum = undefined;
    }
    function fail(error: unknown): void {
      console.error("Pendulum simulation failed", error);
      dispose();
      reset!.disabled = true;
      run!.disabled = true;
      step!.disabled = true;
      status!.textContent = "Unable to run the simulation. Reload to try again.";
      status!.hidden = false;
    }
    window.addEventListener("pagehide", (event) => {
      view?.stop();
      if (event.persisted) pendulum?.pause_clock();
      else dispose();
    }, { signal: listeners.signal });
    window.addEventListener("pageshow", (event) => {
      if (event.persisted && !disposed) view?.start();
    }, { signal: listeners.signal });

    try {
      view = await createSimulationView(canvas);
      if (disposed || !demo.isConnected) { dispose(); return; }
      const scene = createPendulumScene(view.world);
      scene.update({ x: 0, theta: 0.16, length: 1.8, trackWidth: 6 });
      view.render();
      const runtime = await loadRuntime(sources);
      if (disposed || !demo.isConnected) { dispose(); return; }
      pendulum = runtime.runPython("__import__('simulations.pendulum.browser', fromlist=['Pendulum']).Pendulum()") as PythonPendulum;
      view.setUpdate((now) => {
        if (!demo.isConnected) { dispose(); return; }
        if (disposed || !pendulum) return;
        try {
          pendulum.advance(now);
          scene.update(JSON.parse(pendulum.snapshot_json()) as PendulumSnapshot);
          if (demo.querySelector("details")?.open) telemetry.value = pendulum.telemetry();
          run.textContent = pendulum.is_running() ? "Pause" : "Run";
        } catch (error) { fail(error); }
      });
      const ready = pendulum.model_ready();
      status.hidden = ready;
      status.textContent = ready ? "" : "Cart–pendulum dynamics are not implemented yet.";
      run.disabled = !ready;
      step.disabled = !ready;
      reset.disabled = false;
      reset.addEventListener("click", () => {
        try {
          const values = ["x", "angle", "kp", "ki", "kd"].map((key) => {
            const input = demo.querySelector<HTMLInputElement>(`[data-setting="${key}"]`)!;
            if (!input.checkValidity() || input.value === "") throw new Error("Enter valid numeric settings.");
            return input.valueAsNumber;
          });
          pendulum?.configure(values[0], values[1], values[2], values[3], values[4]);
          status.hidden = ready;
          status.textContent = ready ? "" : "Cart–pendulum dynamics are not implemented yet.";
        } catch (error) {
          status.textContent = error instanceof Error ? error.message : "Invalid settings.";
          status.hidden = false;
        }
      }, { signal: listeners.signal });
      run.addEventListener("click", () => {
        try { pendulum?.toggle(); } catch (error) { fail(error); }
      }, { signal: listeners.signal });
      step.addEventListener("click", () => {
        try { pendulum?.single_step(); } catch (error) { fail(error); }
      }, { signal: listeners.signal });
      view.start();
    } catch (error) { fail(error); }
  });
}
