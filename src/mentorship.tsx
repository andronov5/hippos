import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import {
  CalendarDays,
  CheckCircle2,
  Clock3,
  Code2,
  Globe2,
  Laptop,
  MessagesSquare,
} from 'lucide-react';
import { course } from '../shared/course.mjs';
import { api, message, post } from './api';
import { Notice, Spinner } from './components';
import './mentorship.css';

// Keep public details together until the cohort calendar is set.
const startDate = 'Date to be announced';

function Portrait() {
  const wave =
    'M.049 .158 C.081 .074 .16 .012 .297 .052 C.41 .087 .469 .008 .584 .02 C.688 .031 .695 .083 .804 .084 C.92 .085 .987 .171 .948 .30 C.913 .422 1.01 .462 .981 .574 C.948 .69 .896 .65 .903 .785 C.906 .917 .799 .967 .698 .94 C.6 .914 .562 .992 .44 .978 C.324 .965 .333 .901 .188 .903 C.073 .905 .025 .82 .058 .703 C.093 .58 .001 .548 .023 .437 C.045 .335 .006 .273 .049 .158 Z';
  return (
    <div className="portrait-wrap">
      <svg
        className="portrait"
        viewBox="0 0 480 480"
        role="img"
        aria-label="Lera’s profile portrait, half human and half robot"
      >
        <defs>
          <clipPath id="portrait-edge" clipPathUnits="objectBoundingBox">
            <path d={wave} />
          </clipPath>
        </defs>
        <path d={wave} transform="translate(9 12) scale(480)" fill="var(--citrus)" />
        <image
          href="/lerabyte.webp"
          width="480"
          height="480"
          clipPath="url(#portrait-edge)"
          preserveAspectRatio="xMidYMid slice"
        />
        <g fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round">
          <path d="M67 38 Q54 22 48 6 M47 54 Q24 43 7 41 M39 76 L16 83" />
        </g>
        <g fill="var(--citrus)" stroke="currentColor" strokeWidth="3.5" strokeLinejoin="round">
          <path d="M411 348 Q415 393 452 400 Q416 402 397 447 Q399 407 356 396 Q396 394 411 348Z" />
          <path d="M461 328 Q461 351 482 356 Q462 359 456 380 Q455 359 435 354 Q456 353 461 328Z" />
        </g>
      </svg>
    </div>
  );
}

function Accent({ children }: { children: string }) {
  return (
    <em className="swash">
      {children}
      <svg aria-hidden="true" viewBox="0 0 250 19" preserveAspectRatio="none">
        <path d="M3 12 Q102 -3 243 6 Q250 7 245 11 Q105 7 6 18 Q-1 18 3 12Z" fill="currentColor" />
      </svg>
    </em>
  );
}

export function Home() {
  const { hash } = useLocation();
  if (hash === '#apply') return <Navigate replace to="/apply" />;
  return (
    <div className="intro">
      <section className="invitation" aria-labelledby="hello">
        <Portrait />
        <div className="invite-copy">
          <h1 id="hello">
            Hi, <Accent>lerabyte</Accent> here!
          </h1>
          <p>
            This month, I’m launching a free beta for my new machine learning community. For four
            weeks, I’ll mentor you personally as you build and test your own ML project.
          </p>
          <dl className="facts">
            <div>
              <dt>
                <CalendarDays aria-hidden="true" />
                When
              </dt>
              <dd>{startDate}</dd>
            </div>
            <div>
              <dt>
                <Globe2 aria-hidden="true" />
                Where
              </dt>
              <dd>100% online, from anywhere</dd>
            </div>
          </dl>
          <p>
            I’ll choose <strong>15 people from around the world.</strong> Your feedback will help
            shape the next round.
          </p>
          <Link className="lab-action" to="/apply">
            Apply now
          </Link>
        </div>
      </section>
      <section className="requirements" aria-labelledby="needs">
        <svg
          className="rolling-edge"
          aria-hidden="true"
          viewBox="0 0 1440 38"
          preserveAspectRatio="none"
        >
          <path
            fill="currentColor"
            d="M0 14C175 40 261 -5 453 10S785 42 973 18S1243 -3 1440 17V38H0Z"
          />
        </svg>
        <div className="requirements-inner">
          <h2 id="needs">What you’ll need</h2>
          <ul>
            <li>
              <Laptop aria-hidden="true" />A laptop with internet
            </li>
            <li>
              <Code2 aria-hidden="true" />
              Basic Python skills
            </li>
            <li>
              <Clock3 aria-hidden="true" />
              {course.hours}
            </li>
            <li>
              <MessagesSquare aria-hidden="true" />
              Weekly group check-ins
            </li>
          </ul>
        </div>
      </section>
    </div>
  );
}

const zones = Intl.supportedValuesOf?.('timeZone') ?? [];

export function ApplicationForm({ preview = false }: { preview?: boolean }) {
  const [open, setOpen] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const result = useRef<HTMLHeadingElement>(null);
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

  useEffect(() => {
    api<{ applicationsOpen: boolean }>('/config')
      .then((d) => setOpen(d.applicationsOpen))
      .catch(() => setError('The form couldn’t load. Please refresh the page.'));
  }, []);
  useEffect(() => {
    if (done) {
      result.current?.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    }
  }, [done]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !open) return;
    const data = new FormData(event.currentTarget);
    const answer = (key: string) => String(data.get(key) || '').trim();
    const zone = answer('timezone');
    try {
      new Intl.DateTimeFormat('en', { timeZone: zone });
    } catch {
      setError('Choose a time zone from the list, such as America/Denver.');
      return;
    }
    if (
      !answer('name') ||
      answer('goal').length < 20 ||
      answer('readiness').length < 10 ||
      answer('availability').length < 3
    ) {
      setError('Please include your name and a little more detail in each answer.');
      return;
    }
    setError('');
    setBusy(true);
    try {
      if (!preview)
        await post('/applications', {
          name: answer('name'),
          email: answer('email'),
          timezone: zone,
          pythonLevel: answer('pythonLevel'),
          readiness: answer('readiness'),
          goal: answer('goal'),
          availability: answer('availability'),
          commitment: data.has('commitment'),
          privacyConsent: data.has('privacyConsent'),
        });
      setDone(true);
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  if (done)
    return (
      <section className="apply-page application-end">
        <CheckCircle2 size={46} aria-hidden="true" />
        <h1 tabIndex={-1} ref={result}>
          {preview ? 'Preview complete' : 'Application received'}
        </h1>
        <p>
          {preview
            ? 'This is a practice run. Your answers weren’t sent or saved.'
            : 'Thanks for applying! Sign in with the same email to check your status.'}
        </p>
        <Link to={preview ? '/' : '/signin'} className="lab-action">
          {preview ? 'Back home' : 'Check application status'}
        </Link>
      </section>
    );

  return (
    <section className="apply-page" aria-labelledby="apply-heading">
      <h1 id="apply-heading">
        Beta <Accent>application</Accent>
      </h1>
      {open === false ? (
        <p>
          Applications are closed for now. <Link to="/">Back home</Link>
        </p>
      ) : open === null ? (
        error ? (
          <Notice error>{error}</Notice>
        ) : (
          <Spinner />
        )
      ) : (
        <>
          <p>
            You’ll need basic Python, a laptop with internet and <strong>{course.hours}</strong> for
            four weeks, including a weekly group check-in.
          </p>
          <p>
            I’ll choose 15 people based on how well I can help with what you want to learn. You
            don’t need a portfolio or any machine learning experience.
          </p>
          {preview && (
            <p className="sample-hint">
              Preview only. Use sample answers. Nothing will be sent or saved.
            </p>
          )}
          <form onSubmit={submit}>
            <div className="contact-pair">
              <label>
                Your name
                <input name="name" autoComplete="name" required maxLength={80} />
              </label>
              <label>
                Email address
                <input name="email" type="email" autoComplete="email" required maxLength={254} />
              </label>
            </div>
            <label>
              <span>What would you like to build or learn?</span>
              <textarea
                name="goal"
                rows={3}
                minLength={20}
                maxLength={1500}
                required
                placeholder="A rough idea or a question you’d love to answer is enough."
              />
            </label>
            <label>
              <span>Where would you like my help?</span>
              <textarea
                name="readiness"
                rows={3}
                minLength={10}
                maxLength={800}
                required
                placeholder="What feels tricky when you try to learn on your own?"
              />
            </label>
            <label>
              How much Python have you used?
              <select name="pythonLevel" defaultValue="" required>
                <option value="" disabled>
                  Select your experience
                </option>
                <option value="basics">I know the basics</option>
                <option value="comfortable">I’ve built a few things</option>
                <option value="experienced">I use Python regularly</option>
              </select>
            </label>
            <div className="scheduling-pair">
              <label>
                When could you meet each week?
                <input
                  name="availability"
                  minLength={3}
                  maxLength={200}
                  required
                  placeholder="e.g. Saturday mornings"
                />
              </label>
              <label>
                Your time zone
                <input
                  name="timezone"
                  defaultValue={timeZone}
                  required
                  maxLength={80}
                  list="timezones"
                  autoComplete="off"
                />
                <datalist id="timezones">
                  {['UTC', ...zones].map((z) => (
                    <option key={z} value={z} />
                  ))}
                </datalist>
              </label>
            </div>
            <div className="agreements">
              <label>
                <input type="checkbox" name="commitment" required />I can commit {course.hours}{' '}
                throughout the program.
              </label>
              <label>
                <input type="checkbox" name="privacyConsent" required />
                <span>
                  I’ve read the{' '}
                  <Link to="/privacy" target="_blank" rel="noopener">
                    privacy notice
                  </Link>{' '}
                  and agree to share my answers with Lera.
                </span>
              </label>
            </div>
            {error && <Notice error>{error}</Notice>}
            <button className="lab-action" disabled={busy} type="submit">
              {busy ? 'Sending…' : preview ? 'Preview submission' : 'Send my application'}
            </button>
          </form>
        </>
      )}
    </section>
  );
}
