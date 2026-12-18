// Sends phone notifications. Called only by the database (see migration 009), which passes
// the recipient's subscriptions and what happened. Protected by a shared secret.
import { send, type Subscription } from "./webpush.ts";

type Sub = Subscription & { lang: string };
type Event = { subs: Sub[]; kind: string; data: Record<string, string | number> };

const TEXT: Record<string, Record<string, [string, string]>> = {
  en: {
    booking: ["📅 New booking", "{name} booked “{title}” for {days} days."], message: ["💬 {name}", "{body}"], support: ["LEND", "The LEND team replied: {body}"],
    alert: ["🔔 Just listed: {title}", "Matches your alert “{query}”. ₼{price}/day. Tap to see it."],
    offer: ["🙋 {name} can help", "{name} has “{title}” for your request “{what}”. Tap to see it."],
    pickup_renter: ["📦 Pickup today", "Today you collect “{title}”. Show your code to {name}."],
    pickup_owner: ["📦 Handover today", "{name} collects “{title}” today. Ask for their 6-digit code."],
    return_renter: ["⏰ Return tomorrow", "“{title}” goes back to {name} tomorrow. Return on time for +50 points."],
    return_owner: ["⏰ Return tomorrow", "{name} returns “{title}” tomorrow. Enter their code when you get it back."],
  },
  az: {
    booking: ["📅 Yeni sifariş", "{name} “{title}” əşyasını {days} günlük sifariş etdi."], message: ["💬 {name}", "{body}"], support: ["LEND", "LEND komandası cavab verdi: {body}"],
    alert: ["🔔 Yeni elan: {title}", "“{query}” bildirişinizə uyğundur. Gündəlik ₼{price}. Baxmaq üçün toxunun."],
    offer: ["🙋 {name} kömək edə bilər", "“{what}” sorğunuz üçün {name} “{title}” təklif edir. Baxmaq üçün toxunun."],
    pickup_renter: ["📦 Bu gün götürmə günüdür", "Bu gün “{title}” əşyasını götürürsünüz. Kodunuzu sahibinə göstərin."],
    pickup_owner: ["📦 Bu gün təhvil günüdür", "{name} bu gün “{title}” əşyasını götürəcək. 6 rəqəmli kodu soruşun."],
    return_renter: ["⏰ Sabah qaytarma günüdür", "“{title}” sabah sahibinə qaytarılmalıdır. Vaxtında qaytarın, +50 xal qazanın."],
    return_owner: ["⏰ Sabah qaytarılır", "{name} sabah “{title}” əşyasını qaytaracaq. Geri alanda kodunu daxil edin."],
  },
  ru: {
    booking: ["📅 Новая бронь", "{name} забронировал(а) «{title}» на {days} дн."], message: ["💬 {name}", "{body}"], support: ["LEND", "Команда LEND ответила: {body}"],
    alert: ["🔔 Новое объявление: {title}", "Подходит под ваше оповещение «{query}». ₼{price} в день. Нажмите, чтобы посмотреть."],
    offer: ["🙋 {name} может помочь", "На ваш запрос «{what}» {name} предлагает «{title}». Нажмите, чтобы посмотреть."],
    pickup_renter: ["📦 Сегодня получение", "Сегодня вы забираете «{title}». Покажите код владельцу."],
    pickup_owner: ["📦 Сегодня передача", "{name} сегодня забирает «{title}». Спросите 6-значный код."],
    return_renter: ["⏰ Возврат завтра", "Завтра нужно вернуть «{title}». Верните вовремя и получите +50 баллов."],
    return_owner: ["⏰ Возврат завтра", "{name} завтра возвращает «{title}». Введите код, когда получите вещь."],
  },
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
  const data = { ...ev.data, body: clip(String(ev.data.body ?? ""), 120), title: clip(String(ev.data.title ?? ""), 60), what: clip(String(ev.data.what ?? ""), 60) };
  const results = await Promise.all((ev.subs || []).map(async sub => {
    const pair = (TEXT[sub.lang] || TEXT.az)[ev.kind] || TEXT.en[ev.kind];
    if (!pair) return { endpoint: sub.endpoint, status: 0, error: "unknown kind" };
    const [title, body] = pair;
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
