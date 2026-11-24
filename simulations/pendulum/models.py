from dataclasses import dataclass


@dataclass(frozen=True)
class State:
    """SI units. x/velocity positive right; theta/omega positive clockwise from upright."""

    theta: float = 0.16
    omega: float = 0.0
    x: float = 0.0
    velocity: float = 0.0


@dataclass(frozen=True)
class Rates:
    """State derivatives: angular rates in rad/s and rad/s²; cart rates in m/s and m/s²."""

    theta_dot: float = 0.0
    omega_dot: float = 0.0
    x_dot: float = 0.0
    velocity_dot: float = 0.0


@dataclass(frozen=True)
class Parameters:
    """SI units. Define how mass/length/damping enter your model in dynamics.py."""

    length: float = 1.8
    mass: float = 0.2
    gravity: float = 9.81
    damping: float = 0.05
    cart_mass: float = 1.0
    cart_friction: float = 0.0
    force_limit: float = 10.0
    track_width: float = 6.0  # Drawing reference only; no end-stop physics is imposed.
