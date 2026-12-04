"use client";
import { useState } from "react";
import { useSite } from "./SiteProvider";
import Scramble from "./Scramble";
import ParticlePortrait from "./ParticlePortrait";
import Ticker from "./Ticker";
import { HERO, SITE } from "../lib/content";

export default function HeroHome() {
  const { booted } = useSite();
  const [hover, setHover] = useState(0);
  return (
    <section className="hero">
      <div className="hero__portrait">
        <ParticlePortrait fallbackText="SD" label={`Portrait of ${SITE.name} made of particles`} />
      </div>

      <div className="hero__copy">
        <h1 className="hero__title" onMouseEnter={() => booted && setHover((n) => n + 1)}>
          <Scramble
            as="span"
            className="hero__line hero__line--outline"
            text={HERO.line1}
            active={booted}
            delay={hover > 0 ? 0 : 150}
            duration={hover > 0 ? 500 : 900}
            trigger={hover}
          />{" "}
          <Scramble
            as="span"
            className="hero__line hero__line--solid"
            text={HERO.line2}
            active={booted}
            delay={hover > 0 ? 60 : 350}
            duration={hover > 0 ? 500 : 900}
            trigger={hover}
          />
        </h1>
        <p className="hero__tag">{HERO.tag}</p>
        <p className="hero__lede">{HERO.lede}</p>
      </div>

      <Ticker items={HERO.ticker} />
    </section>
  );
}
