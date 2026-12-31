import { useEffect, useState } from 'react';
import { Choices, Range, Stats, Result } from './Activity';
import { Complexity, Line, Noise, Pipeline, Scaling, Sigmoid } from './Plots';
import type { Lab } from './types';
const seq = (n: number) => Array.from({ length: n }, (_, i) => i);
const percent = (a: number, b: number) =>
  b ? ((100 * a) / b).toFixed(1).replace(/\.0$/, '') + '%' : '—';
type Flick = { speed: number; distance: number; guess?: number; yes?: boolean };
function Coin({ lab: l }: { lab: Lab }) {
  const [speed, S] = useState(0),
    [log, L] = useState<Flick[]>([]),
    [x, X] = useState(0),
    [guess, G] = useState(''),
    [yes, Y] = useState(-1),
    [shot, fire] = useState<Flick | null>(null);
  const [distances, [line, max]] = l.values!,
    practice = log.length < 6,
    finished = log.length === 11;
  useEffect(() => {
    if (!shot) return;
    const begin = performance.now(),
      duration = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 0
        : 450 + shot.distance * 11;
    let frame = 0;
    function step(now: number) {
      if (!shot) return;
      const k = duration ? Math.min(1, Math.max(0, (now - begin) / duration)) : 1;
      X(shot.distance * k * (2 - k));
      if (k < 1) frame = requestAnimationFrame(step);
      else {
        L((old) => [...old, shot]);
        fire(null);
        G('');
        Y(-1);
      }
    }
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [shot]);
  function flick() {
    const distance =
      Math.round((distances[speed] + (Math.random() + Math.random() - 1) * 8) * 10) / 10;
    X(0);
    fire({ distance, speed, ...(practice ? {} : { guess: Number(guess), yes: Boolean(yes) }) });
  }
  const scored = log.slice(6);
  return (
    <>
      <p>
        {finished
          ? 'Compare the two kinds of error.'
          : practice
            ? 'Collect six examples. Try different strengths.'
            : 'Predict the next five flicks, one at a time.'}
      </p>
      <div className="lab-track">
        <div className="lab-rail">
          <div className="lab-finish" style={{ left: (100 * line) / max + '%' }}>
            <small>{line} cm</small>
          </div>
          <div
            className="lab-coin"
            style={{
              left: (100 * x) / max + '%',
              transform: 'translate(-50%,-50%) rotate(' + x * 11 + 'deg)',
            }}
          >
            1
          </div>
          {seq(6).map((i) => (
            <span style={{ left: (100 * i * 10) / max + '%' }} key={i}>
              {i * 10}
            </span>
          ))}
        </div>
      </div>
      {!finished && (
        <fieldset disabled={!!shot} className="lab-flick">
          <Choices label="Flick strength" selected={[speed]} toggle={S} options={l.names!} />
          {!practice && (
            <>
              <label>
                Distance (cm)
                <input
                  inputMode="decimal"
                  type="number"
                  value={guess}
                  min="0"
                  max={max}
                  step="0.1"
                  onChange={(e) => G(e.target.value)}
                />
              </label>
              <Choices
                label="Will it reach the line?"
                options={['Stops short', 'Reaches the line']}
                selected={[yes]}
                toggle={Y}
              />
            </>
          )}
          <button
            className="study-button"
            onClick={flick}
            disabled={
              !!shot ||
              (!practice &&
                (yes < 0 ||
                  !guess.trim() ||
                  Number(guess) < 0 ||
                  !isFinite(Number(guess)) ||
                  Number(guess) > max))
            }
          >
            {shot
              ? 'Sliding…'
              : practice
                ? 'Flick ' + (log.length + 1) + ' of 6'
                : 'Predict & flick ' + (log.length - 5) + ' of 5'}
          </button>
        </fieldset>
      )}
      <div aria-live="polite">
        {!!scored.length && (
          <Stats
            pairs={[
              [
                'Distance MAE',
                (
                  scored.reduce((s, f) => s + Math.abs(f.distance - f.guess!), 0) / scored.length
                ).toFixed(1) + ' cm',
              ],
              [
                'Correct calls',
                scored.filter((f) => f.yes === f.distance >= line).length + ' / ' + scored.length,
              ],
            ]}
          />
        )}
      </div>
      {log.length > 0 && (
        <div className="study-scroll">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Strength</th>
                <th>Guess</th>
                <th>Actual</th>
                <th>Reached?</th>
              </tr>
            </thead>
            <tbody>
              {log.map(({ distance, speed, guess, yes }, i) => (
                <tr key={i}>
                  <td>{i + 1}</td>
                  <td>{l.names![speed]}</td>
                  <td>{guess !== undefined ? guess + ' cm · ' + (yes ? 'yes' : 'no') : '—'}</td>
                  <td>{distance.toFixed(1)} cm</td>
                  <td>{distance >= line ? 'Yes' : 'No'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
function Split({ lab }: { lab: Lab }) {
  const [test, T] = useState<number[]>([]),
    [reveal, R] = useState(false);
  const data = lab.values!;
  return (
    <>
      <p>Choose two test cards. Watch which prices leave the training set with them.</p>
      <div className="lab-cards">
        {data.map(([x, y], i) => (
          <button
            key={i}
            aria-pressed={test.includes(i)}
            onClick={() => {
              R(false);
              T(
                test.includes(i)
                  ? test.filter((n) => n !== i)
                  : test.length < 2
                    ? [...test, i]
                    : test,
              );
            }}
          >
            <small>{test.includes(i) ? 'Test' : 'Train'}</small>
            <b>{x.toLocaleString('en-US')} ft²</b>
            <span>{test.includes(i) && !reveal ? 'Hidden' : '$' + y / 1000 + 'k'}</span>
          </button>
        ))}
      </div>
      <Stats
        pairs={[
          ['Train', data.length - test.length],
          ['Test', test.length],
        ]}
      />
      <button className="study-button" disabled={test.length !== 2} onClick={() => R(!reveal)}>
        {reveal ? 'Hide test prices' : 'Reveal test prices'}
      </button>
      {reveal && (
        <Result ok>
          Each label stays paired with its original features. Hold these prices back until
          evaluation.
        </Result>
      )}
    </>
  );
}
function Matrix({ lab: l }: { lab: Lab }) {
  const [t, T] = useState(50),
    [yes, no] = l.values!,
    count = (p: number[]) => p.filter((v) => v >= t / 100).length;
  const tp = count(yes),
    fp = count(no),
    fn = yes.length - tp,
    tn = no.length - fp;
  return (
    <>
      <p>Change the threshold for a positive prediction. Watch the false alarms and misses.</p>
      <Range label="Threshold" value={t} set={T} max={100} display={t + '%'} />
      <div className="study-scroll">
        <table className="lab-matrix">
          <thead>
            <tr>
              <th>Actual</th>
              <th>{l.names![0]}</th>
              <th>{l.names![1]}</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th>{l.names![2]}</th>
              <td className="ok">{tp} TP</td>
              <td>{fn} FN</td>
            </tr>
            <tr>
              <th>{l.names![3]}</th>
              <td>{fp} FP</td>
              <td className="ok">{tn} TN</td>
            </tr>
          </tbody>
        </table>
      </div>
      <Stats
        pairs={[
          ['Accuracy', percent(tp + tn, yes.length + no.length)],
          ['Recall', percent(tp, yes.length)],
          ['Precision', percent(tp, tp + fp)],
          ['F1', percent(2 * tp, 2 * tp + fp + fn)],
        ]}
      />
      {tp + fp === 0 && <small>Precision is undefined when the model flags no one.</small>}
    </>
  );
}
function Rain({ lab: l }: { lab: Lab }) {
  const [i, set] = useState(0),
    [show, C] = useState(false);
  const [alarmLimit, recallGoal, positives] = l.targets!;
  const rows = l.rows!,
    choice = rows[i],
    best = [...rows]
      .filter((r) => (l.goal ? +r[2] <= alarmLimit : parseFloat(r[3]) >= recallGoal))
      .sort((a, b) => (l.goal ? +b[1] - +a[1] || +a[2] - +b[2] : +a[2] - +b[2]))[0];
  return (
    <>
      <p>{l.options![l.goal!]}</p>
      <Choices
        label="Rain threshold"
        options={rows.map((r) => r[0])}
        selected={[i]}
        toggle={(k) => {
          set(k);
          C(false);
        }}
      />
      <div className="rain-strip">
        {seq(Math.max(...rows.map((row) => +row[1] + +row[2]))).map((j) => (
          <i
            className={j < +choice[1] ? 'hit' : j < +choice[1] + +choice[2] ? 'miss' : ''}
            key={j}
          />
        ))}
      </div>
      <Stats
        pairs={[
          ['Rain caught', choice[1] + ' / ' + positives],
          ['False alarms', choice[2]],
          ['Recall', choice[3]],
          ['Accuracy', choice[4]],
        ]}
      />
      <button className="study-button" onClick={() => C(true)}>
        Try this threshold
      </button>
      {show && (
        <Result ok={choice === best}>
          {choice === best
            ? 'Yes. This meets the requirement with the fewest false alarms among the best choices.'
            : l.goal && +choice[2] > alarmLimit
              ? 'Too many false alarms. Try raising the threshold.'
              : !l.goal && parseFloat(choice[3]) < recallGoal
                ? 'Recall is too low. Try a lower threshold.'
                : 'Another option gives a better trade-off. Compare the counts.'}
        </Result>
      )}
    </>
  );
}
function Folds({ lab: l }: { lab: Lab }) {
  const [i, I] = useState(0),
    time = l.mode === 'rolling',
    [base, width, hold, total] = l.values![0];
  return (
    <>
      <p>
        {time
          ? 'Move forward one window at a time. Training uses only earlier observations.'
          : 'Each round starts with a fresh model. Change which fold is held back.'}
      </p>
      <div className="lab-key">
        <b>Train</b>
        <b>Validate</b>
        <b>Test</b>
      </div>
      <div className="lab-stripes">
        {seq(5).map((k) => (
          <button
            aria-pressed={k === i}
            key={k}
            aria-label={'Round ' + (k + 1)}
            onClick={() => I(k)}
          >
            {k + 1}
            <span>
              {time ? (
                <>
                  {[base + width * k, width, hold - base - width * (k + 1), total - hold].map(
                    (n, j) => (
                      <i
                        key={j}
                        style={{ width: (100 * n) / total + '%' }}
                        className={['train', 'validate', 'later', 'held'][j]}
                      />
                    ),
                  )}
                </>
              ) : (
                <>
                  {seq(5).map((f) => (
                    <i
                      key={f}
                      className={k === f ? 'validate' : 'train'}
                      style={{ width: '16%' }}
                    />
                  ))}
                  <i style={{ width: '20%' }} className="held" />
                </>
              )}
            </span>
          </button>
        ))}
      </div>
      <Range label="Round" value={i + 1} min={1} max={5} set={(v) => I(v - 1)} />
      {time ? (
        <Stats
          pairs={[
            ['Train', '1–' + (base + i * width)],
            ['Validate', base + i * width + 1 + '–' + (base + (i + 1) * width)],
            ['Test', hold + 1 + '–' + total],
          ]}
        />
      ) : (
        <>
          <Stats
            pairs={[
              ['Training', l.targets![0]],
              ['Validation', l.targets![1]],
              ['Untouched test', l.targets![2]],
            ]}
          />
          <div className="study-scroll">
            <table>
              <thead>
                <tr>
                  <th>Model</th>
                  <th>This round</th>
                  <th>Mean so far</th>
                </tr>
              </thead>
              <tbody>
                {l.values!.map((row, k) => (
                  <tr key={k}>
                    <td>{l.names![k]}</td>
                    <td>{row[i]}%</td>
                    <td>
                      {(row.slice(0, i + 1).reduce((a, b) => a + b, 0) / (i + 1)).toFixed(1)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  );
}
export function Experiment({ lab }: { lab: Lab }) {
  switch (lab.mode) {
    case 'fit':
    case 'line':
      return <Line lab={lab} />;
    case 'sigmoid':
    case 'loss':
      return <Sigmoid lab={lab} />;
    case 'noise':
      return <Noise />;
    case 'pipeline':
      return <Pipeline lab={lab} />;
    case 'scale':
      return <Scaling />;
    case 'complex':
      return <Complexity lab={lab} />;
    case 'coin':
      return <Coin lab={lab} />;
    case 'split':
      return <Split lab={lab} />;
    case 'rain':
      return <Rain lab={lab} />;
    case 'folds':
    case 'rolling':
      return <Folds lab={lab} />;
    case 'threshold':
      return <Matrix lab={lab} />;
    default:
      return <p>This activity is unavailable.</p>;
  }
}
