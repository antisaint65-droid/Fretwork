// Fretwork lab relay (Cloudflare Worker).
// Lets friends use your private fretwork-lab with an invite code. Your GitHub key stays here, never in the app.
// Settings → Variables and Secrets:
//   GH_TOKEN  (Secret)  your fine-grained GitHub token for fretwork-lab
//   INVITES   (Text)    invite codes and songs per day, e.g.  ROCKS:3, MIKE:5
//   GH_REPO   (Text, optional)  defaults to antisaint65-droid/fretwork-lab
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET,POST,OPTIONS", "Access-Control-Allow-Headers": "Content-Type,X-Invite,X-Len" };
const json = (o, s) => new Response(JSON.stringify(o), { status: s || 200, headers: { ...CORS, "Content-Type": "application/json" } });
const repo = env => env.GH_REPO || "antisaint65-droid/fretwork-lab";
const gh = (env, path, init) => fetch("https://api.github.com/repos/" + repo(env) + path, { ...(init || {}), headers: { Authorization: "Bearer " + env.GH_TOKEN, "User-Agent": "fretwork-relay", "X-GitHub-Api-Version": "2022-11-28", Accept: "application/vnd.github+json", ...((init || {}).headers || {}) } });
function invites(env) { const m = {}; String(env.INVITES || "").split(",").forEach(p => { const [c, n] = p.split(":").map(x => (x || "").trim()); if (c) m[c.toUpperCase()] = Math.max(1, parseInt(n || "3", 10) || 3); }); return m; }
async function tag(code) { const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("fw:" + code)); return [...new Uint8Array(h)].slice(0, 4).map(b => b.toString(16).padStart(2, "0")).join(""); }
const day = () => new Date().toISOString().slice(0, 10).replace(/-/g, "");
const b64 = s => btoa(unescape(encodeURIComponent(s)));
export default {
  async fetch(req, env) {
    if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
    const url = new URL(req.url), code = String(req.headers.get("X-Invite") || url.searchParams.get("code") || "").trim().toUpperCase();
    const inv = invites(env);
    if (!env.GH_TOKEN) return json({ error: "The relay isn't set up yet (missing GH_TOKEN)." }, 500);
    if (!code || !inv[code]) return json({ error: "That invite code isn't valid." }, 403);
    const t = await tag(code), today = day(), limit = inv[code];
    const used = async () => { const r = await gh(env, "/contents/jobs"); if (!r.ok) return 0; const list = await r.json(); return list.filter(f => f.name.startsWith("g" + t + "-" + today)).length; };
    const own = id => /^g[0-9a-f]{8}-\d{8}-[a-z0-9]+$/.test(id) && id.startsWith("g" + t + "-");
    if (url.pathname === "/ping") { const u = await used(); return json({ ok: true, limit, left: Math.max(0, limit - u) }); }
    if (url.pathname === "/job" && req.method === "POST") {
      const u = await used(); if (u >= limit) return json({ error: "You've made " + limit + " tabs today. Try again tomorrow." }, 429);
      const ext = (url.searchParams.get("ext") || "webm").replace(/[^a-z0-9]/gi, "").slice(0, 5) || "webm";
      const len = parseInt(req.headers.get("X-Len") || "0", 10); if (!len || len > 40 * 1024 * 1024) return json({ error: "That recording is too big." }, 413);
      const id = "g" + t + "-" + today + "-" + Math.random().toString(36).slice(2, 8);
      const meta = { title: (url.searchParams.get("title") || "My recording").slice(0, 120), artist: (url.searchParams.get("artist") || "").slice(0, 120), at: Date.now(), guest: true };
      const tun = (url.searchParams.get("tuning") || "").replace(/[^A-Za-z0-9#\s-]/g, "").slice(0, 40);
      if (tun) { meta.tuning = tun; meta.capo = Math.max(0, Math.min(12, parseInt(url.searchParams.get("capo") || "0", 10) || 0)); }
      let r = await gh(env, "/contents/jobs/" + id + "/job.json", { method: "PUT", body: JSON.stringify({ message: "guest job " + id, content: b64(JSON.stringify(meta)) }) });
      if (!r.ok) return json({ error: "GitHub said " + r.status + " (job)." }, 502);
      // the app sends the recording already in base64; it is streamed straight through to GitHub (no heavy work here)
      const pre = new TextEncoder().encode('{"message":"guest input ' + id + '","content":"'), post = new TextEncoder().encode('"}');
      const { readable, writable } = new FixedLengthStream(pre.length + len + post.length);
      (async () => { const w = writable.getWriter(); await w.write(pre); const rd = req.body.getReader(); for (;;) { const { done, value } = await rd.read(); if (done) break; await w.write(value); } await w.write(post); await w.close(); })();
      r = await gh(env, "/contents/jobs/" + id + "/input." + ext, { method: "PUT", body: readable, headers: { "Content-Type": "application/json" } });
      if (!r.ok) return json({ error: "GitHub said " + r.status + " (recording)." }, 502);
      return json({ id, left: Math.max(0, limit - u - 1) });
    }
    const id = url.searchParams.get("id") || "";
    if (!own(id)) return json({ error: "Not your job." }, 403);
    if (url.pathname === "/status") {
      const out = await gh(env, "/contents/jobs/" + id + "/out");
      if (out.ok) { const names = (await out.json()).map(f => f.name); if (names.includes("meta.json")) return json({ st: "ready" }); if (names.includes("error.txt")) return json({ st: "error" }); }
      const s = await gh(env, "/contents/jobs/" + id + "/status.json", { headers: { Accept: "application/vnd.github.raw+json" } });
      if (s.ok) { try { return json({ st: (await s.json()).stage || "queued" }); } catch (e) {} }
      return json({ st: "queued" });
    }
    if (url.pathname === "/file") {
      const name = url.searchParams.get("name") || ""; if (!/^(tab\.gp5|meta\.json|guitar\.mp3|backing\.mp3|error\.txt)$/.test(name)) return json({ error: "Unknown file." }, 400);
      const r = await gh(env, "/contents/jobs/" + id + "/out/" + name, { headers: { Accept: "application/vnd.github.raw+json" } });
      if (!r.ok) return json({ error: "Not ready." }, r.status === 404 ? 404 : 502);
      return new Response(r.body, { headers: { ...CORS, "Content-Type": r.headers.get("Content-Type") || "application/octet-stream" } });
    }
    return json({ error: "Unknown path." }, 404);
  }
};
