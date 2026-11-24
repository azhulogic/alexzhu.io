"""Browser simulation adapter; physics/controller are shared with the desktop app."""

import math
import json

from . import dynamics
from .controller import Controller
from .models import Parameters, State
from .simulation import Simulation


def cart_geometry(state: State, params: Parameters, width: float, height: float):
    """Keep the cart in view without changing its physical position."""
    half_view = max(params.track_width / 2, abs(state.x) + params.length + 0.6)
    scale = min((width - 60) / (2 * half_view), (height - 120) / (2 * params.length))
    return width / 2 + state.x * scale, height / 2, params.length * scale, scale


class Pendulum:
    DT = 1 / 240

    def __init__(self) -> None:
        self.sim = Simulation()
        self.running = False
        self.pause_clock()

    def model_ready(self) -> bool:
        return dynamics.MODEL_READY

    def is_running(self) -> bool:
        return self.running

    def configure(self, x: float, angle_degrees: float, kp: float, ki: float, kd: float) -> None:
        if not all(math.isfinite(value) for value in (x, angle_degrees, kp, ki, kd)):
            raise ValueError("Settings must be finite numbers.")
        self.sim = Simulation(
            initial=State(theta=math.radians(angle_degrees), x=x),
            params=self.sim.params,
            controller=Controller(kp=kp, ki=ki, kd=kd),
        )
        self.running = False
        self.pause_clock()

    def reset(self) -> None:
        self.sim.reset()
        self.running = False
        self.pause_clock()

    def toggle(self) -> None:
        if not self.model_ready():
            return
        self.running = not self.running
        self.pause_clock()

    def single_step(self) -> None:
        self.running = False
        self.pause_clock()
        if self.model_ready():
            self.sim.step(self.DT)

    def pause_clock(self) -> None:
        self.last_time: float | None = None
        self.accumulator = 0.0

    def advance(self, now_ms: float) -> None:
        if not math.isfinite(now_ms):
            raise ValueError("Animation time must be finite.")
        if self.last_time is None:
            self.last_time = now_ms
            return
        elapsed = max(0.0, min((now_ms - self.last_time) / 1000, 0.1))
        self.last_time = now_ms
        if not self.running or not self.model_ready():
            return
        self.accumulator += elapsed
        while self.accumulator + 1e-12 >= self.DT:
            self.sim.step(self.DT)
            self.accumulator = max(0.0, self.accumulator - self.DT)
        # Browser animation does not need an unbounded telemetry history.
        if len(self.sim.history) > 2401:
            self.sim.history = self.sim.history[-2401:]

    def telemetry(self) -> str:
        s = self.sim.state
        return (f"t {self.sim.time:.2f} s   x {s.x:.2f} m   v {s.velocity:.2f} m/s   "
                f"angle {math.degrees(s.theta):.1f} deg   force {self.sim.force:.2f} N")

    def snapshot_json(self) -> str:
        """One small state transfer per frame; PixiJS owns the browser drawing."""
        return json.dumps({
            "x": self.sim.state.x,
            "theta": self.sim.state.theta,
            "length": self.sim.params.length,
            "trackWidth": self.sim.params.track_width,
        })
