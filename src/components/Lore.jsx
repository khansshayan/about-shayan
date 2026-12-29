import { LORE, SKILL_GROUPS } from '../data/portfolio';

export function Lore() {
  return (
    <section className="lore" id="lore" aria-labelledby="lore-title">
      <h2 id="lore-title">The lore so far</h2>
      <ol className="lore-list">
        {LORE.map((e) => (
          <li key={e.title} style={{ '--c': e.color }}>
            <span className="lore-when">{e.when}</span>
            <h3>{e.title}</h3>
            <p>{e.text}</p>
          </li>
        ))}
      </ol>
      <div className="kit">
        <h3>What’s in the kit</h3>
        <dl>
          {SKILL_GROUPS.map((g) => (
            <div key={g.title} style={{ '--c': g.color }}>
              <dt>{g.title}</dt>
              <dd>{g.items.map((s) => <span key={s}>{s}</span>)}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
