import styles from "./stylesheets/InProgress.module.scss";
import PageContainer from "../PageContainer";
import {
  getArchivedProjectList,
  getInProgressProjectList,
  SimpleProject,
} from "../../utils/ProjectsAndTypes";

import { KonamiContext } from "../../utils/KonamiContext";
import { useContext } from "react";
import { BsTextLeft } from "react-icons/bs";

export default function InProgress() {
  const inProgressProjectList = getInProgressProjectList();
  const archivedProjectList = getArchivedProjectList();
  return (
    <PageContainer>
      <main className={styles.main}>
        <h2>In Progress</h2>
        <ul className={styles.linkList}>
          {inProgressProjectList.map((project) => {
            return <SimpleProjectCard key={project.title} project={project} />;
          })}
        </ul>
        <h2>Old Projects</h2>
        <blockquote>
          <p>"A work is never completed, but merely abandoned"</p>
          <footer>— Paul Valéry</footer>
        </blockquote>
        <ul className={styles.linkList}>
          {archivedProjectList.map((project) => (
            <SimpleProjectCard key={project.title} project={project} />
          ))}
        </ul>
      </main>
    </PageContainer>
  );
}

function SimpleProjectCard({ project }: { project: SimpleProject }) {
  const { konamiActivated } = useContext(KonamiContext);
  return (
    <li
      key={project.title}
      className={styles.proj + (konamiActivated ? " " + styles.static : "")}
    >
      <div className={styles.descriptionDrawer}>
        <div className={styles.descriptionWrapper}>
          <BsTextLeft />
          <p className={styles.description}>{project.description}</p>
        </div>
      </div>
      <div
        className={styles.wordWrapper}
        onClick={() => (window.location.href = project.destinationUrl)}
      >
        <a href={project.destinationUrl}>{project.title}</a>
        {project.imgUrl && (
          <img className={styles.projPreview} src={project.imgUrl} />
        )}
        {!project.imgUrl && project.icon && (
          <span
            className={
              project.title === "Dungeon Generation"
                ? styles.projPreview + " " + styles.projPreviewGrows
                : styles.projPreview
            }
          >
            {project.icon}
          </span>
        )}
      </div>
    </li>
  );
}
