import Navigation from "../components/Navigation";
import Footer from "../components/Footer";
import { PropsWithChildren } from "react";

import styles from "./stylesheets/PageContainer.module.scss";
import { classCombine } from "../utils/utils";

interface PageContainerProps {
  header?: string;
  showNavigation?: boolean;
  showFooter?: boolean;
  headerActions?: React.ReactNode;
  className?: string;
}

export default function PageContainer({
  header,
  showNavigation = true,
  showFooter = true,
  headerActions,
  className = "",
  children,
}: PropsWithChildren<PageContainerProps>) {
  return (
    <>
      <header className={classCombine(styles.header, className)}>
        {showNavigation && <Navigation />}
        {header && <h1>{header}</h1>}
        {headerActions}
      </header>
      {children}
      {showFooter && <Footer />}
    </>
  );
}
