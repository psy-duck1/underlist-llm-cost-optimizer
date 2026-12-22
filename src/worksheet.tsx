import { useEffect, useRef, useState, type FormEvent } from 'react';
import { models, providers } from './catalog';
import { errorText, post, type SharedReport } from './api';
import {
  DESCRIPTION_LIMIT, MAX_LINES, fieldLabels, limits, qualities, qualityLabels, sampleLines,
  taskLabels, tasks, workloadProblem, type Field, type Workload,
} from './workload';

type Provider = keyof typeof providers;
type NumericField = 'requests' | 'input' | 'output' | 'prefix' | 'batch';
type Draft = Omit<Workload, NumericField> & Record<NumericField, string>;
interface Row { key: string; draft: Draft; inferred: Field[] }

const draftKey = 'underlist.worksheet.v1';
const providerList = Object.entries(providers) as [Provider, string][];
const numericFields = ['requests', 'input', 'output', 'prefix', 'batch'] as const;
const sampleDescription = 'We run a support bot on GPT-6.2 Sol for about 82,000 chats monthly. It must stay frontier-quality. It averages 3,200 input and 520 output tokens, with a 55% repeated prefix. A nightly job on Claude Sonnet 5.6 tags 300,000 tickets per month.';

function newRow(model = models[0].id): Row {
  return {
    key: crypto.randomUUID(),
    inferred: [],
    draft: { model, task: 'chat', quality: 'balanced', requests: '', input: '', output: '', prefix: '0', batch: '0' },
  };
}

function rowFromLine(line: Workload, inferred: Field[] = []): Row {
  return {
    key: crypto.randomUUID(),
    inferred,
    draft: {
      ...line,
      requests: String(line.requests), input: String(line.input), output: String(line.output),
      prefix: String(line.prefix), batch: String(line.batch),
    },
  };
}

function loadDraft(): Row[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(draftKey) ?? 'null');
    if (Array.isArray(parsed) && parsed.length > 0 && parsed.length <= MAX_LINES && parsed.every(row =>
      row && typeof row.key === 'string' && Array.isArray(row.inferred) &&
      row.inferred.every((field: string) => Object.hasOwn(fieldLabels, field)) &&
      row.draft && typeof row.draft.model === 'string' &&
      tasks.includes(row.draft.task) && qualities.includes(row.draft.quality) &&
      numericFields.every(field => typeof row.draft[field] === 'string')
    )) {
      return parsed.map(row => ({
        ...row,
        draft: { ...row.draft, model: models.some(model => model.id === row.draft.model) ? row.draft.model : '' },
      }));
    }
  } catch {
    // A fresh worksheet is still available if the browser blocks local storage.
  }
  return [newRow()];
}

function FieldLabel({ field, inferred }: { field: Field; inferred: Field[] }) {
  return <span className="field-label">{fieldLabels[field]}{inferred.includes(field) && <span className="inferred">Inferred</span>}</span>;
}

function WorkloadRow({ row, index, canRemove, onRemove, onChange }: {
  row: Row; index: number; canRemove: boolean; onRemove: () => void;
  onChange: <K extends Field>(field: K, value: Draft[K]) => void;
}) {
  const { draft, inferred } = row;
  const provider = models.find(model => model.id === draft.model)?.provider ?? providerList[0][0];
  const numberInput = (field: NumericField, max: number, min: number, hint?: string) => (
    <label>
      <FieldLabel field={field} inferred={inferred} />
      <span className={hint ? 'input-unit' : undefined}>
        <input type="number" required min={min} max={max} step={hint ? 'any' : '1'} inputMode={hint ? 'decimal' : 'numeric'}
          placeholder={field === 'requests' ? '50,000' : field === 'input' ? '1,200' : '250'}
          value={draft[field]} onChange={event => onChange(field, event.target.value)} />
        {hint && <span aria-hidden="true">{hint}</span>}
      </span>
    </label>
  );

  return (
    <fieldset className="workload-fields">
      <legend><span className="line-number">{String(index + 1).padStart(2, '0')}</span> Workload {index + 1}</legend>
      {canRemove && <button className="text-button remove-line" type="button" onClick={onRemove} aria-label={`Remove workload ${index + 1}`}>Remove</button>}
      <div className="form-grid pair">
        <label>
          <span className="field-label">Provider</span>
          <select value={provider} onChange={event => {
            const first = models.find(model => model.provider === event.target.value);
            if (first) onChange('model', first.id);
          }}>{providerList.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select>
        </label>
        <label>
          <FieldLabel field="model" inferred={inferred} />
          <select required value={draft.model} onChange={event => onChange('model', event.target.value)}>
            {draft.model === '' && <option value="">Choose a model</option>}
            {models.filter(model => model.provider === provider).map(model => <option key={model.id} value={model.id}>{model.name}</option>)}
          </select>
        </label>
      </div>
      <div className="form-grid thirds">
        {numberInput('requests', limits.requests, 1)}
        {numberInput('input', limits.input, 1)}
        {numberInput('output', limits.output, 0)}
      </div>
      <div className="form-grid pair">
        <label>
          <FieldLabel field="task" inferred={inferred} />
          <select value={draft.task} onChange={event => onChange('task', event.target.value as Draft['task'])}>
            {tasks.map(task => <option key={task} value={task}>{taskLabels[task]}</option>)}
          </select>
        </label>
        <label>
          <FieldLabel field="quality" inferred={inferred} />
          <select value={draft.quality} onChange={event => onChange('quality', event.target.value as Draft['quality'])}>
            {qualities.map(quality => <option key={quality} value={quality}>{qualityLabels[quality]}</option>)}
          </select>
        </label>
      </div>
      <div className="form-grid pair traffic">
        {numberInput('prefix', 100, 0, '%')}
        {numberInput('batch', 100, 0, '%')}
      </div>
      <p className="field-note">Use the share of input tokens that repeat and the share of requests that can run offline.</p>
    </fieldset>
  );
}

const sampleLoaded = 'Sample loaded. Review the two workloads or calculate the report.';

export function Worksheet({ intake, onReport, initialSample }: {
  intake: boolean; onReport: (report: SharedReport) => void; initialSample: boolean;
}) {
  const [rows, setRows] = useState(() => initialSample ? sampleLines.map(line => rowFromLine(line)) : loadDraft());
  const [mode, setMode] = useState<'manual' | 'ai'>('manual');
  const [description, setDescription] = useState('');
  const [notice, setNotice] = useState(initialSample ? sampleLoaded : '');
  const [issue, setIssue] = useState('');
  const [pending, setPending] = useState<'estimate' | 'intake' | null>(null);
  const [sample, setSample] = useState(initialSample);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    try { localStorage.setItem(draftKey, JSON.stringify(rows)); } catch { /* Draft storage is optional. */ }
  }, [rows]);

  function openSample() {
    setRows(sampleLines.map(line => rowFromLine(line)));
    setMode('manual');
    setSample(true);
    setIssue('');
    setNotice(sampleLoaded);
    document.getElementById('calculator')?.scrollIntoView({ block: 'start' });
  }

  useEffect(() => {
    window.addEventListener('underlist-sample', openSample);
    return () => window.removeEventListener('underlist-sample', openSample);
  }, []);

  function updateRow<K extends Field>(key: string, field: K, value: Draft[K]) {
    setRows(previous => previous.map(row => row.key === key
      ? { ...row, draft: { ...row.draft, [field]: value }, inferred: row.inferred.filter(item => item !== field) }
      : row));
    setSample(false);
    setIssue('');
  }

  async function parseDescription(event: FormEvent) {
    event.preventDefault();
    setPending('intake');
    setIssue('');
    setNotice('');
    try {
      const { lines } = await post<{ lines: (Workload & { inferred: Field[] })[] }>('/api/intake', { description });
      setRows(lines.map(({ inferred, ...line }) => rowFromLine(line, inferred)));
      setSample(false);
      setNotice('Review the extracted workloads. Inferred values are estimates and can be edited.');
      setMode('manual');
    } catch (error) {
      setIssue(`${errorText(error)} Continue with the manual worksheet below.`);
      setMode('manual');
    } finally {
      setPending(null);
      requestAnimationFrame(() => formRef.current?.focus());
    }
  }

  async function calculate(event: FormEvent) {
    event.preventDefault();
    setIssue('');
    const lines = rows.map(({ draft }) => ({
      ...draft,
      requests: Number(draft.requests), input: Number(draft.input), output: Number(draft.output),
      prefix: Number(draft.prefix), batch: Number(draft.batch),
    }));
    for (const [index, line] of lines.entries()) {
      const invalid = workloadProblem(line);
      if (invalid) {
        setIssue(`Workload ${index + 1}. ${invalid.message}`);
        return;
      }
    }
    setPending('estimate');
    try {
      onReport(await post<SharedReport>('/api/reports', { lines }));
    } catch (error) {
      setIssue(errorText(error));
    } finally {
      setPending(null);
    }
  }

  return (
    <section id="calculator" className="calculator section-shell" aria-labelledby="calculator-title">
      <div className="section-heading">
        <div>
          <p className="eyebrow"><span className="accent-rule" /> The calculator</p>
          <h2 id="calculator-title">Build your estimate<span className="accent">.</span></h2>
          <p>Add a line for each model or job you pay for.</p>
        </div>
        <button className="text-button sample-inline" type="button" onClick={openSample} disabled={pending !== null}><span aria-hidden="true">▤</span> Load sample data</button>
      </div>
      <div className="worksheet-layout">
        <div className="workbench">
          <div className="entry-modes" role="group" aria-label="Workload entry method">
            <button aria-pressed={mode === 'manual'} type="button" onClick={() => setMode('manual')} disabled={pending !== null}>Manual entry</button>
            <button aria-pressed={mode === 'ai'} type="button" onClick={() => setMode('ai')} disabled={pending !== null}><span aria-hidden="true">✦</span> Plain English</button>
          </div>
          {notice && <p className="notice" role="status">{notice}</p>}
          {issue && <p className="error" role="alert">{issue}</p>}
          {mode === 'manual' ? (
            <form ref={formRef} tabIndex={-1} onSubmit={calculate} aria-label="Workload worksheet">
              {rows.map((row, index) => <WorkloadRow key={row.key} row={row} index={index} canRemove={rows.length > 1}
                onRemove={() => { setRows(previous => previous.filter(item => item.key !== row.key)); setSample(false); }}
                onChange={(field, value) => updateRow(row.key, field, value)} />)}
              <div className="form-actions">
                <button className="button outline" type="button" disabled={rows.length >= MAX_LINES || pending !== null}
                  onClick={() => { setRows(previous => [...previous, newRow()]); setSample(false); }}><span aria-hidden="true">+</span> Add workload</button>
                <button className="button primary" type="submit" disabled={pending !== null}>
                  {pending === 'estimate' ? 'Calculating…' : sample ? 'View sample report' : 'Calculate savings'}
                </button>
              </div>
              <p className="visibility-note">Calculating creates a public link containing these figures.</p>
            </form>
          ) : (
            <form className="description-form" onSubmit={parseDescription}>
              <label>
                <span className="field-label">Describe your workload</span>
                <textarea value={description} onChange={event => setDescription(event.target.value)}
                  maxLength={DESCRIPTION_LIMIT} minLength={12} disabled={pending !== null}
                  placeholder="We run a support bot on GPT-6.3 Astra, about 40,000 chats a month, plus a nightly ticket tagging job." required rows={6} />
              </label>
              <div className="description-meta">
                <button type="button" className="text-button" onClick={() => setDescription(sampleDescription)} disabled={pending !== null}>Use an example</button>
                <span className="mono">{description.length.toLocaleString()} / {DESCRIPTION_LIMIT.toLocaleString()}</span>
              </div>
              {intake ? <p className="field-note">Your description is sent to the intake model. You’ll review every field before calculating.</p>
                : <p className="notice">AI intake is unavailable in this deployment. You can still calculate a report using manual entry.</p>}
              <div className="form-actions">
                <button className="button outline" type="button" onClick={() => setMode('manual')} disabled={pending !== null}>Use manual entry</button>
                <button className="button primary" type="submit" disabled={!intake || pending !== null}>
                  {pending === 'intake' ? 'Reading workload…' : 'Extract workloads'}
                </button>
              </div>
            </form>
          )}
        </div>
        <aside className="worksheet-aside">
          <div className="guide">
            <h3>Have your usage handy?</h3>
            <p>Open your provider’s usage dashboard. Divide the month’s token totals by the request count to get your two averages.</p>
            <div className="guide-calc mono"><span>Monthly tokens ÷ requests</span><span>= tokens per request</span></div>
          </div>
          <div className="guide quiet">
            <h3>What goes into the math</h3>
            <ul>
              <li>Published prices per million tokens</li>
              <li>Model fit for each task and quality level</li>
              <li>Cache and batch eligibility</li>
            </ul>
            <a href="#methodology">Read the methodology</a>
          </div>
        </aside>
      </div>
    </section>
  );
}
