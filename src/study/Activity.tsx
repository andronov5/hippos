import { useState, type ReactNode } from 'react';
import { Check, RotateCcw, ArrowDown, ArrowUp, FlaskConical, Download } from 'lucide-react';
import type { Lab } from './types';
import { Experiment } from './Experiments';

export function Result({ ok, children }: { ok: boolean; children: ReactNode }) {
  return (
    <div role="status" className={'study-result ' + (ok ? 'right' : 'retry')}>
      {children}
    </div>
  );
}
export function Choices({
  options,
  selected,
  toggle,
  label = 'Select an option',
}: {
  options: string[];
  selected: number[];
  toggle: (n: number) => void;
  label?: string;
}) {
  return (
    <div className="lab-choices" role="group" aria-label={label}>
      {options.map((v, k) => (
        <button key={k} aria-pressed={selected.includes(k)} onClick={() => toggle(k)}>
          {selected.includes(k) && <Check size={14} />}
          {v}
        </button>
      ))}
    </div>
  );
}
export function Range({
  label,
  value,
  min = 0,
  max,
  step = 1,
  set,
  display,
}: {
  label: string;
  value: number;
  min?: number;
  max: number;
  step?: number;
  set: (v: number) => void;
  display?: string;
}) {
  return (
    <label className="lab-range">
      <span>
        {label} <b>{display ?? value}</b>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => set(Number(e.target.value))}
      />
    </label>
  );
}
export function Stats({ pairs }: { pairs: (string | number)[][] }) {
  return (
    <div className="lab-stats" aria-live="polite">
      {pairs.map(([k, v]) => (
        <div key={k}>
          <span>{k}</span>
          <b>{v}</b>
        </div>
      ))}
    </div>
  );
}
function Select({ l }: { l: Lab }) {
  const [ids, set] = useState<number[]>([]),
    [show, check] = useState(false);
  const right = l.mode === 'check' ? l.options!.map((_, j) => j) : l.correct || [l.answer];
  const ok = ids.length === right.length && ids.every((k) => right.includes(k));
  return (
    <>
      {l.prompt && <p>{l.prompt}</p>}
      <Choices
        options={l.options!}
        selected={ids}
        toggle={(k) => {
          check(false);
          set(
            l.mode === 'choose' ? [k] : ids.includes(k) ? ids.filter((i) => i !== k) : [...ids, k],
          );
        }}
      />
      {l.mode === 'check' ? (
        <Result ok={ok}>
          {ids.length} of {right.length} checked
        </Result>
      ) : (
        <>
          <button className="study-button" disabled={!ids.length} onClick={() => check(true)}>
            Check answer
          </button>
          {show && (
            <Result ok={ok}>
              <strong>{ok ? 'That’s right. ' : 'Take another look. '}</strong>
              {l.why}
            </Result>
          )}
        </>
      )}
    </>
  );
}
function Inputs({ l }: { l: Lab }) {
  const fields = l.fields || l.rows?.map(([a, b]) => a + ' − ' + b) || [];
  const targets = l.targets || l.rows?.map(([a, b]) => +a - +b) || [];
  const [values, set] = useState(fields.map(() => '')),
    [show, check] = useState(false);
  const n = values.map((x) => Number(x.replace(/[$,%\s]/g, '')));
  const notes = l.mode === 'notes',
    ready = values.every(
      (s, i) => !!s.trim() && (notes || (/\d/.test(s) && Number.isFinite(n[i]))),
    );
  const approx = !!l.tolerance && l.tolerance > 1;
  return (
    <>
      {l.mode === 'residual' && <p>Residual = actual − predicted. Keep the sign.</p>}
      <div className="lab-fields">
        {fields.map((s, j) => {
          const change = (v: string) => {
            set(values.map((x, k) => (j === k ? v : x)));
            check(false);
          };
          const delta = Math.abs(n[j] - targets[j]),
            ok = delta <= (l.tolerance || 0) + 1e-7;
          return (
            <label key={j}>
              <span>{s}</span>
              {notes ? (
                <textarea value={values[j]} rows={2} onChange={(e) => change(e.target.value)} />
              ) : (
                <input
                  inputMode="decimal"
                  value={values[j]}
                  placeholder={approx ? 'Your estimate' : 'Your answer'}
                  onChange={(e) => change(e.target.value)}
                />
              )}
              {!notes && show && (
                <small className={ok ? 'correct' : ''}>
                  {l.config?.range
                    ? ok
                      ? 'Between the two nearby sales'
                      : 'Outside the two nearby sales'
                    : approx
                      ? 'Difference: $' + delta.toLocaleString('en-US')
                      : ok
                        ? 'Correct'
                        : 'Check the calculation'}
                </small>
              )}
            </label>
          );
        })}
      </div>
      {notes ? (
        <a
          className="study-download"
          href={
            'data:text/plain;charset=utf-8,' +
            encodeURIComponent(fields.map((x, i) => x + '\n' + values[i]).join('\n\n'))
          }
          download="my-notes.txt"
        >
          <Download size={15} />
          Save notes to device
        </a>
      ) : (
        <>
          <button className="study-button" disabled={!ready} onClick={() => check(true)}>
            {approx ? 'Compare prediction' : 'Check answers'}
          </button>
          {show && (
            <Result ok={n.every((v, j) => Math.abs(v - targets[j]) <= (l.tolerance || 0) + 1e-7)}>
              {l.notes ||
                (approx ? 'Actual values · ' : 'Answer · ') +
                  targets
                    .map((t) => (approx ? '$' : '') + Number(t.toFixed(2)).toLocaleString('en-US'))
                    .join(' / ')}
            </Result>
          )}
        </>
      )}
    </>
  );
}
function Match({ l }: { l: Lab }) {
  const fields = l.fields!,
    group = l.mode === 'groups',
    binary = l.mode === 'encode';
  const [opts, rename] = useState(l.options || ['Group 1', 'Group 2', 'Group 3']),
    [ids, assign] = useState(fields.map(() => -1)),
    [show, check] = useState(false);
  const ok = group ? new Set(ids).size === 3 : ids.every((i, k) => i === l.targets![k]);
  function choose(k: number, i: number) {
    check(false);
    assign(ids.map((n, j) => (k === j ? i : n)));
  }
  return (
    <>
      {group && (
        <div className="lab-names">
          {opts.map((s, k) => (
            <input
              key={k}
              aria-label={'Name of group ' + (k + 1)}
              value={s}
              maxLength={32}
              onChange={(e) => rename(opts.map((a, j) => (j === k ? e.target.value : a)))}
            />
          ))}
        </div>
      )}
      {binary && (
        <div className="lab-encode">
          <strong>Mode</strong>
          {opts.map((v) => (
            <span key={v}>{v}</span>
          ))}
        </div>
      )}
      {fields.map((f, k) =>
        binary ? (
          <div className="lab-encode" key={k}>
            <span>{f}</span>
            {opts.map((s, i) => (
              <button
                key={s}
                aria-label={f + ' → ' + s}
                aria-pressed={ids[k] === i}
                onClick={() => choose(k, i)}
              >
                {ids[k] === i ? 1 : 0}
              </button>
            ))}
          </div>
        ) : (
          <label className="lab-match" key={k}>
            {f}
            <select value={ids[k]} onChange={(e) => choose(k, +e.target.value)}>
              <option value="-1">Choose…</option>
              {opts.map((v, j) => (
                <option key={j} value={j}>
                  {v}
                </option>
              ))}
            </select>
          </label>
        ),
      )}
      <button
        className="study-button"
        disabled={ids.includes(-1) || opts.some((v) => !v.trim())}
        onClick={() => check(true)}
      >
        {group ? 'See my groups' : 'Check answers'}
      </button>
      {show && (
        <Result ok={ok}>
          {group
            ? ok
              ? opts.map((s, k) => (
                  <div key={k}>
                    {s} · {fields.filter((_, i) => ids[i] === k).join(', ')}
                  </div>
                ))
              : 'Use all three groups. You get to choose the pattern.'
            : ok
              ? 'All matches are correct.'
              : 'Try again for ' +
                fields.filter((_, i) => ids[i] !== l.targets![i]).join(', ') +
                '.'}
        </Result>
      )}
    </>
  );
}
function Order({ l }: { l: Lab }) {
  const [order, set] = useState(() =>
      l.options!.map((_, k) => (k + 2) % l.options!.length).reverse(),
    ),
    [show, check] = useState(false);
  const move = (k: number, d: number) => {
    let copy = [...order];
    copy.splice(k + d, 0, ...copy.splice(k, 1));
    set(copy);
    check(false);
  };
  const error = order.findIndex((i, k) => i !== k);
  return (
    <>
      {order.map((n, k) => (
        <div key={n} className="lab-order">
          <span>{k + 1}</span>
          <b>{l.options![n]}</b>
          <button
            disabled={!k}
            onClick={() => move(k, -1)}
            aria-label={'Move ' + l.options![n] + ' up'}
          >
            <ArrowUp size={15} />
          </button>
          <button
            disabled={k === order.length - 1}
            onClick={() => move(k, 1)}
            aria-label={'Move ' + l.options![n] + ' down'}
          >
            <ArrowDown size={15} />
          </button>
        </div>
      ))}
      <button className="study-button" onClick={() => check(true)}>
        Check order
      </button>
      {show && (
        <Result ok={error < 0}>
          {error < 0
            ? 'That’s the full workflow.'
            : 'Look at step ' + (error + 1) + '. Try “' + l.options![error] + '” here.'}
        </Result>
      )}
    </>
  );
}
function Widget({ l }: { l: Lab }) {
  switch (l.mode) {
    case 'choose':
    case 'select':
    case 'check':
      return <Select l={l} />;
    case 'estimate':
    case 'notes':
    case 'residual':
      return <Inputs l={l} />;
    case 'match':
    case 'encode':
    case 'groups':
      return <Match l={l} />;
    case 'order':
      return <Order l={l} />;
    default:
      return <Experiment lab={l} />;
  }
}
export function Activity({ lab, index }: { lab: Lab; index: number }) {
  const [version, set] = useState(0);
  return (
    <section id={'practice-' + index} aria-label={lab.title} className="study-lab">
      <div className="lab-eyebrow">
        <FlaskConical size={16} />
        Try it
        <button onClick={() => set((v) => v + 1)} aria-label={'Reset ' + lab.title}>
          <RotateCcw size={15} />
          Reset
        </button>
      </div>
      <h3>{lab.title}</h3>
      <Widget key={version} l={lab} />
    </section>
  );
}
