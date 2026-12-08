// A bordered box that groups related content, e.g. one form.
export default function Card({ title, children }) {
  return (
    <section className="card">
      {title && <h2 className="card-title">{title}</h2>}
      {children}
    </section>
  );
}
