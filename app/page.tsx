import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import HeroFlight from "@/components/hero-flight/HeroFlight";
import Hero from "@/components/sections/Hero";
import About from "@/components/sections/About";
import Quality from "@/components/sections/Quality";
import Skills from "@/components/sections/Skills";
import Projects from "@/components/sections/Projects";
import Education from "@/components/sections/Education";
import Achievements from "@/components/sections/Achievements";
import Contact from "@/components/sections/Contact";
import GitHistory from "@/components/git-history/GitHistory";
import { HERO } from "@/content/portfolio";

export default function Home() {
  return (
    <main className="relative min-h-svh overflow-x-clip bg-transparent text-cream">
      {/* ── Background ── */}
      <div className="grain fixed inset-0 -z-10 bg-charcoal" />

      <Navbar />
      <HeroFlight hero={<Hero />} about={<About />} headline={HERO.headline} />
      <Quality />
      <Projects />
      <Skills />
      <GitHistory>
        <Education />
        <Achievements />
      </GitHistory>
      <Contact />
      <Footer />
    </main>
  );
}
