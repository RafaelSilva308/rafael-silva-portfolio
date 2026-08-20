import { useEffect, useRef, useState } from "react";

const MAX_DT = 1 / 30;
const REST_EPSILON = 0.0005;

// Damped harmonic-oscillator spring: eases `target` changes into `value`
// every frame instead of snapping, so bursty input (wheel notches, touch
// jitter) reads as one continuous motion rather than discrete jumps.
export function useSpring(target, { stiffness = 120, damping = 20, disabled = false } = {}) {
  const [value, setValue] = useState(target);
  const stateRef = useRef({ value: target, velocity: 0 });
  const targetRef = useRef(target);
  const rafRef = useRef(null);
  const lastTimeRef = useRef(0);

  targetRef.current = target;

  useEffect(() => {
    if (disabled) {
      stateRef.current = { value: target, velocity: 0 };
      setValue(target);
      return undefined;
    }

    if (rafRef.current !== null) return undefined;

    const step = (now) => {
      const dt = lastTimeRef.current
        ? Math.min((now - lastTimeRef.current) / 1000, MAX_DT)
        : MAX_DT;
      lastTimeRef.current = now;

      const state = stateRef.current;
      const displacement = state.value - targetRef.current;
      const acceleration = -stiffness * displacement - damping * state.velocity;
      state.velocity += acceleration * dt;
      state.value += state.velocity * dt;

      const settled =
        Math.abs(displacement) < REST_EPSILON && Math.abs(state.velocity) < REST_EPSILON;

      if (settled) {
        state.value = targetRef.current;
        state.velocity = 0;
        setValue(state.value);
        rafRef.current = null;
        lastTimeRef.current = 0;
        return;
      }

      setValue(state.value);
      rafRef.current = requestAnimationFrame(step);
    };

    lastTimeRef.current = 0;
    rafRef.current = requestAnimationFrame(step);

    return undefined;
  }, [target, stiffness, damping, disabled]);

  useEffect(
    () => () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    },
    []
  );

  return disabled ? target : value;
}
