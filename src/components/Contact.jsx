import { PROFILE } from '../data/portfolio';

export function Contact() {
  return (
    <section className="contact" id="contact" aria-labelledby="contact-title">
      <div className="contact-in">
        <h2 id="contact-title">Let’s build something</h2>
        <p>I’m open to collaborations, freelance websites and applied AI projects. Email is the fastest way to reach me.</p>
        <a className="mail" href={`mailto:${PROFILE.email}`}>{PROFILE.email}</a>
        <div className="acts">
          {PROFILE.socials.map((s) => <a key={s.label} className="btn btn-light" href={s.url} target="_blank" rel="noopener noreferrer">{s.label}</a>)}
        </div>
      </div>
      <footer><span>© {new Date().getFullYear()} {PROFILE.name}</span><span>{PROFILE.location}</span></footer>
    </section>
  );
}
