import { Link } from 'react-router-dom'
export default function Landing() {
  return (
    <div className="wrap">
      <section className="hero">
        <span className="pill g" style={{ marginBottom: 18, display: 'inline-block' }}>For families choosing a first school · Pune</span>
        <h1>Choose your child’s first school<br />with clarity, not guesswork.</h1>
        <p className="lead">Answer 48 short questions about your family and what matters to you. Get a personal report: which schools fit, why, and what to ask when you visit.</p>
        <div className="grid2" style={{ maxWidth: 760, margin: '0 auto', textAlign: 'left' }}>
          <Link to="/login" className="card door">
            <div className="ico">👨‍👩‍👧</div>
            <h3>I’m a parent</h3>
            <p className="muted small" style={{ margin: 0 }}>Sign in to answer together with your partner and get your report.</p>
          </Link>
          <Link to="/admin/login" className="card door">
            <div className="ico">🗂️</div>
            <h3>School data team</h3>
            <p className="muted small" style={{ margin: 0 }}>Add schools, enter their details and rate them against the evidence.</p>
          </Link>
        </div>
      </section>
      <section className="principles">
        <div><h3>You state priorities clearly</h3><p className="muted small">Choose your preferences and final shortlist priorities. Hard requirements are filtered separately from soft preferences.</p></div>
        <div><h3>Evidence, not marketing</h3><p className="muted small">Every school rating comes with a source. Anything we have not checked is shown as “Not assessed”, never guessed.</p></div>
        <div><h3>Not a verdict on your child</h3><p className="muted small">We never label children. Your observations only shape the questions to ask on a school visit.</p></div>
      </section>
    </div>
  )
}
