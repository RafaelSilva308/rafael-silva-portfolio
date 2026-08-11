import { useEffect, useState } from "react";

export function useTypewriter(
  words,
  {
    typingSpeed = 70,
    deletingSpeed = 40,
    pauseAfterType = 1600,
    pauseAfterDelete = 300,
  } = {}
) {
  const prefersReducedMotion =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const [text, setText] = useState(prefersReducedMotion ? words[0] ?? "" : "");

  useEffect(() => {
    if (prefersReducedMotion || words.length === 0) return undefined;

    let wordIndex = 0;
    let charIndex = 0;
    let deleting = false;
    let timeoutId;

    const tick = () => {
      const currentWord = words[wordIndex];

      if (!deleting) {
        charIndex += 1;
        setText(currentWord.slice(0, charIndex));

        if (charIndex === currentWord.length) {
          deleting = true;
          timeoutId = setTimeout(tick, pauseAfterType);
          return;
        }
        timeoutId = setTimeout(tick, typingSpeed);
        return;
      }

      charIndex -= 1;
      setText(currentWord.slice(0, charIndex));

      if (charIndex === 0) {
        deleting = false;
        wordIndex = (wordIndex + 1) % words.length;
        timeoutId = setTimeout(tick, pauseAfterDelete);
        return;
      }
      timeoutId = setTimeout(tick, deletingSpeed);
    };

    timeoutId = setTimeout(tick, typingSpeed);

    return () => clearTimeout(timeoutId);
  }, [words, prefersReducedMotion, typingSpeed, deletingSpeed, pauseAfterType, pauseAfterDelete]);

  return text;
}
