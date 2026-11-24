"""Your coupled cart-pendulum equations go here.

x and force are positive right. theta is clockwise-positive from upright.
The actuator applies horizontal force to the cart, not torque at the pivot.
"""

from .models import Parameters, Rates, State


MODEL_READY = False  # Set True after implementing the coupled accelerations.


def derivatives(t: float, state: State, force: float, params: Parameters) -> Rates:
    """Return the four state derivatives in SI units.

    Inputs: state.x, velocity, theta, omega; applied cart force (N);
    params.cart_mass, mass (bob), length, gravity, cart_friction, damping
    (pivot). Choose your physical assumptions and damping laws.

    TODO: Solve for the coupled cart and angular accelerations.
    The zero accelerations below are placeholders, not a physical model.
    """
    return Rates(
        x_dot=state.velocity,
        velocity_dot=0.0,  # YOUR CART ACCELERATION
        theta_dot=state.omega,
        omega_dot=0.0,  # YOUR ANGULAR ACCELERATION
    )
