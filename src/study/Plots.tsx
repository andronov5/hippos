import { useState } from 'react';
import { Range, Stats, Choices } from './Activity';
import type { Lab } from './types';

const seq = (n: number) => Array.from({ length: n }, (_, i) => i);
const mean = (a: number[]) => a.reduce((s, x) => s + x, 0) / a.length;
const blue = '#245cd6',
  orange = '#d75824',
  green = '#107963';
type Curve = { points: number[][]; color?: string; dotted?: boolean };
function Plot({
  x = [0, 6],
  y = [0, 24],
  curves = [],
  dots = [],
  test = [],
  fit,
  labels,
}: {
  x?: number[];
  y?: number[];
  curves?: Curve[];
  dots?: number[][];
  test?: number[][];
  fit?: (v: number) => number;
  labels: string[];
}) {
  const X = (v: number) => 50 + (440 * (v - x[0])) / (x[1] - x[0]),
    Y = (v: number) => 201 - (169 * (v - y[0])) / (y[1] - y[0]);
  const px = (v: number) => Math.min(99999, Math.max(-99999, v));
  const path = (points: number[][]) =>
    points
      .map(([a, b], j) => (j ? 'L' : 'M') + px(X(a)).toFixed(2) + ' ' + px(Y(b)).toFixed(2))
      .join('');
  const number = (v: number) => String(Number(v.toFixed(2)));
  return (
    <svg
      viewBox="0 0 520 260"
      className="lab-plot"
      role="img"
      aria-label={labels[1] + ' by ' + labels[0]}
    >
      <text x="50" y="20" fontWeight="bold">
        {labels[1]}
      </text>
      {seq(5).map((i) => {
        let v = y[0] + ((y[1] - y[0]) * i) / 4;
        return (
          <g key={i}>
            <path stroke="#d8e3de" d={'M50 ' + Y(v) + 'h440'} />
            <text x="42" y={Y(v) + 5} textAnchor="end">
              {number(v)}
            </text>
          </g>
        );
      })}
      {seq(7).map((i) => {
        let v = x[0] + ((x[1] - x[0]) * i) / 6;
        return (
          <text key={i} x={X(v)} y={224} textAnchor="middle">
            {number(v)}
          </text>
        );
      })}
      <text x="270" y="249" textAnchor="middle" fontWeight="bold">
        {labels[0]}
      </text>
      <svg x="43" y="26" width="454" height="182" viewBox="43 26 454 182" overflow="hidden">
        {fit &&
          dots.map(([a, b], i) => (
            <path
              d={path([
                [a, b],
                [a, fit(a)],
              ])}
              key={i}
              stroke={orange}
              strokeWidth="2"
              strokeDasharray="4 3"
            />
          ))}
        {curves.map(({ points, color = blue, dotted }, i) => (
          <path
            key={i}
            d={path(points)}
            fill="none"
            stroke={color}
            strokeWidth={dotted ? 1.6 : 3.4}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={dotted ? '6 5' : undefined}
          />
        ))}
        {dots.map(([a, b], k) => (
          <circle
            cx={X(a)}
            cy={Y(b)}
            r="5.7"
            stroke="white"
            strokeWidth="2"
            fill="#19392f"
            key={k}
          />
        ))}
        {test.map(([a, b], k) => (
          <circle
            cx={X(a)}
            cy={Y(b)}
            r="5.3"
            stroke="white"
            strokeWidth="1.8"
            fill={orange}
            key={k}
          />
        ))}
      </svg>
    </svg>
  );
}
export function Line({ lab: l }: { lab: Lab }) {
  const training = l.mode === 'fit',
    data = l.values!;
  const [m, M] = useState(training ? 1 : 3),
    [b, B] = useState(training ? 0 : 2);
  const [alpha, A] = useState(0.01),
    [times, T] = useState(100),
    [compare, C] = useState(false);
  const f = (x: number) => m * x + b;
  const loss = (fn: (x: number) => number) => mean(data.map(([x, y]) => (fn(x) - y) ** 2));
  let w = 0,
    z = 0;
  for (let k = 0; k < times; k++) {
    const errors = data.map(([x, y]) => w * x + z - y);
    const dw = 2 * mean(errors.map((e, i) => e * data[i][0])),
      db = 2 * mean(errors);
    w -= alpha * dw;
    z -= alpha * db;
    if (Math.abs(w) > 100000) break;
  }
  const machine = (x: number) => w * x + z;
  const score = loss(machine),
    divergent = score > 1e7;
  return (
    <>
      <Plot
        labels={l.names!}
        dots={data}
        fit={training ? f : undefined}
        curves={[
          {
            points: [
              [0, b],
              [6, f(6)],
            ],
          },
          ...(training && compare && !divergent
            ? [
                {
                  points: [
                    [0, z],
                    [6, machine(6)],
                  ],
                  color: green,
                  dotted: true,
                },
              ]
            : []),
        ]}
      />
      <Stats
        pairs={[
          [training ? 'Your line' : 'Equation', m + 'x ' + (b < 0 ? '− ' : '+ ') + Math.abs(b)],
          [training ? 'Your MSE' : 'At x = 6', training ? loss(f).toFixed(3) : f(6).toFixed(2)],
        ]}
      />
      <Range label="Slope" value={m} min={-1} max={6} step={0.1} set={M} />
      <Range label="Intercept" value={b} min={-3} max={8} step={0.1} set={B} />
      {training && (
        <>
          <button className="study-button" onClick={() => C(!compare)}>
            {compare ? 'Hide comparison' : 'Run gradient descent'}
          </button>
          {compare && (
            <div className="lab-compare">
              <p>
                Gradient descent starts at zero. Watch the dashed green line as you change the
                steps.
              </p>
              <Range
                label="Learning rate"
                min={0.001}
                max={0.1}
                step={0.001}
                value={alpha}
                set={A}
              />
              <Range label="Iterations" max={1500} value={times} set={T} />
              {divergent ? (
                <p role="alert">The loss is growing. Lower the learning rate and try again.</p>
              ) : (
                <>
                  <Stats
                    pairs={[
                      ['Model MSE', score.toFixed(3)],
                      ['Weight', w.toFixed(3)],
                      ['Intercept', z.toFixed(3)],
                    ]}
                  />
                  <p>
                    {Math.abs(loss(f) - score) < 0.001
                      ? 'A tie at this precision.'
                      : loss(f) < score
                        ? 'Your line has the lower loss.'
                        : 'The model has the lower loss. Can you close the gap?'}
                  </p>
                </>
              )}
            </div>
          )}
        </>
      )}
    </>
  );
}
export function Sigmoid({ lab: l }: { lab: Lab }) {
  const [z, Z] = useState(l.mode === 'loss' ? 80 : 1),
    [t, T] = useState(50),
    [yes, Y] = useState(1);
  if (l.mode === 'loss') {
    const p = (yes ? z : 100 - z) / 100,
      loss = -Math.log(p);
    return (
      <>
        <Plot
          x={[0, 1]}
          y={[0, 5]}
          labels={['Probability of observed outcome', 'Log loss']}
          curves={[{ points: seq(100).map((i) => [(i + 1) / 100, -Math.log((i + 1) / 100)]) }]}
          test={[[p, loss]]}
        />
        <Choices options={['Actual 0', 'Actual 1']} selected={[yes]} toggle={Y} />
        <Range
          label="Probability of class 1"
          value={z}
          display={z + '%'}
          set={Z}
          min={1}
          max={99}
        />
        <Stats
          pairs={[
            ['Assigned to actual class', Math.round(p * 100) + '%'],
            ['Loss', loss.toFixed(3)],
          ]}
        />
      </>
    );
  }
  const sigmoid = (n: number) => 1 / (1 + Math.exp(-n)),
    p = sigmoid(z);
  return (
    <>
      <Plot
        x={[-6, 6]}
        y={[0, 1]}
        labels={['Score (z)', 'Probability']}
        curves={[
          { points: seq(121).map((k) => [k / 10 - 6, sigmoid(k / 10 - 6)]) },
          {
            points: [
              [-6, t / 100],
              [6, t / 100],
            ],
            color: orange,
            dotted: true,
          },
        ]}
        dots={[[z, p]]}
      />
      <Range label="Score" min={-6} max={6} step={0.1} value={z} set={Z} />
      <Range label="Threshold" max={100} value={t} display={t + '%'} set={T} />
      <Stats
        pairs={[
          ['Probability', (p * 100).toFixed(1) + '%'],
          ['Prediction', l.names![Number(p >= t / 100)]],
        ]}
      />
    </>
  );
}
export function Noise() {
  const [rows, R] = useState(12),
    [noise, N] = useState(15);
  const pts = seq(rows)
    .map((i) => [
      Math.round(1000 + ((i * 719 + 217) % 1001)),
      Math.sin(471 * (i + 1)) * Math.cos(7 * i) * noise,
    ])
    .map(([a, n]) => [a, a * 0.2 + n]);
  return (
    <>
      <Plot
        x={[1000, 2000]}
        y={[100, 500]}
        labels={['Area (ft²)', 'Price ($ thousands)']}
        dots={pts}
        curves={[
          {
            points: [
              [1000, 200],
              [2000, 400],
            ],
          },
        ]}
      />
      <Range label="Observations" min={4} max={100} value={rows} set={R} />
      <Range
        label="Noise amplitude"
        max={90}
        value={noise}
        set={N}
        display={'$' + noise + ',000'}
      />
      <p>Try zero noise. All the points follow the rule you gave the model.</p>
    </>
  );
}
// Solve the normal equations in a small, centered polynomial basis for the interactive fit.
function polynomial(data: number[][], degree: number) {
  const basis = seq(degree + 1),
    power = (x: number, n: number) => ((x - 4) / 4) ** n;
  const a = basis.map((i) => [
    ...basis.map((j) => mean(data.map(([x]) => power(x, i + j)))),
    mean(data.map(([x, y]) => y * power(x, i))),
  ]);
  for (let i of basis) {
    const d = a[i][i];
    a[i] = a[i].map((x) => x / d);
    for (let j of basis)
      if (j !== i) {
        const v = a[j][i];
        a[j] = a[j].map((x, k) => x - v * a[i][k]);
      }
  }
  return (x: number) => basis.reduce((s, j) => s + power(x, j) * a[j][degree + 1], 0);
}
export function Complexity({ lab: l }: { lab: Lab }) {
  const [d, D] = useState(0),
    train = l.values!,
    test = seq(8).map((j) => [j + 0.5, 5 - 0.19 * (j - 3.5) ** 2 + 0.35 * Math.cos(j * 3)]);
  const f = polynomial(train, d);
  const mae = (pts: number[][]) => mean(pts.map(([x, y]) => Math.abs(y - f(x)))).toFixed(2);
  return (
    <>
      <Plot
        x={[0, 8]}
        y={[-4, 12]}
        labels={l.names!}
        dots={train}
        test={test}
        curves={[{ points: seq(161).map((k) => [k / 20, f(k / 20)]) }]}
      />
      <Range label="Complexity · polynomial degree" max={8} value={d} set={D} />
      <Stats
        pairs={[
          ['Training MAE', mae(train)],
          ['Validation MAE', mae(test)],
        ]}
      />
      <p>
        The blue curve fits the dark points. Which degree gives the lowest error on the orange
        points?
      </p>
    </>
  );
}
export function Scaling() {
  const [steps, S] = useState(4);
  return (
    <>
      <div className="lab-pair">
        {[0.055, 1].map((v, i) => {
          let points = seq(steps + 1).map((k) => [0.77 * (-0.6) ** k, 0.81 * (1 - 0.5 * v) ** k]);
          return (
            <div key={v}>
              <b>{i ? 'Scaled' : 'Unscaled'}</b>
              <svg
                viewBox="-112 -106 224 212"
                role="img"
                aria-label="Gradient steps toward the minimum"
              >
                {[1, 0.75, 0.5, 0.25].map((r) => (
                  <ellipse
                    rx={r * (i ? 96 : 48)}
                    ry={r * 96}
                    key={r}
                    stroke="#acbbb4"
                    fill="none"
                  />
                ))}
                <polyline
                  points={points.map(([x, y]) => x * 100 + ',' + y * 100).join(' ')}
                  stroke="#245cd6"
                  strokeWidth="2"
                  fill="none"
                />
                {points.map(([x, y], j) => (
                  <circle
                    key={j}
                    cx={100 * x}
                    cy={100 * y}
                    r={j === steps ? 5 : 3}
                    fill={j === steps ? '#d75921' : '#265fc4'}
                  />
                ))}
                <circle r="3" fill="#173f34" />
              </svg>
            </div>
          );
        })}
      </div>
      <Range label="Gradient steps" value={steps} max={28} set={S} />
      <p>
        Follow the orange point toward the center. See how unequal scales can slow progress in one
        direction.
      </p>
    </>
  );
}
export function Pipeline({ lab: l }: { lab: Lab }) {
  const [k, K] = useState(0),
    values = l.values!,
    held = l.targets!;
  const data = values.filter((_, j) => !held.includes(j)),
    test = values.filter((_, j) => held.includes(j));
  const sizes = data
      .map((p) => p[0])
      .filter((x) => x != null)
      .sort((a, b) => a - b),
    med = sizes[Math.floor(sizes.length / 2)];
  const prepared = data.map(([x, y]) => [x ?? med, y]);
  const X = mean(prepared.map((r) => r[0])),
    Y = mean(prepared.map((r) => r[1]));
  const w =
    mean(prepared.map(([x, y]) => (x - X) * (y - Y))) / mean(prepared.map(([x]) => (x - X) ** 2));
  const fit = (x: number) => Y + w * (x - X);
  const dot = (a: number[][]) => a.map(([x, y]) => [x, y / 1000]),
    target = Number(l.config!.point);
  return (
    <>
      <Plot
        labels={l.fields!}
        x={[800, 2000]}
        y={[150, 390]}
        dots={dot(k ? prepared : data.filter((v) => v[0] != null))}
        test={k === 4 ? [[target, fit(target) / 1000]] : k === 3 ? dot(test) : []}
        curves={
          k >= 2
            ? [
                {
                  points: [
                    [800, fit(800) / 1000],
                    [2000, fit(2000) / 1000],
                  ],
                },
              ]
            : []
        }
      />
      <Range label={l.names![k]} value={k} set={K} max={4} display={k + 1 + ' / 5'} />
      <p>
        {l.options![k].replace(
          '{value}',
          [
            '',
            String(med),
            w.toFixed(2),
            mean(test.map(([x, y]) => Math.abs(y - fit(x)))).toFixed(2),
            Math.round(fit(target)).toLocaleString('en-US'),
          ][k],
        )}
      </p>
    </>
  );
}
