import styles from "../projects/stylesheets/ProjectPage.module.scss";
import cardStyles from "./stylesheets/InProgress.module.scss";
import PageContainer from "../PageContainer";
import {
  getArchivedProjectList,
  getInProgressProjectList,
  SimpleProject,
} from "../../utils/ProjectsAndTypes";

import { KonamiContext } from "../../utils/KonamiContext";
import { useContext } from "react";

export default function InProgress() {
  const inProgressProjectList = getInProgressProjectList();
  const archivedProjectList = getArchivedProjectList();
  return (
    <PageContainer header="In Progress">
      <main className={styles.main}>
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
      onClick={() => (window.location.href = project.destinationUrl)}
      className={
        cardStyles.proj + (konamiActivated ? " " + cardStyles.static : "")
      }
    >
      {project.imgUrl && <img src={project.imgUrl} />}
      {!project.imgUrl && project.icon && project.icon}
      <a href={project.destinationUrl}>{project.title}</a>
    </li>
  );
}
