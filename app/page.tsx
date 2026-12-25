"use client";

import { useEffect, useMemo, useState } from "react";

/* ---------- math ---------- */
interface Inputs {
  name: string;
  pool: number; // cash actually paid out, USD
  slots: number; // cash winner slots
  mode: "submissions" | "registrations";
  submissions: number;
  registrations: number;
  conversion: number; // % of registrations that become valid submissions
  hours: number;
  eligible: "yes" | "no" | "unknown";
}

function evaluate(i: Inputs) {
  const subs =
    i.mode === "submissions"
      ? i.submissions
      : Math.max(1, Math.round((i.registrations * i.conversion) / 100));
  const winRate = subs > 0 ? i.slots / subs : 0;
  const ev = subs > 0 ? i.pool / subs : 0;
  const evHour = i.hours > 0 ? ev / i.hours : 0;
  let level: "green" | "yellow" | "red";
  let title: string;
  let reason: string;
  if (i.eligible === "no") {
    level = "red"; title = "⛔ Not eligible — do not enter";
    reason = "Regional or identity restrictions make the expected value zero, no matter how good the math looks. Verify eligibility before writing a single line of code.";
  } else if (winRate >= 0.05 || (ev >= 50 && i.hours <= 8)) {
    level = "green"; title = "✅ Worth entering";
    reason = `Base win rate ${(winRate * 100).toFixed(2)}% and $${ev.toFixed(2)} expected prize clear the bar (≥5% win rate, or ≥$50 EV within a day of work). Quality above the average entrant pushes your personal odds higher.`;
  } else if (evHour >= 10 || ev >= 25) {
    level = "yellow"; title = "⚠️ Only if the work is reusable";
    reason = `Expected $${evHour.toFixed(2)}/hour is thin as pure prize hunting. Enter only if the artifact (app, article, video) can be reused or sold afterwards, so the prize is a bonus, not the return.`;
  } else {
    level = "red"; title = "🛑 Skip it";
    reason = `${i.slots} paid slots across ~${subs.toLocaleString()} submissions is a lottery ticket: $${ev.toFixed(2)} expected value for ${i.hours}h of work. Spend the hours where the denominator is smaller.`;
  }
  if (i.eligible === "unknown" && level === "green") {
    level = "yellow"; title = "⚠️ Math works — eligibility unconfirmed";
    reason += " But eligibility is unverified: confirm your country of residence is not excluded before investing time.";
  }
  return { subs, winRate, ev, evHour, level, title, reason };
}

const fmt$ = (n: number) =>
  n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: n < 100 ? 2 : 0 });

/* ---------- real cases, checked 2026-12-25 ---------- */
const CASES: (Inputs & { blurb: string; source: string; tag: string; tagClass: string })[] = [
  {
    name: "Sentry Agent Tracing Challenge (DEV)",
    pool: 3000, slots: 3, mode: "submissions", submissions: 530,
    registrations: 0, conversion: 10, hours: 4, eligible: "yes",
    blurb: "3 × $1,000 for an instrumented AI-agent write-up. AI use explicitly allowed — and 530 people had already submitted two days before the deadline.",
    source: "Submission count reported in a DEV entry published 2026-12-24; checked 2026-12-25.",
    tag: "SKIPPED", tagClass: "red",
  },
  {
    name: "Superteam “AI in Action”",
    pool: 750, slots: 3, mode: "submissions", submissions: 8,
    registrations: 0, conversion: 10, hours: 3, eligible: "no",
    blurb: "3 × 250 USDG for sharing AI workflows, only 8 submissions — the best-looking math of the night. Then the listing page said: regional listing, Ukraine only.",
    source: "Superteam Earn listing + API, checked 2026-12-25. Eligibility depends on where you live.",
    tag: "REGION-LOCKED", tagClass: "red",
  },
  {
    name: "Bytex community-strategy bounty",
    pool: 750, slots: 15, mode: "submissions", submissions: 675,
    registrations: 0, conversion: 10, hours: 6, eligible: "yes",
    blurb: "Acceptance-style bounty, $50 × 15 strategy slots — but 675 open pull requests were already competing for them. “Acceptance-based” does not mean uncrowded.",
    source: "GitHub PR count for BYTEX-TRADE/bytex, checked 2026-12-25.",
    tag: "OVERCROWDED", tagClass: "yellow",
  },
  {
    name: "Twilio Voice AI Hackathon (Devpost)",
    pool: 30000, slots: 10, mode: "registrations", submissions: 0,
    registrations: 7901, conversion: 10, hours: 12, eligible: "yes",
    blurb: "$30,000 across 10 cash winners, but 7,901 registered entrants. Registrations are not submissions — drag the conversion slider and watch the EV move.",
    source: "Devpost listing + third-party entrant tracking, 2026-12-25. Conversion is a scenario, not a measurement.",
    tag: "SCENARIO", tagClass: "yellow",
  },
  {
    name: "AWS Amplify Your Ideas (this hackathon)",
    pool: 100000, slots: 10, mode: "registrations", submissions: 0,
    registrations: 5520, conversion: 10, hours: 10, eligible: "yes",
    blurb: "The contest this app was built for: $100,000, 10 winners, 5,520 participants when we joined. Strict shipping requirements (live app, repo, video, article) should keep conversion low.",
    source: "AWS Builder Center participant count observed 2026-12-26; conversion is a scenario.",
    tag: "ENTERED", tagClass: "green",
  },
];

const CHECKS = [
  { id: "region", t: "Region eligibility confirmed", d: "Your country of residence is not on the exclusion list. Check the rules text, not the headline — one listing we screened was Ukraine-only in fine print." },
  { id: "cash", t: "Prize is real cash", d: "Credits, swag, trial vouchers and “up to” pools are excluded from the EV math. Haircut pools with score thresholds that left slots vacant last edition." },
  { id: "denominator", t: "Denominator is countable", d: "You can see submissions, PRs or participants — or you model registration→submission conversion explicitly instead of guessing." },
  { id: "ai", t: "AI assistance is allowed", d: "The rules permit AI tools (this hackathon requires them). If a demo must be narrated by you personally, that changes who can do the work." },
  { id: "payout", t: "Payout rail works for you", d: "Bank transfer, PayPal, stablecoin, KYC, tax forms — confirm you can actually receive and withdraw the prize from your country." },
  { id: "reuse", t: "Work product is reusable", d: "If you lose, the app/article/video still becomes a product, portfolio piece or content. Prize as bonus, not as the business model." },
];

interface Saved extends Inputs { id: number }

export default function Home() {
  const [inp, setInp] = useState<Inputs>({ ...CASES[0] });
  const [saved, setSaved] = useState<Saved[]>([]);
  const [checks, setChecks] = useState<Record<string, boolean>>({});
  const [msg, setMsg] = useState("");

  useEffect(() => {
    try {
      const s = localStorage.getItem("edgeboard-saved");
      if (s) setSaved(JSON.parse(s));
      const c = localStorage.getItem("edgeboard-checks");
      if (c) setChecks(JSON.parse(c));
    } catch { /* private mode */ }
  }, []);

  const r = useMemo(() => evaluate(inp), [inp]);
  const set = (k: keyof Inputs, v: string | number) =>
    setInp((p) => ({ ...p, [k]: v }));
  const num = (k: keyof Inputs) => (e: React.ChangeEvent<HTMLInputElement>) =>
    set(k, Math.max(0, Number(e.target.value) || 0));

  const save = () => {
    if (!inp.name.trim()) { setMsg("Give the opportunity a name first."); return; }
    const next = [...saved.filter((s) => s.name !== inp.name), { ...inp, id: Date.now() }];
    setSaved(next); setMsg(`Saved “${inp.name}” to the comparison board.`);
    try { localStorage.setItem("edgeboard-saved", JSON.stringify(next)); } catch {}
  };
  const remove = (id: number) => {
    const next = saved.filter((s) => s.id !== id);
    setSaved(next);
    try { localStorage.setItem("edgeboard-saved", JSON.stringify(next)); } catch {}
  };
  const toggleCheck = (id: string) => {
    const next = { ...checks, [id]: !checks[id] };
    setChecks(next);
    try { localStorage.setItem("edgeboard-checks", JSON.stringify(next)); } catch {}
  };
  const checkedCount = CHECKS.filter((c) => checks[c.id]).length;
  const board = [...saved].sort((a, b) => evaluate(b).evHour - evaluate(a).evHour);

  return (
    <main className="wrap">
      <header className="hero">
        <div className="logo">EDGEBOARD</div>
        <h1>Is this contest worth entering?<br />Do the denominator math first.</h1>
        <p className="sub">
          Hackathons and bounties advertise the prize pool. Your odds live in the other
          number — how many valid submissions you are up against. EdgeBoard turns both
          into a win rate, an expected prize and an expected hourly return, before you
          spend a weekend building.
        </p>
        <div className="formula">
          <span><b>Win rate</b> = cash slots ÷ valid submissions</span>
          <span><b>Expected prize</b> = cash pool ÷ valid submissions</span>
          <span><b>Registrations ≠ submissions</b> — model the conversion</span>
        </div>
      </header>

      <div className="grid">
        <div className="card">
          <h2>Opportunity</h2>
          <p className="hint">Start from a real case below, or type your own numbers. Count only cash that will actually be paid.</p>
          <label>Name</label>
          <input type="text" value={inp.name} onChange={(e) => set("name", e.target.value)} />
          <div className="row2">
            <div><label>Cash pool actually paid (USD)</label>
              <input type="number" value={inp.pool} onChange={num("pool")} min={0} /></div>
            <div><label>Cash winner slots</label>
              <input type="number" value={inp.slots} onChange={num("slots")} min={0} /></div>
          </div>
          <label>What can you count?</label>
          <div className="seg">
            <button className={inp.mode === "submissions" ? "on" : ""} onClick={() => set("mode", "submissions")}>Valid submissions</button>
            <button className={inp.mode === "registrations" ? "on" : ""} onClick={() => set("mode", "registrations")}>Registrations + conversion</button>
          </div>
          {inp.mode === "submissions" ? (
            <><label>Valid submissions</label>
              <input type="number" value={inp.submissions} onChange={num("submissions")} min={1} /></>
          ) : (
            <div className="row2">
              <div><label>Registered entrants</label>
                <input type="number" value={inp.registrations} onChange={num("registrations")} min={0} /></div>
              <div><label>Submission conversion %</label>
                <input type="number" value={inp.conversion} onChange={num("conversion")} min={1} max={100} /></div>
            </div>
          )}
          <div className="row2">
            <div><label>Your hours to enter</label>
              <input type="number" value={inp.hours} onChange={num("hours")} min={0} step={0.5} /></div>
            <div><label>Are you eligible?</label>
              <select value={inp.eligible} onChange={(e) => set("eligible", e.target.value)}>
                <option value="yes">Yes — confirmed</option>
                <option value="unknown">Not checked yet</option>
                <option value="no">No — region/identity locked</option>
              </select></div>
          </div>
          <button className="primary" onClick={save}>Save to comparison board</button>
          {msg && <p className="hint" style={{ marginTop: 10 }}>{msg}</p>}
        </div>

        <div className="card" aria-live="polite">
          <h2>The math</h2>
          <p className="hint">Against ~{r.subs.toLocaleString()} valid submissions
            {inp.mode === "registrations" ? ` (${inp.registrations.toLocaleString()} registrations × ${inp.conversion}% conversion)` : ""}.</p>
          <div className="stats">
            <div className="stat"><div className="v">{(r.winRate * 100).toFixed(2)}%</div>
              <div className="k">base win rate<br />{inp.slots} slots ÷ {r.subs.toLocaleString()}</div></div>
            <div className="stat"><div className="v">{fmt$(r.ev)}</div>
              <div className="k">expected prize<br />{fmt$(inp.pool)} ÷ {r.subs.toLocaleString()}</div></div>
            <div className="stat"><div className="v">{fmt$(r.evHour)}</div>
              <div className="k">expected per hour<br />over {inp.hours}h of work</div></div>
          </div>
          <div className={`verdict ${r.level}`}><b>{r.title}</b><br />{r.reason}</div>
          <p className="hint" style={{ marginTop: 14 }}>
            This is the average entrant&apos;s expectation. Better-than-average work, a
            less crowded track, or a reusable artifact all move your personal number up;
            vacant-slot thresholds and “up to” pools move it down.
          </p>
        </div>
      </div>

      <section>
        <h2>Real cases, checked December 2026</h2>
        <p className="lead">Five opportunities screened in one night with exactly this math.
          One was entered, three were skipped, one was region-locked. Load any case into
          the calculator and re-run it with your own assumptions.</p>
        <div className="cases">
          {CASES.map((c) => {
            const e = evaluate(c);
            return (
              <article className="case" key={c.name}>
                <span className={`tag ${c.tagClass}`}>{c.tag}</span>
                <h3>{c.name}</h3>
                <p className="meta">{c.blurb}</p>
                <div className="nums">
                  <div><b>{(e.winRate * 100).toFixed(2)}%</b><span>win rate</span></div>
                  <div><b>{fmt$(e.ev)}</b><span>expected prize</span></div>
                  <div><b>{fmt$(e.evHour)}/h</b><span>expected hourly</span></div>
                </div>
                <p className="meta">{c.source}</p>
                <button className="ghost" onClick={() => { setInp({ ...c }); window.scrollTo({ top: 0, behavior: "smooth" }); }}>
                  Load in calculator
                </button>
              </article>
            );
          })}
        </div>
      </section>

      <section>
        <h2>Eligibility checklist</h2>
        <p className="lead">The math is worthless if you cannot enter or cannot get paid.
          Run these six checks before building — {checkedCount}/6 confirmed.</p>
        <div className="card">
          {CHECKS.map((c) => (
            <div className="check" key={c.id}>
              <input type="checkbox" checked={!!checks[c.id]} onChange={() => toggleCheck(c.id)}
                aria-label={c.t} />
              <div><div className="t">{c.t}</div><div className="d">{c.d}</div></div>
            </div>
          ))}
          {checkedCount < CHECKS.length
            ? <p className="err">{CHECKS.length - checkedCount} check(s) still open — each one can zero out the expected value.</p>
            : <p className="hint" style={{ marginTop: 12 }}>All checks confirmed. Now the denominator decides.</p>}
        </div>
      </section>

      <section>
        <h2>Comparison board</h2>
        <p className="lead">Saved opportunities, ranked by expected hourly return. Stored only in your browser.</p>
        {board.length === 0 ? (
          <div className="empty">Nothing saved yet — load a case above, tweak the assumptions, and save it here to compare.</div>
        ) : (
          <div className="card" style={{ overflowX: "auto" }}>
            <table>
              <thead><tr><th>Opportunity</th><th>Win rate</th><th>Expected prize</th><th>EV / hour</th><th>Verdict</th><th></th></tr></thead>
              <tbody>
                {board.map((s) => {
                  const e = evaluate(s);
                  return (
                    <tr key={s.id}>
                      <td>{s.name}</td>
                      <td>{(e.winRate * 100).toFixed(2)}%</td>
                      <td>{fmt$(e.ev)}</td>
                      <td>{fmt$(e.evHour)}</td>
                      <td>{e.level === "green" ? "✅ Enter" : e.level === "yellow" ? "⚠️ Reuse only" : "🛑 Skip"}</td>
                      <td><button className="ghost" onClick={() => remove(s.id)}>Remove</button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <footer>
        EdgeBoard was built for the AWS Amplify Your Ideas Competition (#commercial-potential)
        with the Amplify skill from the AWS Agent Toolkit, and deployed on the Amplify free
        tier. Case numbers were checked against public listings on 2026-12-25/26 and are
        labeled with their sources; conversion rates are scenarios, not measurements.
        Expected value is a screening tool, not a promise — it prices the average entrant,
        and your job is to not be average.
      </footer>
    </main>
  );
}
