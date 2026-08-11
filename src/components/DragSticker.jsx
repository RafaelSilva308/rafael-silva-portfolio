import { useEffect, useRef } from "react";

const MAX_OFFSET = 56;
const LABEL = "✦ ARRASTE ✦ VAMOS CRIAR ".repeat(2);

export default function DragSticker() {
  const stickerRef = useRef(null);

  useEffect(() => {
    const node = stickerRef.current;
    if (!node) return undefined;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReducedMotion) return undefined;

    let offsetX = 0;
    let offsetY = 0;
    let drag = null;

    const clamp = (value) => Math.min(Math.max(value, -MAX_OFFSET), MAX_OFFSET);

    const applyTransform = () => {
      node.style.transform = `translate(${offsetX}px, ${offsetY}px)`;
    };

    const onPointerDown = (event) => {
      node.setPointerCapture(event.pointerId);
      drag = {
        startClientX: event.clientX,
        startClientY: event.clientY,
        startOffsetX: offsetX,
        startOffsetY: offsetY,
      };
      node.classList.add("is-dragging");
    };

    const onPointerMove = (event) => {
      if (!drag) return;
      offsetX = clamp(drag.startOffsetX + (event.clientX - drag.startClientX));
      offsetY = clamp(drag.startOffsetY + (event.clientY - drag.startClientY));
      applyTransform();
    };

    const endDrag = (event) => {
      if (!drag) return;
      drag = null;
      node.classList.remove("is-dragging");
      if (node.hasPointerCapture(event.pointerId)) {
        node.releasePointerCapture(event.pointerId);
      }
    };

    node.addEventListener("pointerdown", onPointerDown);
    node.addEventListener("pointermove", onPointerMove);
    node.addEventListener("pointerup", endDrag);
    node.addEventListener("pointercancel", endDrag);

    return () => {
      node.removeEventListener("pointerdown", onPointerDown);
      node.removeEventListener("pointermove", onPointerMove);
      node.removeEventListener("pointerup", endDrag);
      node.removeEventListener("pointercancel", endDrag);
    };
  }, []);

  return (
    <div ref={stickerRef} className="drag-sticker" aria-hidden="true">
      <svg viewBox="0 0 120 120" className="drag-sticker-ring">
        <defs>
          <path
            id="drag-sticker-path"
            d="M 60,60 m -44,0 a 44,44 0 1,1 88,0 a 44,44 0 1,1 -88,0"
          />
        </defs>
        <text>
          <textPath href="#drag-sticker-path" startOffset="0%">
            {LABEL}
          </textPath>
        </text>
      </svg>
      <span className="drag-sticker-core">✦</span>
    </div>
  );
}
