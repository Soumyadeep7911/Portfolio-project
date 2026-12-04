import type { Metadata } from "next";
import PageTitle from "@/components/PageTitle";
import ProjectList from "@/components/ProjectList";
import { PROJECTS } from "@/lib/content";

export const metadata: Metadata = { title: "Projects | Soumyadeep Das" };

export default function Projects() {
  return (
    <section className="page page--projects">
      <PageTitle title="PROJECTS" crumbs={["HOME", "PROJECTS"]} hover />
      <div className="page__wide">
        <ProjectList items={PROJECTS} />
      </div>
    </section>
  );
}
