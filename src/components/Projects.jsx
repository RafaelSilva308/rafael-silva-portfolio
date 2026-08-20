import { useEffect, useMemo, useRef, useState } from "react";
import { CATEGORIES, projects } from "../data/projects";
import { meshPair } from "../utils/meshColor";
import { useSpring } from "../hooks/useSpring";

const ENTRY_LINE_DELAY = 500;
const ENTRY_CIRCLE_DELAY = 500 + 1700;

const MAX_VIRTUAL_SCROLL = 3000;
const MORPH_END = 600;
const ROTATE_LIMIT_FACTOR = 0.8;
const TOUCH_SENSITIVITY = 1.5;

const CARD_SIZE = { desktop: { w: 106, h: 144 }, mobile: { w: 84, h: 114 } };
const SCALE_MAX = { desktop: 1.8, mobile: 1.4 };
const SPREAD_DEG = { desktop: 130, mobile: 100 };

function initials(name) {
  const words = name.trim().split(/\s+/);
  if (words.length === 1) return words[0].slice(0, 1).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

function seededRandom(seed) {
  let t = seed + 0x6d2b79f5;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function computeCardTransform({ i, count, phase, morphT, revolveT, stage, isMobile }) {
  const { width: W, height: H } = stage;
  if (!W || !H) return { x: 0, y: 0, rotation: 0, scale: 0.001, opacity: 0 };

  const scaleMax = isMobile ? SCALE_MAX.mobile : SCALE_MAX.desktop;
  const spreadRad = ((isMobile ? SPREAD_DEG.mobile : SPREAD_DEG.desktop) * Math.PI) / 180;
  const angleStep = count > 1 ? spreadRad / (count - 1) : 0;

  if (phase === "scatter") {
    const fracX = seededRandom(i * 3 + 1);
    const fracY = seededRandom(i * 3 + 2);
    const fracRot = seededRandom(i * 3 + 3);
    return {
      x: W * (0.12 + 0.76 * fracX),
      y: H * (0.12 + 0.76 * fracY),
      rotation: -28 + 56 * fracRot,
      scale: 0.82,
      opacity: 0,
    };
  }

  if (phase === "line") {
    const spacing = Math.min(isMobile ? 58 : 92, (W - 120) / Math.max(count - 1, 1));
    return {
      x: W / 2 + (i - (count - 1) / 2) * spacing,
      y: H / 2,
      rotation: 0,
      scale: 0.9,
      opacity: 1,
    };
  }

  // circle geometry (resting state before virtual scroll begins) — offset by
  // half a step so no card sits directly on top of the centered heading.
  const circleCx = W / 2;
  const circleCy = H * 0.48;
  const circleR = Math.min(W, H) * (isMobile ? 0.34 : 0.32);
  const circleStep = (2 * Math.PI) / count;
  const circleAngle = -Math.PI / 2 + circleStep / 2 + i * circleStep;
  const circleX = circleCx + circleR * Math.cos(circleAngle);
  const circleY = circleCy + circleR * Math.sin(circleAngle);
  const circleRot = (circleAngle * 180) / Math.PI + 90;

  // arc geometry — project 0 anchors the apex (-90deg), others fan to the right
  const apexY = H * (isMobile ? 0.56 : 0.6);
  const arcR = isMobile ? H * 1.5 : W * 0.85;
  const arcCx = W / 2;
  const arcCy = apexY + arcR;
  const baseAngle = -Math.PI / 2 + i * angleStep;
  const shift = revolveT * ROTATE_LIMIT_FACTOR * spreadRad;
  const arcAngle = baseAngle - shift;
  const arcX = arcCx + arcR * Math.cos(arcAngle);
  const arcY = arcCy + arcR * Math.sin(arcAngle);
  const arcRot = (arcAngle * 180) / Math.PI + 90;

  return {
    x: circleX + (arcX - circleX) * morphT,
    y: circleY + (arcY - circleY) * morphT,
    rotation: circleRot + (arcRot - circleRot) * morphT,
    scale: 1 + (scaleMax - 1) * morphT,
    opacity: 1,
  };
}

export default function Projects() {
  const sectionRef = useRef(null);
  const stageRef = useRef(null);

  const [phase, setPhase] = useState("scatter");
  const [entryDone, setEntryDone] = useState(false);
  const [virtualScroll, setVirtualScroll] = useState(0);
  const [stage, setStage] = useState({ width: 0, height: 0 });
  const [isMobile, setIsMobile] = useState(false);
  const [parallax, setParallax] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  const virtualScrollRef = useRef(0);
  const rafRef = useRef(null);
  const entryTimers = useRef([]);

  const count = projects.length;

  // Entry sequence: scatter -> line -> circle, triggered once the section is visible.
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return undefined;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setReducedMotion(true);
      setPhase("circle");
      setEntryDone(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        entryTimers.current.push(
          setTimeout(() => setPhase("line"), ENTRY_LINE_DELAY),
          setTimeout(() => {
            setPhase("circle");
            setEntryDone(true);
          }, ENTRY_CIRCLE_DELAY)
        );
        observer.disconnect();
      },
      { threshold: 0.3 }
    );

    observer.observe(el);
    return () => {
      observer.disconnect();
      entryTimers.current.forEach(clearTimeout);
      entryTimers.current = [];
    };
  }, []);

  // Track stage size for geometry math.
  useEffect(() => {
    const node = stageRef.current;
    if (!node) return undefined;
    const update = () =>
      setStage({ width: node.clientWidth, height: node.clientHeight });
    update();
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // Track mobile breakpoint.
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  // Virtual scroll capture: wheel/touch drive the morph + carousel while the
  // pointer is over the section, releasing to normal page scroll at the
  // 0 / MAX_VIRTUAL_SCROLL boundaries so the section never traps scrolling.
  useEffect(() => {
    if (!entryDone) return undefined;
    const el = sectionRef.current;
    if (!el) return undefined;

    const clampScroll = (v) => Math.min(Math.max(v, 0), MAX_VIRTUAL_SCROLL);

    const scheduleUpdate = () => {
      if (rafRef.current !== null) return;
      rafRef.current = requestAnimationFrame(() => {
        setVirtualScroll(virtualScrollRef.current);
        rafRef.current = null;
      });
    };

    const applyDelta = (delta) => {
      const current = virtualScrollRef.current;
      const next = clampScroll(current + delta);
      const atBoundary =
        next === current &&
        ((current <= 0 && delta < 0) || (current >= MAX_VIRTUAL_SCROLL && delta > 0));
      if (atBoundary) return false;
      virtualScrollRef.current = next;
      scheduleUpdate();
      return true;
    };

    const onWheel = (event) => {
      if (applyDelta(event.deltaY)) event.preventDefault();
    };

    let touchStartY = null;
    const onTouchStart = (event) => {
      touchStartY = event.touches[0].clientY;
    };
    const onTouchMove = (event) => {
      if (touchStartY === null) return;
      const y = event.touches[0].clientY;
      const delta = (touchStartY - y) * TOUCH_SENSITIVITY;
      touchStartY = y;
      if (applyDelta(delta)) event.preventDefault();
    };
    const onTouchEnd = () => {
      touchStartY = null;
    };

    el.addEventListener("wheel", onWheel, { passive: false });
    el.addEventListener("touchstart", onTouchStart, { passive: true });
    el.addEventListener("touchmove", onTouchMove, { passive: false });
    el.addEventListener("touchend", onTouchEnd, { passive: true });

    return () => {
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("touchstart", onTouchStart);
      el.removeEventListener("touchmove", onTouchMove);
      el.removeEventListener("touchend", onTouchEnd);
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [entryDone]);

  // Mouse parallax on the arc (desktop only).
  useEffect(() => {
    if (!entryDone) return undefined;
    const el = sectionRef.current;
    const hasFinePointer = window.matchMedia("(pointer: fine)").matches;
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (!el || !hasFinePointer || prefersReducedMotion) return undefined;

    let frameId = null;
    const onMouseMove = (event) => {
      const rect = el.getBoundingClientRect();
      const ratio = (event.clientX - rect.left) / rect.width - 0.5;
      if (frameId) return;
      frameId = requestAnimationFrame(() => {
        setParallax(ratio * 2 * 22);
        frameId = null;
      });
    };
    const onMouseLeave = () => setParallax(0);

    el.addEventListener("mousemove", onMouseMove);
    el.addEventListener("mouseleave", onMouseLeave);
    return () => {
      el.removeEventListener("mousemove", onMouseMove);
      el.removeEventListener("mouseleave", onMouseLeave);
      if (frameId) cancelAnimationFrame(frameId);
    };
  }, [entryDone]);

  const rawMorphT = Math.min(Math.max(virtualScroll / MORPH_END, 0), 1);
  const rawRevolveT = Math.min(
    Math.max((virtualScroll - MORPH_END) / (MAX_VIRTUAL_SCROLL - MORPH_END), 0),
    1
  );

  // Spring-smoothed so bursty wheel/touch input reads as one fluid motion
  // instead of snapping straight to each raw scroll sample.
  const morphT = useSpring(rawMorphT, { stiffness: 110, damping: 20, disabled: reducedMotion });
  const revolveT = useSpring(rawRevolveT, {
    stiffness: 110,
    damping: 20,
    disabled: reducedMotion,
  });
  const smoothParallax = useSpring(parallax, {
    stiffness: 55,
    damping: 14,
    disabled: reducedMotion,
  });

  const cardSize = isMobile ? CARD_SIZE.mobile : CARD_SIZE.desktop;

  const preOpacity = Math.min(Math.max(1 - morphT / 0.4, 0), 1);
  const postOpacity = Math.min(Math.max((morphT - 0.3) / 0.4, 0), 1);

  const openDemo = (project) => {
    if (!project.demo) return;
    window.open(project.demo, "_blank", "noopener,noreferrer");
  };

  const cardTransforms = useMemo(
    () =>
      projects.map((_, i) =>
        computeCardTransform({ i, count, phase, morphT, revolveT, stage, isMobile })
      ),
    [count, phase, morphT, revolveT, stage, isMobile]
  );

  return (
    <section id="projetos" ref={sectionRef} className="projects-gallery">
      <div className="projects-gallery-stage" ref={stageRef}>
        <div
          className="projects-gallery-cards"
          style={{ transform: `translate3d(${smoothParallax}px, 0, 0)` }}
        >
          {projects.map((project, i) => {
            const t = cardTransforms[i];
            const category = CATEGORIES[project.category];
            return (
              <div
                key={project.id}
                className="gallery-card"
                role="link"
                tabIndex={0}
                aria-label={`Ver projeto ${project.name}`}
                onClick={() => openDemo(project)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    openDemo(project);
                  }
                }}
                style={{
                  width: cardSize.w,
                  height: cardSize.h,
                  transform: `translate3d(${t.x - cardSize.w / 2}px, ${
                    t.y - cardSize.h / 2
                  }px, 0) rotate(${t.rotation}deg) scale(${t.scale})`,
                  opacity: t.opacity,
                  transition: entryDone
                    ? "opacity 0.4s ease"
                    : "transform 0.9s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.6s ease",
                  zIndex: i + 1,
                }}
              >
                <div className="gallery-card-inner">
                  <div
                    className="gallery-card-face gallery-card-front"
                    style={{
                      "--accent": category.color,
                      "--accent-b": meshPair(category.color),
                    }}
                  >
                    <span className="gallery-card-initials">{initials(project.name)}</span>
                    <span className="gallery-card-cat">{category.label}</span>
                  </div>
                  <div className="gallery-card-face gallery-card-back">
                    <h3>{project.name}</h3>
                    <p>{project.tagline}</p>
                    <span className="gallery-card-cta">Ver projeto →</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div
          className={`projects-gallery-center ${entryDone ? "is-revealed" : ""}`}
          style={{ top: `${(0.48 - 0.34 * morphT) * 100}%` }}
        >
          <div className="gallery-center-group gallery-center-pre" style={{ opacity: preOpacity }}>
            <p className="eyebrow">Portfólio</p>
            <h2>Projetos</h2>
            <p className="gallery-hint">Role para explorar</p>
          </div>
          <div className="gallery-center-group gallery-center-post" style={{ opacity: postOpacity }}>
            <h2 className="gallery-heading-post">
              Uma seleção de sistemas e landing pages que desenvolvi e coloquei
              no ar.
            </h2>
          </div>
        </div>
      </div>
    </section>
  );
}
