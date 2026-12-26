import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  Compass,
  ExternalLink,
  Mail,
  Search,
  Sparkles,
} from 'lucide-react';
import { units } from '../shared/course.mjs';
import { api, message, post } from './api';
import { useAuth } from './auth';
import { LessonTypeIcon, Notice, Pill, Spinner } from './components';

export function Program() {
  return (
    <div className="container page-section">
      <div className="page-title">
        <h1>Curriculum</h1>
        <p>Four weeks, 12 lessons and one machine learning project of your own.</p>
        <div className="curriculum-actions">
          <Link to="/sample" className="text-link">
            Try a sample lesson
          </Link>
          <Link to="/apply" className="button">
            Apply now
          </Link>
        </div>
      </div>
      <div className="curriculum-list">
        {units.map((unit) => (
          <details className="curriculum-accordion" key={unit.id}>
            <summary>
              <span className={`unit-tile ${unit.color}`}>0{unit.id}</span>
              <div>
                <span className="tiny-label">WEEK {unit.id}</span>
                <h3>{unit.title}</h3>
              </div>

              <ChevronDown className="accordion-chevron" size={20} />
            </summary>
            <div className="curriculum-detail">
              <p>{unit.description}</p>
              <div className="curriculum-lessons">
                {unit.lessons.map((lesson) => (
                  <div className="curriculum-lesson" key={lesson.id}>
                    <LessonTypeIcon kind={lesson.kind} />
                    <span>{lesson.title}</span>
                    <Pill>{lesson.kind}</Pill>
                  </div>
                ))}
              </div>
              <div className="milestone">
                <Compass size={17} />
                <span>
                  <strong>Project</strong> · {unit.milestone}
                </span>
              </div>
            </div>
          </details>
        ))}
      </div>
    </div>
  );
}

export function Resources({ embedded = false }: { embedded?: boolean }) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState(0);
  const resources = units.flatMap((unit) =>
    unit.readings.map((r) => ({ ...r, week: unit.id, color: unit.color })),
  );
  const results = resources.filter(
    (r) =>
      (!filter || r.week === filter) &&
      `${r.title} ${r.source}`.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <div className={embedded ? '' : 'container page-section'}>
      <div className="page-title">
        <h1>Resources</h1>
        <p>Readings and tools for each week of the program.</p>
      </div>
      <div className="resource-toolbar">
        <div className="search-input">
          <Search size={18} />
          <input
            aria-label="Search resources"
            placeholder="Find a reading or a tool…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className="filter-tabs" role="group" aria-label="Filter resources by week">
          {[0, 1, 2, 3, 4].map((w) => (
            <button
              aria-pressed={filter === w}
              className={filter === w ? 'active' : ''}
              key={w}
              onClick={() => setFilter(w)}
            >
              {w ? `Week ${w}` : 'All readings'}
            </button>
          ))}
        </div>
      </div>
      <div className="resource-grid">
        {results.map((r) => (
          <a
            key={r.url}
            href={r.url}
            target="_blank"
            rel="noopener noreferrer"
            className="resource-card"
          >
            <div className="row spread">
              <span className={`resource-icon ${r.color}`}>
                <BookOpen size={23} />
              </span>
            </div>
            <span className="tiny-label">
              WEEK {r.week} · {r.source}
            </span>
            <h2>{r.title}</h2>
            <span className="text-link">
              Open reading
              <ExternalLink size={14} />
            </span>
          </a>
        ))}
      </div>
      {!results.length && (
        <div className="empty-state">
          <Search size={25} />
          <h2>No readings found</h2>
          <p>Try a different phrase or choose another week.</p>
          <button
            className="button secondary"
            onClick={() => {
              setQuery('');
              setFilter(0);
            }}
          >
            Clear filters
          </button>
        </div>
      )}
    </div>
  );
}

export function About() {
  return (
    <section className="apply-page">
      <h1>About Lerabyte Lab</h1>
      <p>
        Lerabyte Lab brings 15 people together online for four weeks. Each member starts with a
        question they care about and builds a machine learning project to explore it.
      </p>
      <p>
        Bring your experiments to the weekly check-in, even when they don’t work. Seeing how someone
        else approaches the same problem is part of the experience.
      </p>
      <div className="mentor-line">
        <img src="/lerabyte.webp" width="72" height="72" alt="Lera Andronova" />
        <div>
          <h2>Lera Andronova</h2>
          <p>Founder and mentor</p>
        </div>
      </div>
      <p>Lera leads the weekly check-ins and gives feedback on your project as it develops.</p>
      <Link to="/program" className="lab-action">
        See the curriculum
      </Link>
    </section>
  );
}

export function Sample() {
  const [choice, setChoice] = useState<number | null>(null);
  return (
    <div className="container page-section sample-page">
      <div className="breadcrumb">
        <Link to="/program">The program</Link>
        <span>/</span>Sample lesson
      </div>
      <Pill>SAMPLE LESSON · WEEK 01</Pill>
      <h1>
        What are we asking
        <br />
        the machine to learn?
      </h1>
      <p className="lead">
        Before there is a model, there is a question. Let’s make yours precise.
      </p>
      <div className="sample-example">
        <span className="example-digit" aria-label="Handwritten digit example">
          7
        </span>
        <ArrowRight />
        <div>
          <span className="tiny-label">THE MODEL’S JOB</span>
          <h2>Which digit is this?</h2>
          <p>Pick a category from 0 to 9.</p>
        </div>
      </div>
      <div className="prose">
        <h2>One example. Three useful words.</h2>
        <p>
          A <strong>sample</strong> is one example: a single picture of a handwritten digit.{' '}
          <strong>Features</strong> are its inputs: the brightness of each pixel. The{' '}
          <strong>target</strong> is the answer we want to predict: the digit a person wrote.
        </p>
        <p>
          Training shows a model examples with known answers. Evaluation asks it to make predictions
          for examples it hasn’t learned from. That difference matters: memorizing the practice
          questions is not the same as understanding the test.
        </p>
      </div>
      <div className="quiz-card">
        <span className="eyebrow">TRY THE IDEA</span>
        <h2>You want to predict a bike rental’s duration. What is your target?</h2>
        <div className="quiz-options">
          {['The pickup station', 'The rental duration in minutes', 'The day of the week'].map(
            (label, index) => (
              <button
                key={label}
                onClick={() => setChoice(index)}
                className={choice === index ? 'selected' : ''}
              >
                <span>{String.fromCharCode(65 + index)}</span>
                {label}
                {choice === index && <Check size={18} />}
              </button>
            ),
          )}
        </div>
        {choice !== null && (
          <Notice error={choice !== 1}>
            {choice === 1
              ? 'Exactly. Duration is the numerical answer you want to predict, so this is a regression problem.'
              : 'That could be a feature known at pickup. The target is the rental duration: the answer you want to predict.'}
          </Notice>
        )}
      </div>
      <div className="sample-finish">
        <Sparkles />
        <h2>Now make it your question.</h2>
        <p>
          Think of one prediction that would be useful in your life. What information would be
          available before you know the answer?
        </p>
        <Link className="button" to="/apply">
          Keep building with us
        </Link>
      </div>
    </div>
  );
}

export function SignIn() {
  const { user, refresh, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const send = async () => {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await post('/auth/request-code', { email });
      setSent(true);
      setNotice('Check your email for a six-digit code. It expires in 10 minutes.');
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  };
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!sent) {
      await send();
      return;
    }
    setBusy(true);
    setError('');
    try {
      await post('/auth/verify', { email, code });
      const current = await refresh();
      const destination = (location.state as { from?: string } | null)?.from;
      navigate(
        current?.approved
          ? destination?.startsWith('/learn') || destination === '/admin'
            ? destination
            : '/learn'
          : '/application',
        { replace: true },
      );
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  };
  if (!loading && user)
    return (
      <div className="auth-wrap">
        <div className="auth-card">
          <CheckCircle2 size={35} />
          <h1>You’re signed in.</h1>
          <p>{user.email}</p>
          <Link to={user.approved ? '/learn' : '/application'} className="button">
            {user.approved ? 'Open my learning' : 'View application status'}
          </Link>
        </div>
      </div>
    );
  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <span className="auth-icon">
          <Mail size={25} />
        </span>
        <h1>{sent ? 'Check your inbox.' : 'Sign in'}</h1>
        <p>
          {sent
            ? `We’ll verify it’s you with a code sent to ${email}.`
            : 'Use the email you applied with.'}
        </p>
        <form onSubmit={submit}>
          {!sent ? (
            <label>
              Email address
              <input
                type="email"
                required
                autoComplete="email"
                maxLength={254}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="The email you applied with"
              />
            </label>
          ) : (
            <label>
              Six-digit code
              <input
                autoFocus
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                maxLength={6}
                minLength={6}
                required
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                className="code-input"
                placeholder="000000"
              />
            </label>
          )}
          {error && <Notice error>{error}</Notice>}
          {notice && <Notice>{notice}</Notice>}
          <button disabled={busy} className="button full">
            {busy ? 'One moment…' : sent ? 'Open my lab' : 'Email me a sign-in code'}
          </button>
        </form>
        {sent ? (
          <div className="signin-options">
            <button
              onClick={() => {
                setSent(false);
                setCode('');
                setNotice('');
                setError('');
              }}
              className="link-button"
              disabled={busy}
            >
              Use another email
            </button>
            <button onClick={send} className="link-button" disabled={busy}>
              Send a new code
            </button>
          </div>
        ) : (
          <p className="auth-bottom">
            New here? <Link to="/apply">Apply for the free beta.</Link>
          </p>
        )}
      </div>
    </div>
  );
}

export function ApplicationStatus() {
  const { user, logout, refresh } = useAuth();
  const navigate = useNavigate();
  const [application, setApplication] = useState<
    { name: string; status: string } | null | undefined
  >();
  const [error, setError] = useState('');
  const load = () =>
    api<{ application: { name: string; status: string } | null }>('/application')
      .then(async (d) => {
        setApplication(d.application);
        setError('');
        await refresh();
      })
      .catch((e) => setError(message(e)));
  useEffect(() => {
    load();
  }, []);
  const titles: Record<string, string> = {
    pending: 'Your application is in.',
    approved: 'You’re part of the lab.',
    waitlisted: 'You’re on the waitlist.',
    declined: 'An update on your application.',
  };
  const bodies: Record<string, string> = {
    pending: 'I’ll review your goals and availability. You can check for updates here.',
    approved: 'Your beta access is ready. Open your learning space and start exploring.',
    waitlisted:
      'The first group is small. Your application is on the waitlist while places and schedules are finalized.',
    declined:
      'You weren’t selected for this cohort. You can still explore the public readings and sample lesson.',
  };
  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <span className="auth-icon">
          <Compass size={28} />
        </span>
        {application === undefined && !error ? (
          <Spinner />
        ) : (
          <>
            <Pill>APPLICATION STATUS</Pill>
            <h1>{application ? titles[application.status] : 'Your next chapter awaits.'}</h1>
            <p>
              {application
                ? bodies[application.status]
                : 'We don’t have an application for this email yet. Tell us a little about yourself to get started.'}
            </p>
            <p className="small-text muted">Signed in as {user?.email}</p>
            {error && <Notice error>{error}</Notice>}
            {application?.status === 'approved' ? (
              <Link className="button full" to="/learn">
                Go to my learning
              </Link>
            ) : !application ? (
              <Link className="button full" to="/apply">
                Apply for the beta
              </Link>
            ) : (
              <button className="button secondary full" onClick={load}>
                Refresh status
              </button>
            )}
            <button
              className="link-button"
              onClick={() =>
                logout()
                  .then(() => navigate('/'))
                  .catch((e) => setError(message(e)))
              }
            >
              Sign out
            </button>
          </>
        )}
      </div>
    </div>
  );
}

export function Privacy() {
  return (
    <div className="container page-section prose privacy-page">
      <span className="eyebrow">THE PRACTICAL DETAILS</span>
      <h1>
        Your information
        <br />
        in the lab.
      </h1>
      <p>
        The beta application asks for your name, email, time zone, Python experience, goals, support
        needs, and availability so Lera can review applications and organize the group. Please don’t
        include sensitive personal information.
      </p>
      <h2>Who can see what</h2>
      <p>
        Application details are visible to the program admin. Your learning progress, project
        submissions, and feedback are visible to you and the admin. They are not public, and other
        learners cannot see them through the platform. Public project sharing is a separate
        decision.
      </p>
      <h2>Signing in</h2>
      <p>
        The platform emails a one-time code to verify your address. A secure session cookie keeps
        you signed in for up to seven days. Signing out removes that session. No advertising
        trackers are included in this first version.
      </p>
      <h2>External resources</h2>
      <p>
        Readings link to external websites. Embedded videos, when added, are hosted by YouTube or
        Vimeo; visiting or playing content may be subject to those services’ privacy practices.
        Don’t put private information in a publicly shared project link.
      </p>
      <h2>Questions and removal</h2>
      <p>
        You can ask Lera, through the channel where you joined the beta, to correct or remove your
        application and learning records. The admin is responsible for handling those requests and
        reviewing stored data after the beta ends.
      </p>
      <Link to="/apply" className="text-link">
        Back to the application
      </Link>
    </div>
  );
}
export function NotFound() {
  return (
    <div className="container empty-state">
      <Compass size={40} />
      <span className="eyebrow">A SMALL DETOUR</span>
      <h1>This page wandered off.</h1>
      <p>Let’s get you back to something worth building.</p>
      <Link className="button" to="/">
        Back to the lab
      </Link>
    </div>
  );
}
