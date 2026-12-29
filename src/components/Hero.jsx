export function Hero() {
  return (
    <section className="hero" id="hero">
      {/* Sits behind the 3D canvas, so the portrait stands in front of the name. */}
      <h1 className="hero-name"><span>Shayan</span> <span>Khan</span></h1>
      <div className="hero-side hero-intro">
        <p>I founded Hive, a team of AI agents for your code. I also build voice assistants and websites like this one.</p>
      </div>
      <div className="hero-side hero-act">
        <a className="btn" href="#hive">Meet the squad</a>
        <a className="btn btn-light" href="#contact">Email me</a>
      </div>
    </section>
  );
}
