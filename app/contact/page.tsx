import type { Metadata } from "next";
import PageTitle from "@/components/PageTitle";
import Scramble from "@/components/Scramble";
import CodeRain from "@/components/CodeRain";
import ContactForm from "@/components/ContactForm";
import ContactScrollStory from "@/components/ContactScrollStory";
import { SITE } from "@/lib/content";

export const metadata: Metadata = { title: `Contact | ${SITE.name}` };

export default function Contact() {
  return (
    <>
      <section className="page page--contact">
        <CodeRain className="contact__rain" />
        <PageTitle title="CONTACT" crumbs={["HOME", "CONTACT"]} hover />

        <div className="page__body">
          <p className="kicker">[ {SITE.city.toUpperCase()} · OPEN TO ROLES ]</p>
          <Scramble as="h2" className="statement statement--sm" text="LET'S BUILD SOMETHING." active={false} hover duration={500} />
          <p className="lede">
            Reach out for full-stack software engineering roles, collaborations, or project inquiries.
          </p>

          <ContactForm />

          <ul className="links">
            <li>
              <a href={`mailto:${SITE.email}`}>EMAIL ↗</a>
            </li>
            <li>
              <a href={SITE.github} target="_blank" rel="noopener noreferrer">
                GITHUB ↗
              </a>
            </li>
            <li>
              <a href={SITE.linkedin} target="_blank" rel="noopener noreferrer">
                LINKEDIN ↗
              </a>
            </li>
          </ul>
        </div>
      </section>

      <ContactScrollStory />
    </>
  );
}
