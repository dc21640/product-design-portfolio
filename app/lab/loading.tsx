export default function Loading() {
  return <main id="main" className="shell page-loading" aria-busy="true">
    <p className="kicker">DAVEN CORRIELUS / SELECTED WORK</p>
    <h1>Opening the next page.</h1>
    <p role="status">Loading the portfolio…</p>
    <div className="loading-placeholder" aria-hidden="true" />
  </main>;
}
