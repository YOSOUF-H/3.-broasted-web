const KEY = "broasted-request";

/** نفس الطلب يحمل نفس المعرّف عند إعادة المحاولة، حتى بعد تحديث الصفحة. */
export function withRequestId(payload: object) {
  const key = JSON.stringify(payload);
  let id = "";
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || "null");
    if (saved?.key === key) id = saved.id;
  } catch {}
  id ||= crypto.randomUUID();
  try { localStorage.setItem(KEY, JSON.stringify({ key, id })); } catch {}
  return JSON.stringify({ ...payload, request_id: id });
}
export function clearRequestId() {
  try { localStorage.removeItem(KEY); } catch {}
}
