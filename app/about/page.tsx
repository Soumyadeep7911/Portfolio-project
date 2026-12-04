import type { Metadata } from "next";
import PageTitle from "@/components/PageTitle";
import Scramble from "@/components/Scramble";
import TransitionLink from "@/components/TransitionLink";
import { FACTS, HERO, SITE, SKILLS } from "@/lib/content";

export const metadata: Metadata = { title: `About | ${SITE.name}` };

export default function About() {
  return (
    <section className="page page--about">
      <PageTitle title="ABOUT" crumbs={["HOME", "ABOUT"]} hover />

      <div className="page__body">
        <p className="kicker">[ {SITE.role.toUpperCase()} · {SITE.city.toUpperCase()} ]</p>
        <Scramble as="h2" className="statement" text="ENGINEERING FAST, SECURE WEB SYSTEMS." active={false} hover duration={500} />
        <p className="lede">{HERO.lede}</p>

        <div className="sectors">
          {SKILLS.map((group, idx) => (
            <div key={group.name} className="sector">
              <p className="sector__k">[{String(idx + 1).padStart(2, "0")}]</p>
              <h3 className="sector__h">{group.name}</h3>
              <ul className="tags" aria-label={group.name}>
                {group.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <dl className="facts">
          <div>
            <dt>EDUCATION</dt>
            <dd>{FACTS.education}</dd>
          </div>
          <div>
            <dt>EXPERIENCE</dt>
            <dd>{FACTS.experience}</dd>
          </div>
          <div>
            <dt>CERTIFICATIONS</dt>
            <dd>
              <ul className="plain">
                {FACTS.certifications.map((cert) => (
                  <li key={cert}>{cert}</li>
                ))}
              </ul>
            </dd>
          </div>
          <div>
            <dt>INTERESTS</dt>
            <dd>{FACTS.interests}</dd>
          </div>
        </dl>

        <div className="cta">
          <TransitionLink href="/projects" className="btn">
            VIEW PROJECTS ↗
          </TransitionLink>
        </div>
      </div>
    </section>
  );
}
