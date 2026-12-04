export function Nav() {
  return (
    <header className="nav">
      <a className="logo" href="#top">Halden</a>
      <nav aria-label="Main">
        <a href="#collection">Collection</a>
        <a href="#window">At the window</a>
        <a href="#process">How it works</a>
        <a href="#visit">Visit</a>
      </nav>
      <a className="btn" href="#visit">Book a fitting</a>
    </header>
  );
}
