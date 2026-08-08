import Link from "next/link";
import styles from "./AuthCard.module.css";

export default function AuthCard({ title, subtitle, error, children }) {
  return (
    <main className={styles.screen}>
      <section className={styles.card}>
        <div className={styles.logo} aria-hidden="true">
          APM.
        </div>
        <h1 className={styles.title}>{title}</h1>
        {subtitle ? <p className={styles.subtitle}>{subtitle}</p> : null}
        {children}
        {error ? (
          <p className={styles.error} role="alert">
            {error}
          </p>
        ) : null}
      </section>
    </main>
  );
}

export function AuthForm({ onSubmit, children }) {
  return (
    <form onSubmit={onSubmit} className={styles.form}>
      {children}
    </form>
  );
}

export function AuthField({ label, id, ...inputProps }) {
  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={id}>
        {label}
      </label>
      <input className={styles.input} id={id} {...inputProps} />
    </div>
  );
}

export function AuthSubmit({ pending, pendingLabel, children }) {
  return (
    <button type="submit" className={styles.submit} disabled={pending}>
      {pending ? <span className={styles.spinner} aria-hidden="true" /> : null}
      {pending ? pendingLabel : children}
    </button>
  );
}

export function AuthSwitch({ prompt, href, linkLabel }) {
  return (
    <p className={styles.switch}>
      {prompt}{" "}
      <Link href={href} className={styles.switchLink}>
        {linkLabel}
      </Link>
    </p>
  );
}
