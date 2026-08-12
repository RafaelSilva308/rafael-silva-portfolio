import Header from "./components/Header";
import Hero from "./components/Hero";
import Marquee from "./components/Marquee";
import ScrollSequence from "./components/ScrollSequence";
import Services from "./components/Services";
import Projects from "./components/Projects";
import About from "./components/About";
import Contact from "./components/Contact";
import Footer from "./components/Footer";
import IntroCurtain from "./components/IntroCurtain";

export default function App() {
  return (
    <>
      <IntroCurtain />
      <Header />
      <main>
        <Hero />
        <Marquee />
        <ScrollSequence />
        <Services />
        <Projects />
        <About />
        <Contact />
      </main>
      <Footer />
    </>
  );
}
