import math
import json
import unittest
from unittest.mock import patch

from .browser import Pendulum, cart_geometry
from .models import Rates, State


class BrowserPendulumTests(unittest.TestCase):
    def test_unimplemented_model_does_not_claim_to_run(self):
        pendulum = Pendulum()
        self.assertFalse(pendulum.model_ready())
        pendulum.toggle()
        pendulum.single_step()
        pendulum.advance(1000)
        pendulum.advance(2000)
        self.assertFalse(pendulum.running)
        self.assertEqual(pendulum.sim.time, 0)

    def test_uses_shared_simulation_and_fixed_steps(self):
        pendulum = Pendulum()
        pendulum.sim.model = lambda *args: Rates(x_dot=1, theta_dot=2)
        with patch("simulations.pendulum.dynamics.MODEL_READY", True):
            pendulum.toggle()
            pendulum.advance(1000)
            pendulum.advance(1025)
        self.assertAlmostEqual(pendulum.sim.time, 0.025)
        self.assertAlmostEqual(pendulum.sim.state.x, 0.025)
        self.assertAlmostEqual(pendulum.sim.state.theta, 0.16 + 0.05)

    def test_pause_clock_and_long_frame_cap(self):
        pendulum = Pendulum()
        with patch("simulations.pendulum.dynamics.MODEL_READY", True):
            pendulum.toggle()
            pendulum.advance(1000)
            pendulum.advance(5000)
            self.assertAlmostEqual(pendulum.sim.time, 0.1)
            pendulum.pause_clock()
            pendulum.advance(90000)
            self.assertAlmostEqual(pendulum.sim.time, 0.1)
            pendulum.toggle()
            pendulum.advance(91000)
            pendulum.advance(92000)
            self.assertAlmostEqual(pendulum.sim.time, 0.1)

    def test_configuration_reset_and_independent_instances(self):
        first, second = Pendulum(), Pendulum()
        first.configure(1.5, 15, 2, 3, 4)
        self.assertEqual(first.sim.state.x, 1.5)
        self.assertAlmostEqual(first.sim.state.theta, math.radians(15))
        self.assertEqual(first.sim.controller.kp, 2)
        self.assertEqual(second.sim.state.x, 0)
        first.sim.step(0.1)
        first.reset()
        self.assertEqual(first.sim.time, 0)
        self.assertEqual(first.sim.controller.integral, 0)
        self.assertEqual(first.sim.state.x, 1.5)
        for invalid in (math.nan, math.inf):
            with self.assertRaises(ValueError):
                first.configure(invalid, 0, 0, 0, 0)
        self.assertEqual(first.sim.state.x, 1.5)

    def test_cart_and_pivot_follow_physical_position(self):
        pendulum = Pendulum()
        pendulum.configure(1, 0, 0, 0, 0)
        x, y, length, _ = cart_geometry(pendulum.sim.state, pendulum.sim.params, 720, 420)
        self.assertGreater(x, 360)
        snapshot = json.loads(pendulum.snapshot_json())
        self.assertEqual(snapshot["x"], 1)
        self.assertEqual(snapshot["theta"], 0)
        self.assertEqual(snapshot["length"], pendulum.sim.params.length)
        self.assertEqual(snapshot["trackWidth"], pendulum.sim.params.track_width)
        pendulum.sim.state = State(x=100)
        x, y, length, _ = cart_geometry(pendulum.sim.state, pendulum.sim.params, 720, 420)
        self.assertLess(x, 720)


if __name__ == "__main__":
    unittest.main()
