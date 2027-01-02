import Navbar from "@/components/layout/Navbar";
import CivilizationScale from "@/components/layout/CivilizationScale";
import Footer from "@/components/layout/Footer";
import Opening from "@/components/opening/Opening";
import Hero from "@/components/sections/Hero";
import About from "@/components/sections/About";
import Quality from "@/components/sections/Quality";
import Skills from "@/components/sections/Skills";
import Projects from "@/components/sections/Projects";
import Education from "@/components/sections/Education";
import Achievements from "@/components/sections/Achievements";
import Contact from "@/components/sections/Contact";
import Gallery from "@/components/figures/Gallery";
import EvolvingLine from "@/components/history/EvolvingLine";

export default function Home() {
  return (
    <main className="relative min-h-svh overflow-x-clip bg-void text-bone">
      <Navbar />
      <CivilizationScale />
      <Opening hero={<Hero />} about={<About />} />
      <Skills />
      <Projects />
      <Quality />
      <Gallery />
      <EvolvingLine>
        <div className="mx-auto max-w-7xl px-6 pt-20 pb-44 md:pt-28 md:pb-56">
          <Education />
          <Achievements />
        </div>
        <Contact />
      </EvolvingLine>
      <Footer />
    </main>
  );
}
