import { LORE } from '../data/portfolio';

export function Lore() {
  return (
    <section className="lore" id="lore" aria-labelledby="lore-title">
      <h2 id="lore-title" className="lore-title">The lore so far</h2>
      {LORE.map((e) => (
        <article className="beat" key={e.title}>
          <div className="beat-card">
            <span className="when">{e.when}</span>
            <h3>{e.title}</h3>
            <p>{e.text}</p>
            {e.kit && <ul className="kit">{e.kit.map((k) => <li key={k}>{k}</li>)}</ul>}
          </div>
        </article>
      ))}
    </section>
  );
}
