export function Hero() {
  return (
    <section className="hero">
      <div className="hero-inner">
        <div className="eyebrow">
          <span className="live-dot" /> THE STELLAR ECOSYSTEM, IN ONE PLACE
        </div>
        <h1>
          Good things are
          <br />
          building on <em>Stellar.</em>
        </h1>
        <p className="hero-copy">
          A home for the people building a more open financial system.
          <br className="desktop-break" /> Find your next favorite project, or share what you’re
          making.
        </p>
        <div className="hero-actions">
          <a href="#projects" className="button">
            Explore projects <span>↓</span>
          </a>
          <a href="#projects" className="link-button">
            I’m building something <span>↗</span>
          </a>
        </div>
        <div className="hero-meta">
          <span>
            <b>1,240+</b> builders
          </span>
          <i />
          <span>
            <b>380</b> projects
          </span>
          <i />
          <span>
            <b>100%</b> Stellar
          </span>
        </div>
      </div>
      <div className="hero-aside">
        <div className="orbit orbit-one" />
        <div className="orbit orbit-two" />
        <div className="orbit-core">✳</div>
        <span className="orbit-label label-top">OPEN FINANCE</span>
        <span className="orbit-label label-bottom">BUILT TOGETHER</span>
      </div>
      <div className="hero-rule" />
    </section>
  );
}
