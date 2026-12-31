import { useEffect, useState, useRef, type ReactNode } from 'react';
import { Link, useNavigate, useLocation, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  Copy,
  Download,
  FileText,
  FlaskConical,
  GraduationCap,
  Maximize2,
  MonitorPlay,
  Play,
  Search,
  X,
  List,
} from 'lucide-react';
import { useLab } from '../learning';
import { api, post, message } from '../api';
import { Notice, Spinner } from '../components';
import { Activity } from './Activity';
import type { Catalog, Summary, Block, Reading, Kind } from './types';
import './study.css';
import './labs.css';

const icons = { article: FileText, activity: FlaskConical, video: Play, project: GraduationCap };
const plural = {
  article: 'Articles',
  activity: 'Activities',
  video: 'Videos',
  project: 'Projects',
};
const path = (id: string, part = 0) => '/learn/study/' + id + '/' + (part + 1);
const ready = (c: Catalog) => c.items.filter((i) => i.ready);
const completed = (c: Catalog) => new Set(c.progress.filter((p) => p.done).map((p) => p.item));
function resume(c: Catalog) {
  const all = ready(c),
    done = completed(c);
  return (
    all.find((i) => i.id === c.progress[0]?.item && !done.has(i.id)) ||
    all.find((i) => !done.has(i.id))
  );
}
const bookmark = (c: Catalog, i: Summary) =>
  Math.min(c.progress.find((p) => p.item === i.id && !p.done)?.page ?? 0, i.pages.length - 1);

function Illustration() {
  const points = [
    [57, 163],
    [85, 143],
    [112, 153],
    [149, 122],
    [164, 141],
    [201, 123],
    [217, 91],
    [244, 90],
    [271, 66],
    [302, 84],
    [324, 63],
    [354, 29],
  ];
  return (
    <svg className="study-art" viewBox="0 0 415 218" aria-hidden="true">
      <defs>
        <pattern id="mesh" width="25" height="25" patternUnits="userSpaceOnUse">
          <path d="M25 0H0V25" stroke="#9cbaa2" opacity=".3" fill="none" />
        </pattern>
        <linearGradient id="fade">
          <stop stopColor="white" stopOpacity="0" />
          <stop offset=".36" stopColor="white" />
          <stop offset="1" stopColor="white" stopOpacity=".6" />
        </linearGradient>
        <mask id="meshfade">
          <rect width="415" height="218" fill="url(#fade)" />
        </mask>
      </defs>
      <rect width="415" height="218" fill="url(#mesh)" mask="url(#meshfade)" />
      <path
        d="M38 184H383m-7 -5 7 5-7 5M49 194V20l-5 7m5-7 5 7"
        stroke="#91b2a0"
        fill="none"
        strokeWidth="1.2"
      />
      <path
        d="M65 173C141 105 173 151 232 94S298 95 368 30"
        fill="none"
        stroke="#d7ed9f"
        strokeWidth="3.4"
        strokeLinecap="round"
      />
      <path d="M272 184V69H49" stroke="#ffd1a8" opacity=".72" strokeDasharray="4 6" fill="none" />
      {points.map(([x, y], i) => (
        <circle
          key={x}
          cx={x}
          cy={y}
          r={i === 8 ? 7 : 4.8}
          fill={i === 8 ? '#ffc080' : '#e8f2d7'}
          stroke="#244b3d"
          strokeWidth="2"
        />
      ))}
      <circle
        className="study-orbit"
        cx="272"
        cy="66"
        r="15"
        fill="none"
        stroke="#ffc080"
        strokeWidth="1.3"
      />
      <g stroke="#ffc080" fill="none" strokeWidth="1.7" strokeLinecap="round">
        <path d="M265 43Q244 15 210 29M260 40l6 4-1-8" />
      </g>
      <text
        x="120"
        y="44"
        fill="#f6d6a9"
        fontSize="21"
        fontFamily="Georgia"
        fontStyle="italic"
        transform="rotate(-9 120 44)"
      >
        ŷ = wx + b
      </text>
    </svg>
  );
}

type Row = { item: Summary; title: string; kind: Kind; part?: number; index?: number };
function rowsFor(item: Summary) {
  const rows: Row[] = [{ item, kind: item.kind, title: item.title }];
  if (item.kind === 'article')
    item.pages.forEach((p, part) =>
      p.activities.forEach((title, index) =>
        rows.push({ item, title, kind: 'activity', part, index }),
      ),
    );
  return rows;
}
function RowLink({
  r,
  catalog,
  done,
  active,
}: {
  r: Row;
  catalog: Catalog;
  done: boolean;
  active: boolean;
}) {
  const { item: i, kind, title, part, index } = r;
  const child = part !== undefined;
  const Icon = icons[kind];
  const started = catalog.progress.some((p) => p.item === i.id);
  const to = path(i.id, part ?? bookmark(catalog, i)) + (child ? '#practice-' + index : '');
  return (
    <Link
      className={'study-row ' + kind + (child ? ' child' : '') + (active ? ' next' : '')}
      to={to}
    >
      <span className="study-icon">
        <Icon size={child ? 16 : 19} strokeWidth={1.85} />
      </span>
      <span className="study-title">
        {title}
        <small>
          {kind}
          {!i.ready ? (
            <span className="study-soon"> · Coming soon</span>
          ) : !child && i.pages.length > 1 ? (
            ' · ' + i.pages.length + ' sections'
          ) : (
            ''
          )}
        </small>
      </span>
      <span className="study-state">
        {!i.ready
          ? 'Coming soon'
          : child
            ? 'Try it'
            : done
              ? 'Completed'
              : started
                ? 'In progress'
                : active
                  ? 'Up next'
                  : ''}
      </span>
      {!child && done ? (
        <CheckCircle2 className="study-tick" size={20} aria-label="Completed" />
      ) : !child && i.ready ? (
        <Circle size={17} aria-hidden />
      ) : (
        <ChevronRight size={17} />
      )}
    </Link>
  );
}
export function CourseMap({ catalog: c, userName }: { catalog: Catalog; userName?: string }) {
  const [sp, setSp] = useSearchParams();
  const filter = sp.get('type') || 'all',
    q = sp.get('q') || '';
  const [folded, setFolded] = useState<number[]>([]);
  function change(key: string, value: string) {
    const n = new URLSearchParams(sp);
    if (value) n.set(key, value);
    else n.delete(key);
    setSp(n, { replace: true });
    setFolded([]);
  }
  const all = ready(c),
    done = completed(c),
    next = resume(c),
    pct = Math.round((100 * done.size) / Math.max(1, all.length));
  const rows = c.items
    .flatMap(rowsFor)
    .filter(
      (r) =>
        (filter === 'all' || r.kind === filter) &&
        [
          r.title,
          r.item.title,
          c.weeks[r.item.week - 1],
          ...(r.part === undefined ? r.item.pages.map((p) => p.title) : []),
        ]
          .join(' ')
          .toLowerCase()
          .includes(q.trim().toLowerCase()),
    );
  return (
    <div className="study">
      <section className="study-banner">
        <Illustration />
        <div className="study-banner-text">
          <div className="study-overline">
            <BookOpen size={16} /> {c.weeks.length}-week course
          </div>
          <h1>{c.title}</h1>
          {next ? (
            <Link to={path(next.id, bookmark(c, next))} className="study-start">
              {c.progress.length ? 'Continue learning' : 'Start learning'} <ArrowRight size={18} />
            </Link>
          ) : (
            <Link to="/learn/projects" className="study-start">
              My project <ArrowRight size={18} />
            </Link>
          )}
        </div>
      </section>
      <div className="study-tracker">
        <span>
          {done.size} of {all.length} complete
        </span>
        <progress max={100} value={pct} aria-label="Course progress" />
        <b>{pct}%</b>
      </div>
      <div className="study-tools">
        <div className="study-tabs" role="group" aria-label="Show lesson type">
          {(['all', 'article', 'video', 'activity'] as const).map((f) => (
            <button
              key={f}
              aria-pressed={filter === f}
              onClick={() => change('type', f === 'all' ? '' : f)}
            >
              {f === 'all' ? 'All lessons' : plural[f]}
            </button>
          ))}
        </div>
        <div className="study-search">
          <Search size={17} />
          <input
            aria-label="Search lessons"
            placeholder="Search lessons"
            value={q}
            onChange={(e) => change('q', e.target.value)}
          />
          {q && (
            <button aria-label="Clear search" onClick={() => change('q', '')}>
              <X size={16} />
            </button>
          )}
        </div>
      </div>
      <nav className="study-jump" aria-label="Jump to week">
        {c.weeks.map(
          (w, j) =>
            rows.some((r) => r.item.week === j + 1) && (
              <a
                key={w}
                href={'#unit-' + (j + 1)}
                onClick={(e) => {
                  e.preventDefault();
                  setFolded(folded.filter((n) => n !== j + 1));
                  requestAnimationFrame(() =>
                    document.getElementById('unit-' + (j + 1))?.scrollIntoView({ block: 'start' }),
                  );
                }}
              >
                Week {j + 1}
              </a>
            ),
        )}
      </nav>
      {!rows.length && (
        <section className="study-empty">
          <Search size={32} />
          <h2>No matching lessons</h2>
          <button className="study-button" onClick={() => setSp({}, { replace: true })}>
            Show all lessons
          </button>
        </section>
      )}
      {c.weeks.map((week, j) => {
        const n = j + 1,
          group = rows.filter((r) => r.item.week === n),
          closed = folded.includes(n),
          available = all.filter((i) => i.week === n);
        if (!group.length) return null;
        return (
          <section id={'unit-' + n} key={week} className="study-unit">
            <button
              className="study-unit-heading"
              aria-expanded={!closed}
              onClick={() => setFolded(closed ? folded.filter((x) => x !== n) : [...folded, n])}
            >
              <span className="unit-no">{String(n).padStart(2, '0')}</span>
              <span>
                <small>Week {n}</small>
                <strong>{week}</strong>
              </span>
              <span className="unit-count">
                {available.filter((i) => done.has(i.id)).length} / {available.length}
              </span>
              <ChevronDown size={20} style={{ transform: closed ? 'rotate(-90deg)' : 'none' }} />
            </button>
            {!closed && (
              <div className="study-list">
                {group.map((r, k) => (
                  <RowLink
                    key={r.item.id + '-' + k}
                    r={r}
                    catalog={c}
                    done={done.has(r.item.id)}
                    active={r.item.id === next?.id}
                  />
                ))}
              </div>
            )}
          </section>
        );
      })}
      <div className="study-end">
        Progress includes available lessons and activities. Exercises inside an article count toward
        that article.
      </div>
    </div>
  );
}
function Code({ text, output }: { text: string; output: boolean }) {
  const [result, set] = useState('');
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      set('Copied');
    } catch {
      set('Select text to copy');
    }
    setTimeout(() => set(''), 2200);
  }
  return (
    <div className={'study-code' + (output ? ' output' : '')}>
      <div>
        <span>{output ? 'Output' : 'Python'}</span>
        {!output && (
          <button onClick={copy}>
            <Copy size={15} />
            {result || 'Copy'}
          </button>
        )}
      </div>
      <pre tabIndex={0}>
        <code>
          {text
            .split(
              /("[^"\n]*"|'[^'\n]*'|#[^\n]*|\b(?:import|from|as|def|for|in|return|None|False|True|print)\b)/g,
            )
            .map((s, i) =>
              i % 2 === 0 ? (
                s
              ) : (
                <span
                  className={s[0] === '#' ? 'comment' : /^["']/.test(s) ? 'string' : 'word'}
                  key={i}
                >
                  {s}
                </span>
              ),
            )}
        </code>
      </pre>
    </div>
  );
}
function DataTable({ rows }: { rows: string[][] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [wide, showHint] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const fit = () => showHint(node.scrollWidth > node.clientWidth + 1);
    const observer = new ResizeObserver(fit);
    observer.observe(node);
    if (node.firstElementChild) observer.observe(node.firstElementChild);
    return () => observer.disconnect();
  }, [rows]);
  return (
    <>
      {wide && (
        <small className="study-scroll-hint">
          Scroll across for more columns <ArrowRight size={14} />
        </small>
      )}
      <div
        className="study-scroll"
        ref={ref}
        tabIndex={wide ? 0 : undefined}
        role="region"
        aria-label={'Table of ' + rows[0].join(', ')}
      >
        <table>
          <thead>
            <tr>
              {rows[0].map((v, i) => (
                <th scope="col" key={i}>
                  {v}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.slice(1).map((row, i) => (
              <tr key={i}>
                {row.map((s, k) => (
                  <td key={k}>{s}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
function Zoom({
  src,
  alt,
  small = false,
  width,
  height,
}: {
  src: string;
  alt: string;
  small?: boolean;
  width?: number;
  height?: number;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        className={small ? 'study-original' : 'study-figure'}
        aria-label={'Enlarge ' + alt}
        onClick={() => ref.current?.showModal()}
      >
        {small ? (
          'View original'
        ) : (
          <img src={src} alt={alt} width={width} height={height} loading="lazy" />
        )}
        <span>
          <Maximize2 size={15} />
        </span>
      </button>
      <dialog
        className="study-zoom"
        ref={ref}
        onClick={(e) => {
          if (e.target === e.currentTarget) ref.current?.close();
        }}
      >
        <button aria-label="Close image" onClick={() => ref.current?.close()}>
          <X />
        </button>
        <div>
          <img src={src} alt={alt} />
        </div>
      </dialog>
    </>
  );
}
function Content({ b, doc, index }: { b: Block; doc: Reading; index: number }) {
  if (b.type === 'lab') return <Activity lab={b} index={index} />;
  const src = b.media ? 'data:image/webp;base64,' + doc.images[b.media] : '';
  switch (b.type) {
    case 'img':
      return <Zoom src={src} alt={b.text} width={b.width} height={b.height} />;
    case 'table':
      return (
        <div className="study-data">
          <DataTable rows={b.rows!} />
          {src && <Zoom src={src} small alt={'table with ' + b.rows![0].join(', ')} />}
        </div>
      );
    case 'file':
      return (
        <a
          className="study-download"
          download={b.text}
          href={'data:text/csv;charset=utf-8,' + encodeURIComponent(doc.downloads[b.text])}
        >
          <Download size={17} />
          {b.text}
        </a>
      );
    case 'project':
      return (
        <Link className="study-button" to="/learn/projects#week-4">
          Submit project <ArrowRight size={16} />
        </Link>
      );
    case 'out':
    case 'code':
      return <Code text={b.text} output={b.type === 'out'} />;
    case 'h':
      return <h3>{b.text}</h3>;
    case 'math':
      return <div className="study-math">{b.text}</div>;
    default: {
      let text = b.text,
        parts: ReactNode[] = [];
      for (const [part, style] of b.rich || []) {
        const start = text.indexOf(part);
        if (start < 0) continue;
        parts.push(
          text.slice(0, start),
          style === 'b' ? (
            <strong key={parts.length}>{part}</strong>
          ) : (
            <i key={parts.length}>{part}</i>
          ),
        );
        text = text.slice(start + part.length);
      }
      return (
        <p className={b.type === 'li' ? 'study-bullet' : ''}>
          {parts}
          {text}
          {b.link?.startsWith('https://') && (
            <>
              {' '}
              <a href={b.link} rel="noopener noreferrer" target="_blank">
                Documentation
              </a>
            </>
          )}
        </p>
      );
    }
  }
}
function StudyView({
  catalog: c,
  id,
  page,
  reload,
}: {
  catalog: Catalog;
  id: string;
  page: number;
  reload: () => Promise<void>;
}) {
  const [doc, setDoc] = useState<Reading | null>(null),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  const nav = useNavigate(),
    location = useLocation();
  const i = c.items.findIndex((t) => t.id === id),
    summary = c.items[i];
  const next = c.items.slice(i + 1).find((t) => t.ready),
    prev = c.items
      .slice(0, i)
      .reverse()
      .find((t) => t.ready);
  const done = completed(c).has(id),
    here = doc?.pages[page];
  const last = page === (doc?.pages.length || 0) - 1,
    video = summary?.kind === 'video';
  useEffect(() => {
    if (!here || !summary?.ready || done || busy) return;
    const recent = c.progress[0];
    if (recent?.item === id && recent.page === page) return;
    // Remember direct links as well as navigation through the reader.
    const timer = window.setTimeout(() => {
      post('/study/' + id + '/progress', { page, done: false })
        .then(reload)
        .catch((e) => setError(message(e)));
    }, 500);
    return () => window.clearTimeout(timer);
  }, [here, id, page, summary?.ready, c.progress, done, busy, reload]);
  useEffect(() => {
    let active = true;
    api<Reading>('/study/' + encodeURIComponent(id))
      .then((v) => {
        if (active) setDoc(v);
      })
      .catch((e) => {
        if (active) setError(message(e));
      });
    return () => {
      active = false;
    };
  }, [id]);
  useEffect(() => {
    if (!here || !summary) return;
    document.title = summary.title + ' · Lerabyte Lab';
    const el = location.hash && document.getElementById(location.hash.slice(1));
    if (el) el.scrollIntoView({ block: 'start' });
    else window.scrollTo(0, 0);
  }, [here, location.hash, summary?.title]);
  async function go(part: number, finish = false) {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      if (summary.ready) {
        await post('/study/' + id + '/progress', { page: part, done: finish });
        await reload();
      }
      if (finish) nav(next ? path(next.id, bookmark(c, next)) : '/learn/course');
      else nav(path(id, part));
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  const back = (
    <Link className="study-back" to={'/learn/course#unit-' + summary?.week}>
      <ArrowLeft size={16} />
      All lessons
    </Link>
  );
  if (!summary || (!doc && error) || (doc && !here))
    return (
      <div>
        {back}
        <Notice error>{error || 'This section is unavailable.'}</Notice>
      </div>
    );
  if (!doc || !here) return <Spinner />;
  const Icon = icons[summary.kind];
  let labIndex = -1;
  return (
    <div className="study study-reader">
      <header>
        {back}
        <span>
          Week {summary.week} <ChevronRight size={14} /> {c.weeks[summary.week - 1]}
        </span>
      </header>
      <div className="study-read-grid">
        <div className="study-reading">
          <div className="study-caption">
            <Icon size={16} />
            {summary.kind}{' '}
            {done && (
              <span>
                <CheckCircle2 size={14} /> Completed
              </span>
            )}
          </div>
          <h1>{summary.title}</h1>
          {!video && (
            <>
              <div className="study-stepper">
                {doc.pages.map((part, j) => (
                  <button
                    key={j}
                    title={part.title}
                    aria-label={part.title}
                    disabled={busy}
                    aria-current={page === j ? 'step' : undefined}
                    onClick={() => go(j)}
                    className={j <= page ? 'on' : ''}
                  />
                ))}
              </div>
              <div className="study-bookmark">
                <span>
                  Section {page + 1} of {doc.pages.length}
                </span>
                <select
                  aria-label="Jump to section"
                  value={page}
                  onChange={(e) => go(+e.target.value)}
                >
                  {doc.pages.map((p, j) => (
                    <option key={j} value={j}>
                      {p.title}
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}
          <article key={page} className="study-paper">
            {video ? (
              doc.video ? (
                <iframe
                  className="study-film"
                  src={doc.video}
                  title={summary.title}
                  allowFullScreen
                />
              ) : (
                <div className="study-placeholder">
                  <MonitorPlay size={34} strokeWidth={1.4} />
                  <strong>Video coming soon</strong>
                </div>
              )
            ) : (
              <h2>{here.title}</h2>
            )}
            {here.blocks.map((b, k) => (
              <Content key={k} b={b} doc={doc} index={b.type === 'lab' ? ++labIndex : -1} />
            ))}
          </article>
          {error && <Notice error>{error}</Notice>}
          <footer>
            {page > 0 ? (
              <button className="study-back" disabled={busy} onClick={() => go(page - 1)}>
                <ArrowLeft size={17} /> Back
              </button>
            ) : prev ? (
              <Link className="study-back" to={path(prev.id, prev.pages.length - 1)}>
                <ArrowLeft size={17} /> Previous
              </Link>
            ) : (
              back
            )}
            <button
              className="study-button"
              disabled={busy}
              onClick={() => void go(last ? page : page + 1, last)}
            >
              {busy
                ? 'Saving…'
                : !last
                  ? 'Next section'
                  : !summary.ready || done
                    ? next
                      ? 'Next lesson'
                      : 'All lessons'
                    : next
                      ? 'Finish & continue'
                      : 'Finish lesson'}
              <ArrowRight size={17} />
            </button>
          </footer>
          {last && next && <p className="study-next">Up next · {next.title}</p>}
        </div>
        <aside className="study-toc">
          <div className="study-navtitle">
            <List size={17} />
            {video ? 'This week' : 'In this ' + summary.kind}
          </div>
          {video
            ? c.items
                .filter((t) => t.week === summary.week)
                .map((t) => (
                  <Link
                    className={t.id === summary.id ? 'here' : ''}
                    key={t.id}
                    to={path(t.id, bookmark(c, t))}
                  >
                    {t.title}
                  </Link>
                ))
            : doc.pages.map((p, j) => (
                <button
                  disabled={busy}
                  key={j}
                  onClick={() => go(j)}
                  className={j === page ? 'here' : ''}
                >
                  <span>{j + 1}</span>
                  {p.title}
                </button>
              ))}
          {next && !video && (
            <Link className="study-next-link" to={path(next.id, bookmark(c, next))}>
              <small>Next lesson</small>
              {next.title}
              <ArrowRight size={16} />
            </Link>
          )}
        </aside>
      </div>
    </div>
  );
}
export function StudyLesson() {
  const { data, reload } = useLab(),
    { id = '', part = '1' } = useParams();
  if (!data.study) return <Link to="/learn/course">All lessons</Link>;
  return (
    <StudyView catalog={data.study} reload={reload} id={id} key={id} page={Number(part) - 1} />
  );
}
