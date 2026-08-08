// PLACEHOLDER UI — the UI agent replaces every page that renders this.
export default function PlaceholderPage({ title, description, children }) {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col gap-3 p-8">
      <h1 className="text-2xl font-semibold">{title}</h1>
      <p className="text-muted text-sm">{description}</p>
      {children}
    </main>
  );
}
