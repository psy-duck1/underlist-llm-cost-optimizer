import { useEffect, useState, type MouseEvent } from 'react';
import { calculateReport, money } from './engine';
import { priceChecked, models, providers } from './catalog';
import { type PageData, type SharedReport } from './api';
import { sampleLines } from './workload';
import { Worksheet } from './worksheet';
import { ReportView } from './report';

const sample = calculateReport(sampleLines);

const faq = [
  ['How accurate is this?', 'The estimate uses published API prices and the traffic, token counts, and timing you enter. Compare the baseline with your invoice and test model changes on your own traffic before changing production.'],
  ['Is my data stored?', 'Your draft stays in this browser. A public report shows model choices, volumes and estimated savings. Email and optional contact details are stored separately. If you use plain-English intake, your description goes to the intake model. Keep customer content and secrets out of the description.'],
  ['Where do I find my token counts?', 'Start with the usage dashboard or export from your model provider. Divide monthly input tokens and output tokens by request count to get the two per-request averages.'],
  ['How do you choose a cheaper model?', 'Underlist filters by task, quality tier, and token limits, then compares costs. Tiers use public evidence and judgment. Test accuracy and latency on representative examples first.'],
  ['What if my bill is already efficient?', 'The report can show little or no savings. If the change is too small to justify a switch, keep your setup or sign up to hear when prices drop for your stack.'],
];

function Brand() {
  return <a className="brand" href="/" aria-label="Underlist home"><span className="brand-mark" aria-hidden="true"><i /><i /><i /></span>underlist<span>.</span></a>;
}

function Header({ report }: { report: boolean }) {
  return <header className="site-header"><div className="header-inner section-shell">
    <Brand />
    <nav aria-label="Main navigation">
      <a href={report ? '/#methodology' : '#methodology'}>Methodology</a>
      <a href={report ? '/#faq' : '#faq'}>FAQ</a>
      <a className="nav-cta" href={report ? '/#calculator' : '#calculator'}>Calculator</a>
    </nav>
  </div></header>;
}

function Statement() {
  const fraction = sample.currentSpend > 0 ? sample.optimizedSpend / sample.currentSpend : 0;
  return (
    <div className="statement-art">
      <div className="statement">
        <div className="statement-top"><span className="mono"><span className="receipt-mark" aria-hidden="true">▤</span> SAMPLE WORKLOAD</span><span className="mono">USD / MO</span></div>
        <div className="statement-name">Support &amp; ticket tagging</div>
        <div className="statement-line"><span>Current spend</span><strong>{money(sample.currentSpend)}</strong></div>
        <div className="statement-track"><i /></div>
        <div className="statement-line optimized"><span>Optimised spend</span><strong>{money(sample.optimizedSpend)}</strong></div>
        <div className="statement-track"><i style={{ width: `${fraction * 100}%` }} /></div>
        <div className="statement-foot"><div><span>Annual savings</span><strong>{money(sample.annualSavings)}</strong></div><span className="statement-delta mono">−{Math.round((1 - fraction) * 100)}%</span></div>
      </div>
      <span className="art-caption mono">ILLUSTRATIVE ESTIMATE</span>
    </div>
  );
}

function Landing({ intake, onReport, initialSample }: {
  intake: boolean; onReport: (report: SharedReport) => void; initialSample: boolean;
}) {
  function trySample(event: MouseEvent<HTMLAnchorElement>) {
    event.preventDefault();
    window.dispatchEvent(new Event('underlist-sample'));
  }
  return <main id="main">
    <section className="hero section-shell" aria-labelledby="hero-title">
      <div className="hero-copy">
        <p className="eyebrow"><span className="accent-rule" /> LLM cost optimizer</p>
        <h1 id="hero-title">Your LLM bill has<br className="desktop-break" /> room to shrink<span className="accent">.</span></h1>
        <p className="hero-desc">See what you spend on models today, where you can cut costs, and what each change would save.</p>
        <div className="hero-actions">
          <a className="button primary" href="#calculator">Estimate my savings</a>
          <a className="secondary-link" href="#calculator" onClick={trySample}>Try a sample workload</a>
        </div>
        <p className="hero-note"><span aria-hidden="true">✓</span> Free to use <span className="note-dot" aria-hidden="true">·</span> No account required</p>
      </div>
      <Statement />
    </section>
    <div className="coverage">
      <div className="section-shell coverage-inner">
        <span className="eyebrow">Pricing coverage</span>
        {Object.entries(providers).map(([id, name]) => <span className={`provider-label ${id}`} key={id}>{name}</span>)}
      </div>
    </div>
    <Worksheet intake={intake} onReport={onReport} initialSample={initialSample} />
    <section id="methodology" className="methodology section-shell">
      <div className="section-heading"><div>
        <p className="eyebrow"><span className="accent-rule" /> Methodology</p>
        <h2>How the estimate works<span className="accent">.</span></h2>
        <p>USD API rates checked {priceChecked}.</p>
      </div></div>
      <div className="method-grid">
        <div><h3>Compare eligible models</h3><p>Task tiers and token limits constrain the options. For eligible workloads, the calculator also tests a 30% easy-request routing split.</p></div>
        <div><h3>Price traffic separately</h3><p>Deferrable traffic uses batch pricing where offered. The cache estimate assumes 80% hits and uses combined rates where the provider publishes them.</p></div>
        <div><h3>Check the trade-off</h3><p>Read the price and tier sources in your report, then test a shortlist on your own traffic before switching.</p></div>
      </div>
      <details className="source-details"><summary>Official pricing pages</summary>
        <ul>{Object.entries(providers).map(([id, name]) => <li key={id}>
          <a href={models.find(model => model.provider === id)?.source} target="_blank" rel="noreferrer">{name}</a>
        </li>)}</ul>
      </details>
    </section>
    <section id="faq" className="faq section-shell" aria-labelledby="faq-title">
      <h2 id="faq-title">Questions about the estimate<span className="accent">.</span></h2>
      <div>{faq.map(([question, answer]) => <details key={question}><summary>{question}</summary><p>{answer}</p></details>)}</div>
    </section>
  </main>;
}

export function App({ initial, initialSample = false }: { initial: PageData; initialSample?: boolean }) {
  const [record, setRecord] = useState(initial.report);
  const [sampleOnMount, setSampleOnMount] = useState(initialSample);
  const [missing, setMissing] = useState(initial.missing);

  const reportPath = record ? `/r/${record.id}` : null;
  useEffect(() => {
    function navigate() {
      if (location.pathname === '/') {
        setRecord(undefined);
        setMissing(false);
        document.title = 'Underlist | LLM cost optimizer';
      } else if (location.pathname !== reportPath) {
        location.reload();
      }
    }
    window.addEventListener('popstate', navigate);
    return () => window.removeEventListener('popstate', navigate);
  }, [reportPath]);

  function openReport(report: SharedReport) {
    history.pushState(null, '', `/r/${report.id}`);
    setRecord(report);
    setSampleOnMount(false);
    document.title = `Save ${money(report.report.annualSavings)}/year | Underlist`;
  }

  return <>
    <a className="skip-link" href="#main">Skip to content</a>
    <Header report={Boolean(record || missing)} />
    {missing ? <main id="main" className="section-shell missing"><h1>Report not found<span className="accent">.</span></h1><p>Check the link or create a new estimate.</p><a className="button primary" href="/#calculator">Open calculator</a></main>
      : record ? <ReportView key={record.id} record={record} config={initial} /> : <Landing intake={initial.intake} onReport={openReport} initialSample={sampleOnMount} />}
    <footer className="site-footer"><div className="section-shell footer-inner">
      <Brand /><p>Built for the Meterline assignment.</p>
      <a href="/#faq">Privacy &amp; FAQ</a>
    </div></footer>
  </>;
}
