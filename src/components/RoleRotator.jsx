import { useTypewriter } from "../hooks/useTypewriter";

export default function RoleRotator({ words }) {
  const text = useTypewriter(words);

  return (
    <span className="role-rotator">
      <span className="role-rotator-word">{text}</span>
      <span className="role-rotator-cursor" aria-hidden="true">
        |
      </span>
    </span>
  );
}
