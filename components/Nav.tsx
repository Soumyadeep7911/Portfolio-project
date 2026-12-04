"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import TransitionLink from "./TransitionLink";
import Scramble from "./Scramble";
import { PAGES } from "../lib/content";

function GridIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <circle cx="8" cy="3" r="1.6" />
      <circle cx="3" cy="8" r="1.6" />
      <circle cx="13" cy="8" r="1.6" />
      <circle cx="8" cy="13" r="1.6" />
    </svg>
  );
}

export default function Nav() {
  const pathname = usePathname() || "/";
  const [open, setOpen] = useState(false);
  const [hover, setHover] = useState({ i: -1, n: 0 });
  const btn = useRef<HTMLButtonElement>(null);
  const wrap = useRef<HTMLDivElement>(null);

  const cur = Math.max(
    0,
    PAGES.findIndex((p) => (p.href === "/" ? pathname === "/" : pathname.startsWith(p.href)))
  );

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    wrap.current?.querySelector<HTMLAnchorElement>(".menu a")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        btn.current?.focus();
      }
    };
    const onDown = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  const poke = (i: number) => setHover((h) => ({ i, n: h.n + 1 }));

  return (
    <div ref={wrap} className={`nav nav--${pathname === "/" ? "top" : "bottom"}`}>
      <div className="nav__pill">
        <span className="nav__idx">[{cur + 1}]</span>
        <span className="nav__label">{PAGES[cur].label.toUpperCase()}</span>
        <button
          ref={btn}
          type="button"
          className="nav__btn"
          aria-expanded={open}
          aria-controls="site-menu"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((o) => !o)}
        >
          <GridIcon />
        </button>
      </div>

      <div id="site-menu" className="menu" data-open={open} aria-hidden={!open}>
        <p className="menu__head">
          <span>Menu</span>
          <span className="dim">NAVIGATION</span>
        </p>
        <ul>
          {PAGES.map((p, i) => (
            <li key={p.href}>
              <TransitionLink
                href={p.href}
                className="menu__item"
                aria-current={i === cur ? "page" : undefined}
                onMouseEnter={() => poke(i)}
                onFocus={() => poke(i)}
              >
                <span className="dim">[{String(i + 1).padStart(2, "0")}]</span>
                <Scramble
                  text={p.label.toUpperCase()}
                  active={hover.i === i}
                  trigger={hover.i === i ? hover.n : 0}
                  duration={450}
                />
                <span className="menu__arrow" aria-hidden="true">→</span>
              </TransitionLink>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
