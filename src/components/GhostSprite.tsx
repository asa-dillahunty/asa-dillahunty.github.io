import ghostImage from "../assets/images/ghostFullSprite.png";
import styles from "./stylesheets/GhostSprite.module.scss";

export default function GhostSprite({
  size = "100%",
}: {
  size?: number | string;
}) {
  return (
    <span
      aria-hidden="true"
      className={styles.sprite}
      style={{ width: size, backgroundImage: `url(${ghostImage})` }}
    />
  );
}
