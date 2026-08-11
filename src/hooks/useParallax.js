import { useEffect, useRef } from "react";

export function useParallax({ intensity = 20, center = true } = {}) {
  const ref = useRef(null);

  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const hasFinePointer = window.matchMedia("(pointer: fine)").matches;

    if (prefersReducedMotion || !hasFinePointer) return undefined;

    let frameId = null;

    const onPointerMove = (event) => {
      const x = (event.clientX / window.innerWidth - 0.5) * 2 * intensity;
      const y = (event.clientY / window.innerHeight - 0.5) * 2 * intensity;

      if (frameId) return;
      frameId = requestAnimationFrame(() => {
        node.style.transform = center
          ? `translate(calc(-50% + ${x.toFixed(2)}px), ${y.toFixed(2)}px)`
          : `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)`;
        frameId = null;
      });
    };

    window.addEventListener("pointermove", onPointerMove);

    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      if (frameId) cancelAnimationFrame(frameId);
    };
  }, [intensity, center]);

  return ref;
}
