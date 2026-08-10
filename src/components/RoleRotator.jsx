import { useEffect, useState } from "react";

export default function RoleRotator({ words, interval = 2600 }) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setIndex((i) => (i + 1) % words.length);
    }, interval);
    return () => clearInterval(id);
  }, [words, interval]);

  return (
    <span className="role-rotator">
      <span key={index} className="role-rotator-word">
        {words[index]}
      </span>
      <span className="role-rotator-cursor" aria-hidden="true">
        |
      </span>
    </span>
  );
}
