// Проверка кода доступа для всех запросов /api/*
function same(a, b) {
  let diff = a.length ^ b.length;
  const n = Math.max(a.length, b.length);
  for (let i = 0; i < n; i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return diff === 0;
}

export async function onRequest({ request, env, next }) {
  if (!env.ACCESS_CODE) {
    return Response.json({ error: 'ACCESS_CODE не задан' }, { status: 500 });
  }
  const code = request.headers.get('x-access-code') || '';
  if (!same(code, String(env.ACCESS_CODE))) {
    return Response.json({ error: 'unauthorized' }, { status: 401 });
  }
  return next();
}
