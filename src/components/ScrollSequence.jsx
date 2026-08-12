import { useEffect, useRef } from "react";

const FRAME_COUNT = 5;
const FRAME_SRCS = Array.from(
  { length: FRAME_COUNT },
  (_, i) => `${import.meta.env.BASE_URL}images/sequence/frame-0${i + 1}.jpg`
);

export default function ScrollSequence() {
  const sectionRef = useRef(null);
  const stickyRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    const section = sectionRef.current;
    const sticky = stickyRef.current;
    const canvas = canvasRef.current;
    if (!section || !sticky || !canvas) return undefined;

    const ctx = canvas.getContext("2d");
    const images = FRAME_SRCS.map((src) => {
      const img = new Image();
      img.src = src;
      return img;
    });

    let cancelled = false;
    let rafId = null;
    let targetProgress = 0;
    let displayedProgress = 0;

    const syncCanvasSize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      const targetWidth = Math.round(width * dpr);
      const targetHeight = Math.round(height * dpr);

      if (canvas.width !== targetWidth || canvas.height !== targetHeight) {
        canvas.width = targetWidth;
        canvas.height = targetHeight;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return { width, height };
    };

    const drawCover = (img, width, height, alpha) => {
      if (!img || !img.complete || img.naturalWidth === 0 || alpha <= 0) return;

      const imageRatio = img.naturalWidth / img.naturalHeight;
      const canvasRatio = width / height;

      let drawWidth;
      let drawHeight;

      if (imageRatio > canvasRatio) {
        drawHeight = height;
        drawWidth = height * imageRatio;
      } else {
        drawWidth = width;
        drawHeight = width / imageRatio;
      }

      ctx.globalAlpha = alpha;
      ctx.drawImage(
        img,
        (width - drawWidth) / 2,
        (height - drawHeight) / 2,
        drawWidth,
        drawHeight
      );
      ctx.globalAlpha = 1;
    };

    // Mistura os dois frames vizinhos para que a troca seja contínua
    // em vez de saltar entre as 5 imagens.
    const render = (progress) => {
      const { width, height } = syncCanvasSize();
      if (!width || !height) return;

      const scaled = progress * (FRAME_COUNT - 1);
      const index = Math.min(Math.floor(scaled), FRAME_COUNT - 2);
      const blend = scaled - index;

      ctx.clearRect(0, 0, width, height);
      drawCover(images[index], width, height, 1);
      drawCover(images[index + 1], width, height, blend);
    };

    const readProgress = () => {
      const scrollable = section.offsetHeight - sticky.offsetHeight;
      if (scrollable <= 0) return 0;
      const travelled = -section.getBoundingClientRect().top;
      return Math.min(Math.max(travelled / scrollable, 0), 1);
    };

    // O scroll chega em saltos grandes e desiguais (notch de mouse, flick de
    // trackpad) — desenhar direto no valor lido faz o frame "pular" em vez de
    // deslizar. Em vez disso, o loop persegue o alvo suavemente a cada rAF,
    // e o resultado desliza mesmo quando o input de scroll é abrupto.
    const EASE = 0.18;

    const tick = () => {
      const diff = targetProgress - displayedProgress;
      if (Math.abs(diff) < 0.0008) {
        displayedProgress = targetProgress;
        render(displayedProgress);
        rafId = null;
        return;
      }
      displayedProgress += diff * EASE;
      render(displayedProgress);
      rafId = requestAnimationFrame(tick);
    };

    const requestTick = () => {
      if (rafId === null) rafId = requestAnimationFrame(tick);
    };

    const onScroll = () => {
      targetProgress = readProgress();
      requestTick();
    };

    const onResize = () => {
      targetProgress = readProgress();
      displayedProgress = targetProgress;
      render(displayedProgress);
    };

    // O canvas pode mudar de tamanho sem disparar "resize" da window
    // (layout assentando, fontes carregando, barra do navegador no mobile).
    // Sem isso o buffer fica dessincronizado do CSS e o desenho estica.
    const observer = new ResizeObserver(onResize);
    observer.observe(canvas);

    Promise.all(
      images.map(
        (img) =>
          new Promise((resolve) => {
            if (img.complete) {
              resolve();
              return;
            }
            img.addEventListener("load", () => resolve(), { once: true });
            img.addEventListener("error", () => resolve(), { once: true });
          })
      )
    ).then(() => {
      if (cancelled) return;
      targetProgress = readProgress();
      displayedProgress = targetProgress;
      render(displayedProgress);
      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("resize", onResize);
    });

    return () => {
      cancelled = true;
      if (rafId !== null) cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return (
    <section ref={sectionRef} className="scroll-sequence">
      <div ref={stickyRef} className="scroll-sequence-sticky">
        <div className="scroll-sequence-overlay">
          <p className="eyebrow">Case: Scroll Interaction</p>
          <h2>
            Uma sequência de imagens
            <span className="text-gradient"> controlada pelo scroll.</span>
          </h2>
        </div>
        <canvas ref={canvasRef} className="scroll-sequence-canvas" />
      </div>
    </section>
  );
}
