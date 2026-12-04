import "./immersive.css";
import type { Metadata } from "next";
import { Anton, JetBrains_Mono } from "next/font/google";
import SiteProvider from "@/components/SiteProvider";
import Preloader from "@/components/Preloader";
import CustomCursor from "@/components/CustomCursor";
import Chrome from "@/components/Chrome";
import SettingsPanel from "@/components/SettingsPanel";
import { SITE } from "@/lib/content";

const display = Anton({ weight: "400", subsets: ["latin"], variable: "--font-display", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono", display: "swap" });

export const metadata: Metadata = {
  title: `${SITE.name} | ${SITE.role}`,
  description: `${SITE.name}: full-stack developer (MERN and Spring Boot) based in ${SITE.city}.`,
};

// Runs before first paint: restores the saved accent colour and skips the preloader on repeat visits.
const BOOT = `try{var d=document.documentElement;var p=JSON.parse(localStorage.getItem("immersive:prefs")||"{}");if(typeof p.accent==="string"&&/^#[0-9a-fA-F]{6}$/.test(p.accent))d.style.setProperty("--accent",p.accent);if(sessionStorage.getItem("immersive:booted")||matchMedia("(prefers-reduced-motion: reduce)").matches)d.dataset.boot="skip"}catch(e){document.documentElement.dataset.boot="skip"}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${mono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: BOOT }} />
      </head>
      <body>
        <a className="skip" href="#main">Skip to content</a>
        <SiteProvider>
          <Preloader />
          <CustomCursor />
          <Chrome />
          <main id="main">{children}</main>
          <SettingsPanel />
        </SiteProvider>
        <noscript>
          <style>{`.preloader{display:none!important}`}</style>
        </noscript>
      </body>
    </html>
  );
}
