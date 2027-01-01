import Navbar from "@/components/layout/Navbar";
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
import GitHistory from "@/components/git-history/GitHistory";

export default function Home() {
  return (
    <main className="relative min-h-svh overflow-x-clip bg-transparent text-bone">
      {/* ── Background ── */}
      <div className="grain fixed inset-0 -z-10 bg-panel" />

      <Navbar />
      <Opening hero={<Hero />} about={<About />} />
      <Skills />
      <Projects />
      <Quality />
      <GitHistory>
        <Education />
        <Achievements />
      </GitHistory>
      <Contact />
      <Footer />
    </main>
  );
}
