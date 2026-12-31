import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import express from 'express';

const validName = (s) => typeof s === 'string' && s.trim() && s.length <= 200;
const itemKey = /^[a-z0-9-]{1,64}$/;
const types = new Set([
  'h',
  'p',
  'li',
  'math',
  'code',
  'out',
  'img',
  'table',
  'file',
  'lab',
  'project',
]);
const validRows = (rows) =>
  Array.isArray(rows) &&
  rows.length &&
  rows.every(
    (row) =>
      Array.isArray(row) &&
      row.length === rows[0].length &&
      row.every((cell) => typeof cell === 'string'),
  );
const strings = (list) =>
  Array.isArray(list) && list.length > 0 && list.every((v) => typeof v === 'string');
const numbers = (list) => Array.isArray(list) && list.length > 0 && list.every(Number.isFinite);
function validLab(b) {
  if (!validName(b.title)) return false;
  for (const key of ['prompt', 'notes', 'why'])
    if (b[key] != null && typeof b[key] !== 'string') return false;
  for (const key of ['fields', 'options', 'names'])
    if (b[key] != null && !strings(b[key])) return false;
  if (b.targets != null && !numbers(b.targets)) return false;
  const { names = [], options = [], fields = [], targets = [], values = [], rows = [] } = b;
  if (!Array.isArray(rows) || !Array.isArray(values)) return false;
  const points = () => values.length > 0 && values.every((row) => numbers(row) && row.length === 2);
  const option = (i) => Number.isInteger(i) && i >= 0 && i < options.length;
  switch (b.mode) {
    case 'loss':
    case 'scale':
    case 'noise':
      return true;
    case 'line':
    case 'fit':
    case 'split':
      return names.length >= 2 && values.length >= 2 && points();
    case 'complex':
      return names.length === 2 && points() && new Set(values.map((row) => row[0])).size >= 9;
    case 'sigmoid':
      return names.length === 2;
    case 'pipeline':
      return (
        fields.length === 2 &&
        names.length === 5 &&
        options.length === 5 &&
        Number.isFinite(Number(b.config?.point)) &&
        targets.length > 0 &&
        targets.every((i) => Number.isInteger(i) && i >= 0 && i < values.length) &&
        values.length >= targets.length + 2 &&
        values.every(
          (row) =>
            Array.isArray(row) &&
            (row[0] === null || Number.isFinite(row[0])) &&
            Number.isFinite(row[1]),
        ) &&
        new Set(
          values.filter((row, i) => !targets.includes(i) && row[0] !== null).map((row) => row[0]),
        ).size >= 2
      );
    case 'coin':
      return (
        names.length > 0 &&
        values.length === 2 &&
        values.every(numbers) &&
        values[0].length === names.length &&
        values[1].length === 2 &&
        values[1][1] > 0
      );
    case 'threshold':
      return names.length === 4 && values.length === 2 && values.every(numbers);
    case 'rain':
      return (
        options.length === 2 &&
        targets.length === 3 &&
        [0, 1].includes(b.goal) &&
        validRows(rows) &&
        rows[0].length === 5 &&
        rows.every(
          (r) =>
            r.every((x) => Number.isFinite(parseFloat(x))) &&
            +r[1] >= 0 &&
            +r[2] >= 0 &&
            +r[1] + +r[2] <= 1000,
        )
      );
    case 'folds':
      return (
        names.length > 0 &&
        targets.length === 3 &&
        values.length === names.length &&
        values.every((row) => numbers(row) && row.length === 5)
      );
    case 'rolling':
      return numbers(values[0]) && values[0].length === 4 && values[0][3] > 0;
    case 'choose':
      return option(b.answer);
    case 'select':
      return numbers(b.correct) && b.correct.every(option);
    case 'order':
    case 'check':
      return options.length > 0;
    case 'residual':
      return rows.length > 0 && rows.every((row) => numbers(row) && row.length === 2);
    case 'notes':
    case 'groups':
      return fields.length > 0;
    case 'estimate':
      return (
        fields.length > 0 &&
        targets.length === fields.length &&
        (b.tolerance == null || Number.isFinite(b.tolerance))
      );
    case 'match':
    case 'encode':
      return fields.length > 0 && targets.length === fields.length && targets.every(option);
    default:
      return false;
  }
}
const validBlock = (b, pack) => {
  if (!types.has(b?.type)) return false;
  if (b.media && (!/^\d+$/.test(b.media) || !Object.hasOwn(pack.images, b.media))) return false;
  if (
    b.rich &&
    (!Array.isArray(b.rich) || !b.rich.every((pair) => strings(pair) && pair.length === 2))
  )
    return false;
  if (b.link && typeof b.link !== 'string') return false;
  if (b.type === 'img') return !!b.media && typeof b.text === 'string';
  if (b.type === 'table') return validRows(b.rows);
  if (b.type === 'lab') return validLab(b);
  if (b.type === 'project') return true;
  if (b.type === 'file')
    return /^[\w-]+\.csv$/.test(b.text) && Object.hasOwn(pack.downloads, b.text);
  return typeof b.text === 'string';
};
function validate(pack) {
  const ids = new Set();
  if (
    pack?.version !== 1 ||
    !validName(pack.title) ||
    !Array.isArray(pack.weeks) ||
    !pack.weeks.length ||
    !pack.weeks.every(validName) ||
    !pack.images ||
    !pack.downloads ||
    !Object.values(pack.images).every(
      (x) => typeof x === 'string' && /^UklGR[0-9a-zA-Z+/=]+$/.test(x),
    ) ||
    !Object.values(pack.downloads).every((x) => typeof x === 'string') ||
    !Array.isArray(pack.items) ||
    !pack.items.length
  )
    return false;
  return pack.items.every((i) => {
    if (
      !validName(i?.title) ||
      typeof i.id !== 'string' ||
      !itemKey.test(i.id) ||
      ids.has(i.id) ||
      !Number.isInteger(i.week) ||
      i.week < 1 ||
      i.week > pack.weeks.length ||
      !['article', 'activity', 'project', 'video'].includes(i.kind)
    )
      return false;
    ids.add(i.id);
    return (
      Array.isArray(i.pages) &&
      i.pages.length &&
      i.pages.every(
        (p) =>
          validName(p?.title) &&
          Array.isArray(p.blocks) &&
          p.blocks.every((b) => validBlock(b, pack)),
      )
    );
  });
}

// The course is account-gated. Never import its JSON from a client module or serve the data directory.
export function mountStudy({ app, db, requireAdmin, requireLearner, fail, videoUrl, path }) {
  db.exec(
    'CREATE TABLE IF NOT EXISTS study_progress (user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, item TEXT NOT NULL, page INTEGER NOT NULL, done INTEGER NOT NULL DEFAULT 0, changed INTEGER NOT NULL, PRIMARY KEY(user_id,item));' +
      "CREATE TABLE IF NOT EXISTS study_settings (item TEXT PRIMARY KEY, published INTEGER NOT NULL DEFAULT 1, video TEXT NOT NULL DEFAULT '')",
  );
  const load = db.prepare("SELECT value FROM settings WHERE key='course-pack'").get();
  const file =
    path === false ? null : resolve(path || process.env.COURSE_PACK || 'data/course.json');
  let pack = load
    ? JSON.parse(load.value)
    : file && existsSync(file)
      ? JSON.parse(readFileSync(file, 'utf8'))
      : null;
  if (pack && !validate(pack)) throw new Error('The private course file could not be read.');
  const settings = db.prepare('SELECT * FROM study_settings WHERE item=?');
  const progress = db.prepare(
    'SELECT item,page,done,changed FROM study_progress WHERE user_id=? ORDER BY changed DESC',
  );
  function catalog(user, admin = false) {
    if (!pack) return null;
    const options = new Map(
      db
        .prepare('SELECT * FROM study_settings')
        .all()
        .map((o) => [o.item, o]),
    );
    const items = pack.items
      .filter((i) => admin || options.get(i.id)?.published !== 0)
      .map(({ week, id, kind, title, pages }) => {
        const o = options.get(id);
        return {
          week,
          id,
          kind,
          title,
          ready: kind !== 'video' || !!o?.video,
          pages: pages.map((p) => ({
            title: p.title,
            activities: p.blocks.filter((b) => b.type === 'lab').map((b) => b.title),
          })),
          ...(admin ? { published: o?.published !== 0, video: o?.video || '' } : {}),
        };
      });
    const ids = new Set(items.filter((i) => i.ready).map((i) => i.id));
    return {
      title: pack.title,
      weeks: pack.weeks,
      items,
      progress: progress.all(user.id).filter((r) => ids.has(r.item)),
    };
  }
  function find(id, admin = false) {
    const item = pack?.items.find((i) => i.id === id);
    if (!item || (!admin && settings.get(id)?.published === 0))
      throw fail(404, 'This lesson is not available.');
    return item;
  }
  app.get('/api/study/:id', requireLearner, (req, res) => {
    const item = find(req.params.id);
    const images = {},
      downloads = {};
    for (const page of item.pages)
      for (const b of page.blocks) {
        if (b.media) images[b.media] = pack.images[b.media];
        if (b.type === 'file') downloads[b.text] = pack.downloads[b.text];
      }
    res.json({ ...item, images, downloads, video: settings.get(item.id)?.video || '' });
  });
  app.post('/api/study/:id/progress', requireLearner, (req, res) => {
    const item = find(req.params.id);
    const { page, done } = req.body || {};
    if (
      !Number.isInteger(page) ||
      !item.pages[page] ||
      typeof done !== 'boolean' ||
      (done && page !== item.pages.length - 1) ||
      (item.kind === 'video' && !settings.get(item.id)?.video)
    )
      throw fail(400, 'Choose an available section.');
    db.prepare(
      'INSERT INTO study_progress (user_id,item,page,done,changed) VALUES (?,?,?,?,?) ON CONFLICT(user_id,item) DO UPDATE SET page=excluded.page,done=MAX(done,excluded.done),changed=excluded.changed',
    ).run(req.user.id, item.id, page, Number(done), Date.now());
    res.json({ ok: true });
  });
  app.patch('/api/admin/study/:id', requireAdmin, (req, res) => {
    const item = find(req.params.id, true);
    if (typeof req.body.published !== 'boolean')
      throw fail(400, 'Choose whether to publish this lesson.');
    const video = item.kind === 'video' ? videoUrl(req.body.video) : '';
    db.prepare(
      'INSERT INTO study_settings(item,published,video) VALUES(?,?,?) ON CONFLICT(item) DO UPDATE SET published=excluded.published,video=excluded.video',
    ).run(item.id, Number(req.body.published), video);
    res.json({ ok: true });
  });
  app.post('/api/admin/course-pack', requireAdmin, express.json({ limit: '12mb' }), (req, res) => {
    if (!validate(req.body)) throw fail(400, 'Choose a complete course JSON file.');
    db.prepare(
      "INSERT INTO settings(key,value) VALUES('course-pack',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value",
    ).run(JSON.stringify(req.body));
    pack = req.body;
    res.json({ ok: true });
  });
  function roster(rows) {
    if (!pack) return rows;
    const ids = new Set(
      catalog({ id: '' })
        .items.filter((i) => i.ready)
        .map((i) => i.id),
    );
    return rows.map((row) => ({
      ...row,
      completed: progress.all(row.id).filter((p) => p.done && ids.has(p.item)).length,
    }));
  }
  return { catalog, roster };
}
