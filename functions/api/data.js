// Отдаёт все списки и записи одним ответом
export async function onRequestGet({ env }) {
  const { results } = await env.DB.prepare('SELECT coll, id, data FROM docs').all();
  const out = { lists: [], items: [] };
  for (const r of results) {
    if (!out[r.coll]) continue;
    try { out[r.coll].push({ id: r.id, data: JSON.parse(r.data) }); } catch (e) {}
  }
  return new Response(JSON.stringify(out), {
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' }
  });
}
