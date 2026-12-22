import { useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import { providers } from './catalog';
import { errorText, post, type PageData, type SharedReport } from './api';
import { leverKeys, leverLabels, money, ROUTE_SHARE, type Report } from './engine';
import { taskLabels } from './workload';

const number = new Intl.NumberFormat('en-US');
const usd = (amount: number) => money(amount, amount < 100 ? 2 : 0);
const quality = ['Small', 'Capable', 'Frontier'];
const spendBands = ['Under $100', '$100–$499', '$500–$999', '$1,000–$4,999', '$5,000–$19,999', '$20,000 or more'];

function SavingsChart({ report }: { report: Report }) {
  const max = Math.max(...leverKeys.map(key => report.savings[key]), 1);
  return (
    <section className="result-panel savings-panel" aria-labelledby="levers-title">
      <h2 id="levers-title">Where the savings come from</h2>
      <p>Each bar shows its monthly contribution.</p>
      <div className="lever-chart">
        {leverKeys.map(key => (
          <div className="lever-row" key={key}>
            <span>{leverLabels[key]}</span>
            <div className="chart-track" aria-hidden="true"><div className={`chart-bar ${key}`} style={{ width: `${report.savings[key] / max * 100}%` }} /></div>
            <strong className="mono">{report.savings[key] ? usd(report.savings[key]) : '$0'}</strong>
          </div>
        ))}
      </div>
      <details className="assumptions">
        <summary>Order and assumptions</summary>
        <ol>
          <li>Compare keeping the current model, switching the whole line, or routing {ROUTE_SHARE * 100}% of eligible low-risk work to a small model. A switch and routing are alternatives. The 30% split is a pilot assumption for workloads with a mix of simple and complex requests.</li>
          <li>Apply batch prices to traffic that can wait, where the provider publishes a batch rate.</li>
          <li>Price the repeated prefix at cache rates, assuming 80% hits and 20% writes or misses. For providers that publish both rates together, cache savings on batch traffic use the discounted price.</li>
        </ol>
        <p>Today’s cost uses public on-demand rates. Compare it with your invoice if your bill already includes negotiated rates, caching, or batch. Prices are in USD.</p>
      </details>
    </section>
  );
}

type Purpose = 'report' | 'alert' | 'call';

function LeadForm({ record, config, purpose, setPurpose }: {
  record: SharedReport; config: PageData; purpose: Purpose; setPurpose: (purpose: Purpose) => void;
}) {
  const low = record.report.monthlySavings < 50;
  const high = record.report.monthlySavings > 1000;
  const [status, setStatus] = useState<{ text: string; error?: boolean }>();
  const [pending, setPending] = useState(false);
  const heading = purpose === 'call' ? 'Request a Meterline call' : purpose === 'alert' ? 'Get price-drop updates' : 'Keep a copy of this report';
  const submitLabel = purpose === 'call' ? 'Request a call' : purpose === 'alert' ? 'Sign up for updates' : config.email ? 'Email my report' : 'Save my report';

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus(undefined);
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    setPending(true);
    try {
      const result = await post<{ message: string }>('/api/leads', { ...fields, reportId: record.id, purpose });
      setStatus({ text: result.message });
    } catch (error) {
      setStatus({ text: errorText(error), error: true });
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="result-panel lead-panel" aria-labelledby="lead-title">
      <div>
        <p className="eyebrow"><span className="accent-rule" /> Save your report</p>
        <h2 id="lead-title">{heading}</h2>
        <p>{purpose === 'alert' ? 'Leave your email to hear when prices drop for models in this report.'
          : purpose === 'call' ? 'Leave your details if you’d like to discuss this workload and committed-use pricing.'
          : 'Save your email with the report so you can come back to it later.'}</p>
        {!config.email && <p className="field-note">Email delivery is unavailable here. Your public report link is ready to copy.</p>}
        {low && <button className="text-button alternate-purpose" type="button" disabled={pending}
          onClick={() => { setPurpose(purpose === 'alert' ? 'report' : 'alert'); setStatus(undefined); }}>
          {purpose === 'alert' ? 'Only save this report' : 'Sign up for price-drop updates'}
        </button>}
        {high && <button className="text-button alternate-purpose" type="button" disabled={pending}
          onClick={() => { setPurpose(purpose === 'call' ? 'report' : 'call'); setStatus(undefined); }}>
          {purpose === 'call' ? 'Only save this report' : 'Request a call instead'}
        </button>}
      </div>
      <form id="report-lead" onSubmit={submit}>
        <label><span className="field-label">Email</span><input name="email" type="email" autoComplete="email" required maxLength={254} placeholder="you@company.com" /></label>
        <details className="lead-details">
          <summary>More details <span className="field-note">(optional)</span></summary>
          <div className="form-grid pair">
            <label><span className="field-label">Company</span><input name="company" autoComplete="organization" maxLength={100} /></label>
            <label><span className="field-label">Role</span><input name="role" autoComplete="organization-title" maxLength={100} /></label>
          </div>
          <label><span className="field-label">Monthly LLM spend</span>
            <select name="spend"><option value="">Select band</option>{spendBands.map(band => <option key={band}>{band}</option>)}</select>
          </label>
        </details>
        <div className="honeypot" aria-hidden="true"><label>Leave this blank<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
        <p className="field-note">Your contact details are stored separately from the public report.</p>
        <button type="submit" className="button primary" disabled={pending}>{pending ? 'Saving…' : submitLabel}</button>
        {status && <p className={status.error ? 'error' : 'notice'} role={status.error ? 'alert' : 'status'}>{status.text}</p>}
      </form>
    </section>
  );
}

export function ReportView({ record, config }: { record: SharedReport; config: PageData }) {
  const { report } = record;
  const rate = report.currentSpend ? report.monthlySavings / report.currentSpend : 0;
  const [purpose, setPurpose] = useState<Purpose>(report.monthlySavings < 50 ? 'alert' : 'report');
  const [copied, setCopied] = useState(false);
  const [showLink, setShowLink] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const url = `${location.origin}/r/${record.id}`;

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    titleRef.current?.focus({ preventScroll: true });
  }, []);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      setShowLink(true);
      requestAnimationFrame(() => inputRef.current?.select());
    }
  }

  return (
    <main id="main" className="report-page section-shell">
      <div className="report-head">
        <div>
          <a className="back-link" href="/#calculator">‹ Back to worksheet</a>
          <h1 ref={titleRef} tabIndex={-1}>Your cost report<span className="accent">.</span></h1>
          <p>{report.lines.length} {report.lines.length === 1 ? 'workload' : 'workloads'} <span aria-hidden="true">·</span> USD <span aria-hidden="true">·</span> Prices checked {report.priceChecked}</p>
        </div>
        <div className="share-controls">
          <button type="button" className="button outline" onClick={copyLink}>{copied ? 'Link copied' : 'Copy public link'}</button>
          {copied && <span className="sr-only" role="status">Public report link copied.</span>}
          {showLink && <label><span className="sr-only">Public report link</span><input ref={inputRef} value={url} readOnly /></label>}
        </div>
      </div>
      <section className="report-totals" aria-label="Headline estimates">
        <div><span>Current monthly spend</span><strong>{usd(report.currentSpend)}</strong></div>
        <div><span>Optimised monthly spend</span><strong>{usd(report.optimizedSpend)}</strong></div>
        <div className="highlight-total"><span>Estimated annual savings</span><strong>{usd(report.annualSavings)}</strong><small>{Math.round(rate * 100)}% lower monthly spend</small></div>
      </section>
      <div className="report-grid">
        <SavingsChart report={report} />
        <aside className={`result-panel opportunity ${report.monthlySavings > 1000 ? 'strong' : ''}`}>
          {report.monthlySavings < 50 ? <>
            <h2>{report.monthlySavings < 0.005 ? 'Your setup looks efficient.' : 'The change is small.'}</h2>
            <p>Under this workload and quality requirement, estimated savings are under $50 per month. Check if a switch is worth the evaluation effort.</p>
            <a href="#report-lead" onClick={() => setPurpose('alert')}>Tell me when prices drop</a>
          </> : <>
            <p className="eyebrow">Meterline · Committed capacity</p>
            <h2>{report.monthlySavings > 1000 ? 'A workload worth reviewing.' : 'A closer look at committed use.'}</h2>
            <p>An illustrative 20% discount on the remaining estimated bill would save <strong>{usd(report.commitmentSavings)} more per month</strong>, for a total spend of {usd(report.committedSpend)}.</p>
            {report.monthlySavings > 1000 && (config.bookingUrl
              ? <a href={config.bookingUrl} target="_blank" rel="noreferrer">Book a Meterline call</a>
              : <a href="#report-lead" onClick={() => setPurpose('call')}>Leave your email for a call</a>)}
            <p className="field-note">Shown separately from the headline estimate.</p>
          </>}
        </aside>
      </div>
      <section className="report-ledger" aria-labelledby="ledger-title">
        <div className="section-heading"><div><h2 id="ledger-title">Workload breakdown</h2><p>What changes on each line and what you’d save.</p></div></div>
        {report.lines.map((entry, index) => (
          <article className="result-panel line-panel" key={index}>
            <header className="line-head">
              <div>
                <p className="eyebrow">{`Workload ${index + 1}`}</p>
                <h3>{taskLabels[entry.line.task]}</h3>
                <p className="field-note">{number.format(entry.line.requests)} requests/mo <span aria-hidden="true">·</span> {number.format(entry.line.input)} input / {number.format(entry.line.output)} output tokens <span aria-hidden="true">·</span> {entry.line.prefix}% repeated / {entry.line.batch}% deferrable</p>
              </div>
              <strong className="line-saving">{usd(entry.currentSpend - entry.optimizedSpend)} <small>saved / mo</small></strong>
            </header>
            <div className="line-change">
              <div><span>Today</span><strong>{entry.current.name}</strong><span>{usd(entry.currentSpend)} / mo</span></div>
              <div><span>Estimated</span><strong>{entry.routed ? `${entry.recommended.name} + ${entry.routed.name}` : entry.recommended.name}</strong><span>{usd(entry.optimizedSpend)} / mo</span></div>
            </div>
            <p className="line-reason">{entry.reason}</p>
            {entry.belowFloor && <p className="notice">The current model falls below your requested quality tier. Test a qualifying option before deciding to keep it.</p>}
            <details className="options" open={index === 0}>
              <summary>{entry.options.length ? `Compare ${entry.options.length} qualifying ${entry.options.length === 1 ? 'model' : 'models'}` : 'Model comparison'}</summary>
              {entry.options.length ? <div className="option-list">
                {entry.options.map(option => <div className="option" key={option.id}>
                  <div><strong>{option.name}</strong><span>{providers[option.provider]} <span aria-hidden="true">·</span> Tier {option.tier} {quality[option.tier - 1]}</span></div>
                  <div className="option-rate"><strong>{usd(option.total)} / mo</strong><span>{money(option.input, 2)} input / {money(option.output, 2)} output per 1M</span></div>
                  <p>{option.tradeoff} <a href={option.evidence} target="_blank" rel="noreferrer">Tier source</a> <a href={option.source} target="_blank" rel="noreferrer">Pricing</a></p>
                </div>)}
              </div> : <p>No catalogue model fits both this token budget and the requested quality tier.</p>}
            </details>
          </article>
        ))}
      </section>
      <LeadForm record={record} config={config} purpose={purpose} setPurpose={setPurpose} />
    </main>
  );
}
