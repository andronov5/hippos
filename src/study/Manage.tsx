import { useState } from 'react';
import { Upload, Check } from 'lucide-react';
import { patch, post, message } from '../api';
import type { Catalog } from './types';
import { Notice } from '../components';

export function ManageCourse({
  catalog,
  refresh,
}: {
  catalog?: Catalog | null;
  refresh: () => Promise<void>;
}) {
  const [id, setId] = useState('');
  const [busy, setBusy] = useState(false);
  const [ok, setOk] = useState(''),
    [error, setError] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const lesson = catalog?.items.find((t) => t.id === id) || catalog?.items[0];
  async function save(action: () => Promise<unknown>, label: string) {
    setBusy(true);
    setError('');
    setOk('');
    try {
      await action();
      await refresh();
      setOk(label);
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="study-manage">
      {lesson && catalog && (
        <form
          key={lesson.id}
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            void save(
              () =>
                patch('/admin/study/' + lesson.id, {
                  published: fd.has('visible'),
                  video: fd.get('url') || '',
                }),
              'Course updated.',
            );
          }}
        >
          <h2>{catalog.title}</h2>
          <label>
            Course item
            <select
              value={lesson.id}
              onChange={(e) => {
                setId(e.target.value);
                setOk('');
                setError('');
              }}
            >
              {catalog.items.map((t) => (
                <option value={t.id} key={t.id}>
                  Week {t.week} · {t.kind} · {t.title}
                </option>
              ))}
            </select>
          </label>
          {lesson.kind === 'video' && (
            <label>
              Video embed URL
              <input
                type="url"
                name="url"
                defaultValue={lesson.video}
                placeholder="https://www.youtube-nocookie.com/embed/…"
              />
              <small>
                Use a YouTube privacy-enhanced or Vimeo player link. Leave empty to show the video
                placeholder.
              </small>
            </label>
          )}
          <label className="study-visible">
            <input name="visible" type="checkbox" defaultChecked={lesson.published} /> Visible to
            approved students
          </label>
          <button className="button dark" disabled={busy}>
            <Check size={16} />
            Save course item
          </button>
        </form>
      )}
      <details open={!catalog}>
        <summary>
          <Upload size={17} />
          {catalog ? 'Replace course materials' : 'Import private course'}
        </summary>
        <p>
          Choose the course JSON. This updates lessons and media for approved students. Progress and
          video links are kept for matching lesson IDs.
        </p>
        <input
          type="file"
          accept=".json,application/json"
          aria-label="Course JSON"
          onChange={(e) => {
            setFile(e.target.files?.[0] || null);
            setOk('');
            setError('');
          }}
        />
        <button
          className="button secondary"
          disabled={!file || busy}
          onClick={() => {
            if (file)
              void save(async () => {
                if (file.size > 12 * 1024 * 1024) throw new Error('Choose a course under 12 MB.');
                await post('/admin/course-pack', JSON.parse(await file.text()));
                setFile(null);
              }, 'Course imported.');
          }}
        >
          {busy ? 'Saving…' : catalog ? 'Replace course' : 'Import course'}
        </button>
      </details>
      {error && <Notice error>{error}</Notice>}
      {ok && <Notice>{ok}</Notice>}
    </section>
  );
}
