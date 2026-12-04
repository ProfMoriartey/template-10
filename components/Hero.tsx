import { Rack } from "./Rack";

export function Hero() {
  return (
    <section className="band hero">
      <div className="wrap">
        <div className="top">
          <h1>
            Fabric that decides <em>how the light falls.</em>
          </h1>
          <div>
            <p className="muted lead">
              Velvets, linens and sheers, cut and sewn to your windows in our own workroom, then hung by the people who made them.
            </p>
            <div className="cta">
              <a className="btn" href="#collection">See the fabrics</a>
              <a className="btn ghost" href="#window">Try the window</a>
            </div>
          </div>
        </div>
        <Rack />
        <p className="sample">Sample brand, copy and fabric specs. Swap in your own.</p>
      </div>
    </section>
  );
}
