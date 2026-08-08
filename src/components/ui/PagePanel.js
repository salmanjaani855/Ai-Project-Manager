import Link from "next/link";
import styles from "./PagePanel.module.css";

export default function PagePanel({
  title,
  description,
  primaryHref,
  primaryLabel,
  secondaryHref,
  secondaryLabel,
  children,
}) {
  return (
    <section className={styles.panel}>
      <h1 className={styles.title}>{title}</h1>
      {description ? <p className={styles.copy}>{description}</p> : null}
      {children}
      {(primaryHref || secondaryHref) && (
        <div className={styles.actions}>
          {primaryHref ? (
            <Link
              href={primaryHref}
              className={`${styles.button} ${styles.buttonPrimary}`}
            >
              {primaryLabel || "Continue"}
            </Link>
          ) : null}
          {secondaryHref ? (
            <Link href={secondaryHref} className={styles.button}>
              {secondaryLabel || "Back"}
            </Link>
          ) : null}
        </div>
      )}
    </section>
  );
}
