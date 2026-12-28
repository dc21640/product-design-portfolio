export function PortfolioLoading({workspace=false}:{workspace?:boolean}) {
  return <main id="main" tabIndex={-1} className="shell page-loading" aria-busy="true">
    <p className="kicker">Daven Corrielus · Product design &amp; engineering</p>
    <h1>{workspace?"Opening the workspace…":"Opening the next page…"}</h1>
    <p role="status">{workspace?"Preparing the interactive prototype.":"Loading the portfolio."}</p>
  </main>;
}
