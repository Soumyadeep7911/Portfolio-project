type Item = { k?: string; v: string };

/** Endless status bar along the bottom of the hero. Decorative, so hidden from screen readers. */
export default function Ticker({ items }: { items: Item[] }) {
  const row = (key: string) => (
    <div className="ticker__row" key={key}>
      {items.map((it, i) => (
        <span className="ticker__item" key={i}>
          {it.k && <span className="ticker__k">{it.k}</span>}
          <span>{it.v}</span>
          <span className="ticker__dot">·</span>
        </span>
      ))}
    </div>
  );
  return (
    <div className="ticker" aria-hidden="true">
      <div className="ticker__track">
        {row("a")}
        {row("b")}
      </div>
    </div>
  );
}
