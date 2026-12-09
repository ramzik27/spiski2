// Запись: создать/заменить (set), изменить поля (update), удалить (delete)
const COLLS = new Set(['lists', 'items']);
const ID_RE = /^[A-Za-z0-9_-]{1,64}$/;

const bad = (msg) => Response.json({ error: msg }, { status: 400 });

export async function onRequestPost({ request, env }) {
  let b;
  try { b = await request.json(); } catch (e) { return bad('json'); }
  if (!b || !COLLS.has(b.coll) || !ID_RE.test(String(b.id || ''))) return bad('args');

  if (b.op === 'delete') {
    await env.DB.prepare('DELETE FROM docs WHERE coll = ?1 AND id = ?2').bind(b.coll, b.id).run();
    return Response.json({ ok: true });
  }
  if (b.op !== 'set' && b.op !== 'update') return bad('op');
  if (!b.data || typeof b.data !== 'object' || Array.isArray(b.data)) return bad('data');
  const body = JSON.stringify(b.data);
  if (body.length > 20000) return bad('size');
  const now = Date.now();

  if (b.op === 'set') {
    await env.DB.prepare(
      'INSERT INTO docs (coll, id, data, updated) VALUES (?1, ?2, ?3, ?4) ' +
      'ON CONFLICT(coll, id) DO UPDATE SET data = excluded.data, updated = excluded.updated'
    ).bind(b.coll, b.id, body, now).run();
  } else {
    const res = await env.DB.prepare(
      'UPDATE docs SET data = json_patch(data, ?3), updated = ?4 WHERE coll = ?1 AND id = ?2'
    ).bind(b.coll, b.id, body, now).run();
    if (!res.meta || res.meta.changes === 0) return Response.json({ error: 'not found' }, { status: 404 });
  }
  return Response.json({ ok: true });
}
