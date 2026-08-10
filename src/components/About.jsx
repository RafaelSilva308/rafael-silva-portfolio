import Reveal from "./Reveal";

const CARDS = [
  {
    title: "Full stack",
    text: "Front-end, back-end e banco de dados sob o mesmo teto.",
  },
  {
    title: "IA aplicada",
    text: "Uso de modelos de IA para automatizar tarefas e gerar valor real.",
  },
  {
    title: "Foco em resultado",
    text: "Cada entrega pensada para gerar contato, venda ou eficiência.",
  },
];

export default function About() {
  return (
    <section id="sobre" className="section">
      <div className="container about-grid">
        <Reveal>
          <p className="eyebrow">Sobre mim</p>
          <h2>Da ideia ao produto no ar</h2>
          <p className="section-lead">
            Trabalho ponta a ponta: entendo a necessidade do negócio, desenho
            a solução e construo o sistema ou a página — cuidando de
            performance, responsividade e experiência do usuário em cada
            entrega. Já desenvolvi desde plataformas SaaS completas com IA
            integrada até landing pages de conversão para negócios locais.
          </p>
        </Reveal>

        <div className="about-cards">
          {CARDS.map((card, i) => (
            <Reveal as="div" key={card.title} delay={i * 100} className="about-card">
              <h4>{card.title}</h4>
              <p>{card.text}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
