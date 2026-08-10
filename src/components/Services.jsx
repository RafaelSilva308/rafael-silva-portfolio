import { services } from "../data/profile";
import Reveal from "./Reveal";

export default function Services() {
  return (
    <section id="servicos" className="section">
      <div className="container">
        <Reveal className="section-head">
          <p className="eyebrow">O que eu faço</p>
          <h2>Serviços</h2>
          <p className="section-lead">
            Três frentes de trabalho, um mesmo objetivo: transformar sua
            necessidade em um produto digital funcional e bonito.
          </p>
        </Reveal>

        <div className="services-grid">
          {services.map((service, i) => (
            <Reveal
              as="article"
              key={service.id}
              delay={i * 100}
              className="service-card"
              style={{ "--accent": service.color }}
            >
              <div className="service-icon" />
              <h3>{service.title}</h3>
              <p>{service.description}</p>
              <ul>
                {service.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
