const ITEMS = [
  "Full Stack Developer",
  "Next.js & React",
  "FastAPI & PostgreSQL",
  "Automação com IA",
  "Landing Pages de Alta Conversão",
  "UI/UX",
];

export default function Marquee() {
  return (
    <div className="marquee">
      <div className="marquee-track">
        {[0, 1].map((rep) => (
          <div className="marquee-group" key={rep} aria-hidden={rep === 1}>
            {ITEMS.map((item) => (
              <span className="marquee-item" key={item}>
                {item}
                <span className="marquee-dot">✦</span>
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
