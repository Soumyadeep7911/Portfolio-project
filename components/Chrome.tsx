"use client";
import { usePathname } from "next/navigation";
import TransitionLink from "./TransitionLink";
import Nav from "./Nav";
import LocalTime from "./LocalTime";
import { SITE } from "../lib/content";

/** The furniture that stays on every page: brand, navigation, email and local time. */
export default function Chrome() {
  const home = usePathname() === "/";
  return (
    <>
      <TransitionLink href="/" className="brand">
        {SITE.short}
      </TransitionLink>
      <Nav />
      <div className={`meta${home ? " meta--home" : ""}`}>
        <div>
          <span className="meta__label">Wanna say hello?</span>
          <a className="meta__value" href={`mailto:${SITE.email}`}>
            {SITE.email}
          </a>
        </div>
        <LocalTime city={SITE.city} timeZone={SITE.timeZone} />
      </div>
    </>
  );
}
