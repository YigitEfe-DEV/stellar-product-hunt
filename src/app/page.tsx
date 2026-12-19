import { Hero } from "@/components/home/Hero";
import { SubmitProjectCta } from "@/components/home/SubmitProjectCta";
import { ProjectDiscovery } from "@/components/projects/ProjectDiscovery";

export default function Home() {
  return (
    <>
      <Hero />
      <section className="content" id="discover">
        <div className="section-heading">
          <div>
            <div className="eyebrow muted">THE COMMUNITY PICKS</div>
            <h2>
              Find your next <em>favorite.</em>
            </h2>
          </div>
          <a href="#projects" className="view-link">
            View all projects <span>↗</span>
          </a>
        </div>
        <ProjectDiscovery />
        <SubmitProjectCta />
      </section>
    </>
  );
}
