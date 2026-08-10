import { useReveal } from "../hooks/useReveal";

export default function Reveal({
  as: Tag = "div",
  delay = 0,
  className = "",
  style,
  children,
  ...props
}) {
  const reveal = useReveal({ delay });

  return (
    <Tag
      ref={reveal.ref}
      className={`${className} ${reveal.className}`.trim()}
      style={{ ...style, ...reveal.style }}
      {...props}
    >
      {children}
    </Tag>
  );
}
