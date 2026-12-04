const STEPS = [
  { title: "We measure", text: "A fitter visits, measures every window and brings the cloths you shortlisted so you can see them in your own light." },
  { title: "We make", text: "Each pair is cut and hand-finished in the workroom: weighted hems, pinch or wave headings, linings matched to the room." },
  { title: "We hang", text: "Tracks and poles fitted, curtains hung and dressed into their folds, so they fall the same way every time they are drawn." },
];

export function Process() {
  return (
    <section className="band" id="process">
      <div className="wrap">
        <div className="head">
          <h2>How it works</h2>
          <p className="muted">One team from the first measurement to the last hook.</p>
        </div>
        <div className="steps">
          {STEPS.map((s) => (
            <div key={s.title}>
              <h3>{s.title}</h3>
              <p className="muted">{s.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
