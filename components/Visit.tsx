"use client";

import { useState, type FormEvent } from "react";

export function Visit() {
  const [sent, setSent] = useState(false);
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    // TODO: send to an email service or API route.
    setSent(true);
    e.currentTarget.reset();
  };
  return (
    <section className="band visit room" id="visit">
      <div className="wrap">
        <div>
          <h2>Visit the showroom</h2>
          <p className="muted intro-text">Every fabric on this page hangs full length in the showroom, with daylight and lamp light to see it in.</p>
          <dl className="facts">
            <div><dt>Address</dt><dd className="muted">12 Mill Lane, Your Town</dd></div>
            <div><dt>Hours</dt><dd className="muted">Tue to Sat, 10:00 to 17:30</dd></div>
            <div><dt>Phone</dt><dd className="muted">+00 000 000 000</dd></div>
          </dl>
        </div>
        <form onSubmit={submit}>
          <div className="two">
            <label>Name<input name="name" required autoComplete="name" /></label>
            <label>Email<input name="email" type="email" required autoComplete="email" /></label>
          </div>
          <label>Rooms and windows<input name="windows" placeholder="e.g. living room, two bay windows" /></label>
          <label>Anything else<textarea name="message" rows={4} /></label>
          <button className="btn" type="submit">Request a fitting</button>
          {sent && <p className="thanks" role="status">Thanks. Form delivery isn&apos;t connected yet, so nothing was sent.</p>}
        </form>
      </div>
    </section>
  );
}
