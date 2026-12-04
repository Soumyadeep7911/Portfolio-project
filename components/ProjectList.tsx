"use client";
import { useState } from "react";
import Scramble from "./Scramble";
import type { Project } from "../lib/content";

/** Rows dim when you hover another one; the hovered thumbnail lights up and the title decodes. */
export default function ProjectList({ items }: { items: Project[] }) {
  const [hover, setHover] = useState({ i: -1, n: 0 });
  const poke = (i: number) => setHover((h) => (h.i === i ? h : { i, n: h.n + 1 }));

  return (
    <ol className="plist" onMouseLeave={() => setHover((h) => ({ ...h, i: -1 }))}>
      {items.map((p, i) => {
        const inner = (
          <>
            <div className="prow__body">
              <p className="prow__meta">
                <span>{p.n}</span>
                <span>{p.kind}</span>
                <span>{p.year}</span>
              </p>
              <Scramble
                as="h2"
                className="prow__title"
                text={p.title.toUpperCase()}
                active={hover.i === i}
                trigger={hover.i === i ? hover.n : 0}
                duration={500}
              />
              <p className="prow__blurb">{p.blurb}</p>
              <ul className="tags">
                {p.tags.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </div>
            <div className="prow__media">
              {p.href && <span className="prow__cta">VIEW CASE ↗</span>}
              <div className="prow__thumb">
                <img src={p.image} alt={`${p.title} preview`} />
              </div>
            </div>
          </>
        );
        const cls = `prow${hover.i === i ? " is-on" : ""}${hover.i >= 0 && hover.i !== i ? " is-off" : ""}`;
        return (
          <li key={p.n} className={cls} onMouseEnter={() => poke(i)} onFocus={() => poke(i)}>
            {p.href ? (
              <a className="prow__link" href={p.href} target="_blank" rel="noopener noreferrer" data-cursor="VIEW CASE">
                {inner}
              </a>
            ) : (
              <div className="prow__link">{inner}</div>
            )}
          </li>
        );
      })}
    </ol>
  );
}
