import ProjectCard from "../components/ProjectCard";

import { Link } from "react-router-dom";
import { useContext } from "react";
import { KonamiContext } from "../utils/KonamiContext";
import GhostBackground from "../components/GhostBackground";

import styles from "./stylesheets/Projects.module.scss";
import { GiBarrier } from "react-icons/gi";
import { getShowCasedProjects } from "../utils/ProjectsAndTypes";
export const PROJECT_HEADER_ID = "projects";

export default function Projects() {
  const { konamiActivated } = useContext(KonamiContext);
  const projectList = getShowCasedProjects();

  return (
    <main>
      <h2 id={PROJECT_HEADER_ID} className={styles.projectHeader}>
        // PROJECTS
      </h2>
      <GhostBackground />
      <div className={styles.projectContainer}>
        {projectList.map((proj) => (
          <ProjectCard
            key={proj.title}
            title={proj.title}
            description={proj.description}
            technologies={proj.technologies}
            destinationUrl={proj.destinationUrl}
            imgUrl={proj.imgUrl}
            imageBorder={proj.imageBorder}
          />
        ))}
        {konamiActivated && (
          <div className={styles.inProgressButton}>
            <div>
              <h3>
                <GiBarrier />
                <Link to="/in-progress">In Progress</Link>
                <GiBarrier />
              </h3>
            </div>
            <p>See the less... polished projects</p>
          </div>
        )}
      </div>
    </main>
  );
}
