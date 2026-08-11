import { useEffect, useState } from "react";

const PANEL_COUNT = 5;
const STORAGE_KEY = "intro-curtain-played";
const OPEN_DELAY = 120;
const CLEANUP_AFTER = 900;

function shouldSkip() {
  if (typeof window === "undefined") return true;

  const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  let alreadyPlayed = false;
  try {
    alreadyPlayed = sessionStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    alreadyPlayed = false;
  }

  return prefersReducedMotion || alreadyPlayed;
}

export default function IntroCurtain() {
  const [skip] = useState(shouldSkip);
  const [isOpening, setIsOpening] = useState(false);
  const [isDone, setIsDone] = useState(skip);

  useEffect(() => {
    if (skip) return undefined;

    const openTimer = setTimeout(() => setIsOpening(true), OPEN_DELAY);
    const doneTimer = setTimeout(() => {
      setIsDone(true);
      try {
        sessionStorage.setItem(STORAGE_KEY, "1");
      } catch {
        // ignore storage errors (private mode, etc.)
      }
    }, CLEANUP_AFTER);

    return () => {
      clearTimeout(openTimer);
      clearTimeout(doneTimer);
    };
  }, [skip]);

  if (isDone) return null;

  return (
    <div className={`intro-curtain ${isOpening ? "is-opening" : ""}`} aria-hidden="true">
      {Array.from({ length: PANEL_COUNT }).map((_, index) => (
        <span key={index} style={{ transitionDelay: `${index * 45}ms` }} />
      ))}
    </div>
  );
}
