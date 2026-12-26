import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { CalendarDays, CheckCircle2, Clock3, Code2, Laptop, RotateCcw } from 'lucide-react';
import { course } from '../shared/course.mjs';
import { api, message, post } from './api';
import { Notice, Spinner } from './components';
import { CommunityWave } from './community-wave';
import './mentorship.css';

const startDate = 'Start date to be announced';

function MentorIntroduction() {
  return (
    <section className="mentor-introduction" aria-labelledby="mentor-hello">
      <svg className="mentor-portrait" viewBox="0 0 300 300" role="img" aria-label="Lera Andronova">
        <defs>
          <clipPath id="mentor-frame">
            <path d="M18 49C19 18 37 7 70 11C133 19 156 0 214 7C272 13 297 42 289 96C283 136 298 160 291 207C283 269 252 293 192 285C139 278 121 298 64 290C21 284 0 255 8 206C19 147 9 121 18 49Z" />
          </clipPath>
        </defs>
        <image
          href="/lerabyte.webp"
          width="300"
          height="300"
          clipPath="url(#mentor-frame)"
          preserveAspectRatio="xMidYMid slice"
        />
      </svg>
      <div className="mentor-greeting">
        <p className="mentor-credit">
          Lera Andronova <span aria-hidden="true">·</span> Founder &amp; mentor
        </p>
        <h2 id="mentor-hello">Hi, lerabyte here!</h2>
      </div>
      <div className="mentor-note">
        <p>
          I’m keeping this first group small so I can personally mentor each of you. Over four
          weeks, I’ll help you turn a question you care about into a machine learning project of
          your own.
        </p>
        <p>
          As the Lab’s first 15 members, you’ll help shape what comes next. I want to hear what
          clicked, what was confusing and what you wish we’d covered.
        </p>
      </div>
    </section>
  );
}

export function Home() {
  const { hash } = useLocation();
  const [replay, setReplay] = useState(0);
  if (hash === '#apply') return <Navigate replace to="/apply" />;

  return (
    <div className="lab-home">
      <section className="announcement" aria-labelledby="lab-title">
        <CommunityWave replay={replay} />
        <div className="intro-content">
          <div className="title-sequence" key={replay}>
            <p className="announce-label">Announcing</p>
            <h1 id="lab-title" aria-label="Lerabyte Lab (Beta)">
              <span className="name-mask">
                <span>Lerabyte</span>
              </span>{' '}
              <span className="name-mask">
                <span>Lab</span>
              </span>
              <span className="beta-mark">Beta</span>
            </h1>
          </div>
          <p className="intro-message">
            A free, four-week machine learning community where 15&nbsp;people build their own
            projects and learn from each other.
          </p>
          <Link className="lab-action" to="/apply">
            Apply now
          </Link>
        </div>
        <button
          type="button"
          className="replay"
          aria-label="Replay introduction"
          title="Replay introduction"
          onClick={() => setReplay((n) => n + 1)}
        >
          <RotateCcw size={17} aria-hidden="true" />
        </button>
      </section>
      <MentorIntroduction />
      <div className="beta-info">
        <section aria-labelledby="how-it-works">
          <h2 id="how-it-works">How the lab works</h2>
          <p>
            Meet online each week to compare experiments, work through problems and get feedback
            from Lera and your peers. In week four, you’ll demo your model to the group.
          </p>
          <Link className="plan-link" to="/program">
            Explore the curriculum
          </Link>
        </section>
        <section aria-labelledby="needs">
          <h2 id="needs">Before you apply</h2>
          <ul>
            <li>
              <Code2 aria-hidden="true" />
              Basic Python skills
            </li>
            <li>
              <Laptop aria-hidden="true" />A laptop with internet access
            </li>
            <li>
              <Clock3 aria-hidden="true" />
              <span>{course.hours}, including a group check-in</span>
            </li>
          </ul>
          <p className="start-date">
            <CalendarDays aria-hidden="true" />
            {startDate}
          </p>
        </section>
      </div>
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
            : 'Thanks for applying to Lerabyte Lab. Sign in with the same email to check your status.'}
        </p>
        <Link to={preview ? '/' : '/signin'} className="lab-action">
          {preview ? 'Back home' : 'Check application status'}
        </Link>
      </section>
    );

  return (
    <section className="apply-page" aria-labelledby="apply-heading">
      <h1 id="apply-heading">Beta application</h1>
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
            The beta brings 15 learners together online for four weeks. Plan for{' '}
            <strong>{course.hours}</strong>, including a weekly group check-in. You’ll need a laptop
            with internet access and basic Python skills.
          </p>
          <p>
            We’ll select members based on how well the group can support their goals. No portfolio
            or previous machine learning experience is required.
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
              <span>How could the group help you?</span>
              <textarea
                name="readiness"
                rows={3}
                minLength={10}
                maxLength={800}
                required
                placeholder="Think of a question you’d like to bring to a weekly check-in."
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
