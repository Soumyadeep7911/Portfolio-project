"use client";
import { useEffect, useState } from "react";

export default function LocalTime({ city, timeZone }: { city: string; timeZone: string }) {
  const [time, setTime] = useState("");
  useEffect(() => {
    const fmt = new Intl.DateTimeFormat("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true, timeZone });
    const tick = () => setTime(fmt.format(new Date()));
    tick();
    const id = window.setInterval(tick, 15000);
    return () => window.clearInterval(id);
  }, [timeZone]);
  return (
    <div>
      <span className="meta__label">Local time</span>
      <span className="meta__value">
        {city} {time || "--:--"}
      </span>
    </div>
  );
}
