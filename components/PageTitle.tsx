"use client";
import Scramble from "./Scramble";

export default function PageTitle({
  title,
  crumbs,
  hover = false,
}: {
  title: string;
  crumbs: string[];
  hover?: boolean;
}) {
  return (
    <div className="page-title">
      <p className="page-title__crumbs">{crumbs.join(" / ")}</p>
      <Scramble as="h1" className="page-title__h" text={title} duration={600} hover={hover} />
    </div>
  );
}
