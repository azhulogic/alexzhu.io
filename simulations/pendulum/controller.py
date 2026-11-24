from dataclasses import dataclass

from .models import Parameters, State


@dataclass
class Controller:
    kp: float = 0.0
    ki: float = 0.0
    kd: float = 0.0
    integral: float = 0.0
    previous_error: float | None = None

    def reset(self) -> None:
        self.integral = 0.0
        self.previous_error = None

    def compute(
        self, t: float, state: State, target: float, dt: float, params: Parameters
    ) -> float:
        """Return commanded horizontal cart force (N), positive right.

        target is in radians, dt in seconds. self.kp/ki/kd come from the UI.
        self.integral and self.previous_error are memory for your implementation.

        Your existing angle PID is retained below. Tune its sign/gains for
        cart actuation. It does not regulate cart position; state.x and
        state.velocity are available if you add an outer position loop.
        The engine applies params.force_limit after this method returns.
        """
        error = target - state.theta
        self.integral += error * dt
        if self.previous_error is not None:
            derivative = (error - self.previous_error) / dt
        else:
            derivative = 0.0
        self.previous_error = error
        return self.kp * error + self.ki * self.integral + self.kd * derivative
