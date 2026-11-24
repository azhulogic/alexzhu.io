import { Container, Graphics } from "pixi.js";

export interface PendulumSnapshot {
  x: number;
  theta: number;
  length: number;
  trackWidth: number;
}

/** Drawn once; each frame changes transforms rather than rebuilding shapes. */
export function createPendulumScene(parent: Container, width = 720, height = 420) {
  const rail = new Graphics().moveTo(55, 0).lineTo(width - 55, 0).stroke({ color: 0xd9d9d9, width: 2 });
  const cart = new Container();
  const body = new Graphics().roundRect(-0.34, 0, 0.68, 0.24, 0.035)
    .fill(0xfafafa).stroke({ color: 0x111111, width: 0.025 });
  const wheels = new Graphics().circle(-0.22, 0.30, 0.065).circle(0.22, 0.30, 0.065).fill(0x111111);
  const arm = new Container();
  const rod = new Graphics();
  const bob = new Graphics().circle(0, 0, 0.15).fill(0x444444);
  const pivot = new Graphics().circle(0, 0, 0.065).fill(0x111111);
  arm.addChild(rod, bob);
  cart.addChild(body, wheels, arm, pivot);
  parent.addChild(rail, cart);
  let drawnLength = -1;

  return {
    cart, arm,
    update(state: PendulumSnapshot) {
      if (![state.x, state.theta, state.length, state.trackWidth].every(Number.isFinite) || state.length <= 0 || state.trackWidth <= 0) {
        throw new Error("Invalid pendulum display state.");
      }
      if (state.length !== drawnLength) {
        drawnLength = state.length;
        rod.clear().moveTo(0, 0).lineTo(0, -state.length).stroke({ color: 0x111111, width: 0.075, cap: "round" });
        bob.y = -state.length;
      }
      const y = height * 0.71;
      const horizontalRoom = Math.max(state.trackWidth / 2 + 0.4, Math.abs(state.x) + Math.abs(state.length * Math.sin(state.theta)) + 0.4);
      const downwardReach = Math.max(0, -state.length * Math.cos(state.theta)) + 0.4;
      const scale = Math.min(105, (y - 30) / state.length, (height - y - 20) / downwardReach, (width / 2 - 35) / horizontalRoom);
      cart.position.set(width / 2 + state.x * scale, y);
      cart.scale.set(scale);
      arm.rotation = state.theta;
      rail.y = y + 0.365 * scale;
    }
  };
}
