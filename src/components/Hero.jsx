export function Hero() {
  return (
    <section className="hero" id="hero">
      {/* Sits behind the 3D canvas, so the bust stands in front of the name. */}
      <h1 className="hero-name"><span>Shayan</span> <span>Khan</span></h1>
      <div className="hero-foot">
        <p>Founder of Hive. Applied AI engineer and designer of websites, in New Delhi.</p>
        <div className="acts">
          <a className="btn" href="#hive">Look inside</a>
          <a className="btn btn-line" href="#contact">Email me</a>
        </div>
      </div>
    </section>
  );
}
