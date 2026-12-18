// Sends phone notifications. Called only by the database (see migration 009), which passes
// the recipient's subscriptions and what happened. Protected by a shared secret.
import { send, type Subscription } from "./webpush.ts";

type Sub = Subscription & { lang: string };
type Event = { subs: Sub[]; kind: "booking" | "message" | "support"; data: Record<string, string | number> };

const TEXT: Record<string, Record<string, [string, string]>> = {
  en: { booking: ["📅 New booking", "{name} booked “{title}” for {days} days."], message: ["💬 {name}", "{body}"], support: ["LEND", "The LEND team replied: {body}"] },
  az: { booking: ["📅 Yeni sifariş", "{name} “{title}” əşyasını {days} günlük sifariş etdi."], message: ["💬 {name}", "{body}"], support: ["LEND", "LEND komandası cavab verdi: {body}"] },
  ru: { booking: ["📅 Новая бронь", "{name} забронировал(а) «{title}» на {days} дн."], message: ["💬 {name}", "{body}"], support: ["LEND", "Команда LEND ответила: {body}"] },
};
const fill = (s: string, d: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(d[k] ?? ""));
const clip = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + "…" : s);

Deno.serve(async req => {
  if (req.method !== "POST" || req.headers.get("x-push-secret") !== Deno.env.get("PUSH_SECRET")) {
    return new Response("Forbidden", { status: 403 });
  }
  const vapid = {
    publicKey: Deno.env.get("VAPID_PUBLIC_KEY")!,
    privateJwk: JSON.parse(Deno.env.get("VAPID_PRIVATE_JWK")!),
    subject: Deno.env.get("VAPID_SUBJECT") || "mailto:noreply@example.com",
  };
  const ev = (await req.json()) as Event;
  const data = { ...ev.data, body: clip(String(ev.data.body ?? ""), 120) };
  const results = await Promise.all((ev.subs || []).map(async sub => {
    const [title, body] = (TEXT[sub.lang] || TEXT.az)[ev.kind];
    const payload = JSON.stringify({ title: fill(title, data), body: fill(body, data), url: String(ev.data.url || "/"), tag: `${ev.kind}-${ev.data.ref ?? ""}` });
    try { return { endpoint: sub.endpoint, status: await send(sub, payload, vapid) }; }
    catch (e) { return { endpoint: sub.endpoint, status: 0, error: String(e) }; }
  }));
  // Forget devices the push service says are gone (app uninstalled, notifications turned off).
  const gone = results.filter(r => r.status === 404 || r.status === 410).map(r => r.endpoint);
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (gone.length && key) {
    const list = gone.map(e => `"${e.replace(/"/g, "")}"`).join(",");
    await fetch(`${Deno.env.get("SUPABASE_URL")}/rest/v1/push_subscriptions?endpoint=in.(${encodeURIComponent(list)})`, {
      method: "DELETE", headers: { apikey: key, Authorization: `Bearer ${key}` },
    }).catch(() => {});
  }
  return Response.json({ results });
});
