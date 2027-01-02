import type { Metadata, Viewport } from "next";
import { Inter, Dancing_Script, Bebas_Neue, Fraunces, Pirata_One } from "next/font/google";
import "./globals.css";
import CursorLabel from "@/components/ui/CursorLabel";
import SplashScreen from "@/components/ui/SplashScreen";
import { SOCIALS } from "@/content/portfolio";
import { PALETTE, THEME_VARIABLES } from "@/lib/theme";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const dancingScript = Dancing_Script({
  variable: "--font-dancing-script",
  subsets: ["latin"],
});

const bebasNeue = Bebas_Neue({
  weight: "400",
  variable: "--font-bebas",
  subsets: ["latin"],
});

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
});

/** Only for the short lines of the story. */
const pirataOne = Pirata_One({
  weight: "400",
  variable: "--font-pirata",
  subsets: ["latin"],
});

const title = "Rithika Mandiv | Software Engineer";
const description =
  "Portfolio of Rithika Mandiv, a Software Engineering undergraduate working in backend development, AI, machine learning and DevOps.";

export const metadata: Metadata = {
  metadataBase: new URL("https://rithikamandiv.me"),
  title,
  description,
  openGraph: {
    title,
    description,
    url: "/",
    siteName: "Rithika Mandiv",
    type: "website",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
  },
};

/** Colours the browser around the page on phones. */
export const viewport: Viewport = {
  themeColor: PALETTE.void,
  colorScheme: "dark",
};

/**
 * Runs before the page is painted. On a first visit it covers the page (see
 * globals.css), so nothing shows up before the splash screen is ready. Keep the
 * key the same as SESSION_KEY in components/ui/useSplashVisibility.ts.
 */
const SPLASH_COVER = `try{if(sessionStorage.getItem("hasVisitedPortfolio")===null&&!matchMedia("(prefers-reduced-motion: reduce)").matches)document.documentElement.dataset.splash=""}catch{}`;

const personJsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: "Rithika Mandiv",
  gender: "Male",
  jobTitle: "Software Engineer",
  url: "https://rithikamandiv.me",
  sameAs: SOCIALS.filter(
    (s) => s.label === "GitHub" || s.label === "LinkedIn",
  ).map((s) => s.href),
  alumniOf: "University of Westminster",
  affiliation: "University of Westminster",
  homeLocation: "Colombo, Sri Lanka",
  knowsAbout: [
    "Backend development",
    "Artificial intelligence",
    "Machine learning",
    "DevOps",
    "Software testing",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      // SPLASH_COVER adds an attribute before React starts.
      suppressHydrationWarning
      style={THEME_VARIABLES}
      className={`${inter.variable} ${dancingScript.variable} ${bebasNeue.variable} ${fraunces.variable} ${pirataOne.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-[family-name:var(--font-inter)]">
        <script dangerouslySetInnerHTML={{ __html: SPLASH_COVER }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd) }}
        />
        <SplashScreen />
        {children}
        <CursorLabel />
      </body>
    </html>
  );
}
