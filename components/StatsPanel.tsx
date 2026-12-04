"use client";
import CountUp from "./CountUp";
import { HERO } from "../lib/content";

export default function StatsPanel({ active }: { active: boolean }) {
  return (
    <section className="stats" aria-label="Developer stats">
      <header className="stats__head">
        <span>DEVELOPER STATS</span>
        <span className="stats__live">● ACTIVE</span>
      </header>
      <div className="stats__nums">
        {HERO.stats.map((s) => (
          <div key={s.label}>
            <div className="stats__num">
              <CountUp value={s.value} suffix={s.suffix} active={active} />
            </div>
            <div className="stats__label">{s.label}</div>
          </div>
        ))}
      </div>
      <dl className="stats__rows">
        {HERO.rows.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
