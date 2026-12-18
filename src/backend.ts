// Talks to LEND's Supabase project: accounts, listings, bookings, chat and Ask Baku.
// The real backend is used on the website (vercel.app, localhost). Inside Claude's
// preview the app runs in demo mode, because that page cannot reach other servers.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { SUPABASE_URL, SUPABASE_KEY } from "./supabase-config";

export const LIVE = typeof location !== "undefined"
  && /(\.vercel\.app|\.lend\.az|^lend\.az|^localhost|^127\.0\.0\.1)$/.test(location.hostname);

let client: SupabaseClient | null = null;
export const sb = (): SupabaseClient => {
  if (!client) client = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: true, autoRefreshToken: true } });
  return client;
};

// App ids for real listings start at 100000 so they never clash with the example items.
export const ID_OFFSET = 100000;
export const toAppId = (dbId: number) => ID_OFFSET + dbId;
export const toDbId = (appId: number) => appId - ID_OFFSET;
export const isReal = (appId: number) => appId >= ID_OFFSET && appId < ID_OFFSET * 10;

const fail = (error: any) => {
  if (!error) return;
  const m = error.message || String(error);
  if (/RATE_LIMIT/.test(m)) throw new Error("You're doing that too often. Please wait a little and try again.");
  if (/BANNED/.test(m)) throw new Error("Your account is blocked. Contact LEND through Help if you think this is a mistake.");
  throw new Error(m);
};

// ── Accounts ─────────────────────────────────────────────────────────────────
export async function signUp(name: string, email: string, password: string) {
  const { data, error } = await sb().auth.signUp({ email, password, options: { data: { name } } });
  fail(error);
  return data.session;
}
export async function signIn(email: string, password: string) {
  const { data, error } = await sb().auth.signInWithPassword({ email, password });
  fail(error);
  return data.session;
}
export const signOut = () => sb().auth.signOut();

// Password reset: email a link that brings the person back to LEND to choose a new password.
export async function sendPasswordReset(email: string) {
  const { error } = await sb().auth.resetPasswordForEmail(email, { redirectTo: location.origin + "/" });
  fail(error);
}
export async function setNewPassword(password: string) {
  const { error } = await sb().auth.updateUser({ password });
  fail(error);
}

// Opens Google's sign-in page, then comes back to the same LEND address.
export async function signInWithGoogle() {
  const { error } = await sb().auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: location.origin + location.pathname, queryParams: { prompt: "select_account" } },
  });
  fail(error);
}

export async function getProfile(id: string) {
  const { data, error } = await sb().from("profiles").select("id, name, points, created_at, avatar_url, is_admin, banned").eq("id", id).single();
  fail(error);
  return data;
}

// ── Listings ─────────────────────────────────────────────────────────────────
const LISTING_COLS = "id, owner_id, title, description, cat, city, metro, price, price_week, price_month, monthly, deposit, retail, rules, photo_url, video_url, active, created_at, owner:profiles!listings_owner_id_fkey(name, created_at, avatar_url)";

export async function fetchListings() {
  const { data, error } = await sb().from("listings").select(LISTING_COLS).eq("active", true).order("created_at", { ascending: false }).limit(200);
  fail(error);
  return data || [];
}

export async function fetchListing(dbId: number) {
  const { data, error } = await sb().from("listings").select(LISTING_COLS).eq("id", dbId).eq("active", true).maybeSingle();
  fail(error);
  return data;
}

export async function bookedDates(dbId: number) {
  const { data, error } = await sb().rpc("booked_ranges", { lid: dbId });
  fail(error);
  const out: string[] = [];
  for (const r of data || []) {
    for (let d = new Date(r.start_date + "T00:00:00"); d <= new Date(r.end_date + "T00:00:00"); d.setDate(d.getDate() + 1)) {
      out.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`);
    }
  }
  return out;
}

// Upload a photo (data URL) or video (blob URL) into the person's own folder.
// Phone photos are often 3–8 MB. Shrink them to at most 1600 px as JPEG before uploading:
// faster uploads on mobile data, faster loading for renters, and much less storage.
async function shrinkPhoto(blob: Blob): Promise<Blob> {
  if (!blob.type.startsWith("image/") || blob.type === "image/gif" || typeof createImageBitmap !== "function") return blob;
  try {
    const img = await createImageBitmap(blob, { imageOrientation: "from-image" } as ImageBitmapOptions);
    const scale = Math.min(1, 1600 / Math.max(img.width, img.height));
    if (scale === 1 && blob.size < 900_000) { img.close(); return blob; }
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.width * scale); canvas.height = Math.round(img.height * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) return blob;
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height); img.close();
    const out: Blob | null = await new Promise(res => canvas.toBlob(res, "image/jpeg", 0.82));
    return out && out.size < blob.size ? out : blob;
  } catch { return blob; }
}

export async function uploadMedia(userId: string, url: string) {
  const blob = await shrinkPhoto(await (await fetch(url)).blob());
  const ext = (blob.type.split("/")[1] || "bin").replace("quicktime", "mov").replace("jpeg", "jpg");
  const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await sb().storage.from("listing-media").upload(path, blob, { contentType: blob.type, upsert: false });
  fail(error);
  return sb().storage.from("listing-media").getPublicUrl(path).data.publicUrl;
}

export async function createListing(row: Record<string, unknown>) {
  const { data, error } = await sb().from("listings").insert(row).select(LISTING_COLS).single();
  fail(error);
  return data;
}

export async function updateListing(dbId: number, fields: Record<string, unknown>) {
  const { data, error } = await sb().from("listings").update(fields).eq("id", dbId).select(LISTING_COLS).single();
  fail(error);
  return data;
}

// Days the owner marked as unavailable.
export async function fetchBlocks(dbId: number) {
  const { data, error } = await sb().from("listing_blocks").select("day").eq("listing_id", dbId);
  fail(error);
  return (data || []).map(r => r.day as string);
}
export async function saveBlocks(dbId: number, add: string[], remove: string[]) {
  if (add.length) { const { error } = await sb().from("listing_blocks").insert(add.map(day => ({ listing_id: dbId, day }))); fail(error); }
  if (remove.length) { const { error } = await sb().from("listing_blocks").delete().eq("listing_id", dbId).in("day", remove); fail(error); }
}

export async function setListingActive(dbId: number, active: boolean) {
  const { error } = await sb().from("listings").update({ active }).eq("id", dbId);
  fail(error);
}

// ── Bookings ─────────────────────────────────────────────────────────────────
export async function createBooking(dbListingId: number, start: string, end: string, delivery: boolean) {
  const { data, error } = await sb().from("bookings")
    .insert({ listing_id: dbListingId, start_date: start, end_date: end, delivery })
    .select("id, days, total, status").single();
  if (error) {
    if ((error as any).code === "23P01") throw new Error("DATES_TAKEN");
    if ((error as any).code === "22023") throw new Error("TOO_LONG");
    fail(error);
  }
  const code = await bookingCode(data!.id);
  return { ...data!, code };
}

export async function bookingCode(bookingId: number) {
  const { data, error } = await sb().from("booking_codes").select("code").eq("booking_id", bookingId).single();
  fail(error);
  return data!.code as string;
}

const BOOKING_COLS = "id, listing_id, renter_id, start_date, end_date, delivery, days, total, status, picked_up_at, returned_at, pickup_photos, rating, created_at, listing:listings!inner(" + LISTING_COLS + "), renter:profiles!bookings_renter_id_fkey(name)";

export async function myRentals(userId: string) {
  const { data, error } = await sb().from("bookings").select(BOOKING_COLS).eq("renter_id", userId).order("created_at", { ascending: false });
  fail(error);
  return data || [];
}

export async function rentalsOfMyItems(userId: string) {
  const { data, error } = await sb().from("bookings").select(BOOKING_COLS).eq("listing.owner_id", userId).order("created_at", { ascending: false });
  fail(error);
  return data || [];
}

export async function confirmHandover(bookingId: number, code: string) {
  const { data, error } = await sb().rpc("confirm_handover", { bid: bookingId, entered: code });
  fail(error);
  return data as string;
}
export async function cancelBooking(bookingId: number) {
  const { error } = await sb().rpc("cancel_booking", { bid: bookingId });
  fail(error);
}
export async function setPickupPhoto(bookingId: number, slot: number, url: string) {
  const { error } = await sb().rpc("set_pickup_photo", { bid: bookingId, slot, url });
  fail(error);
}
export async function rateBooking(bookingId: number, stars: number) {
  const { error } = await sb().rpc("rate_booking", { bid: bookingId, stars });
  fail(error);
}

export async function bookingStatus(bookingId: number) {
  const { data, error } = await sb().from("bookings").select("id, status, picked_up_at").eq("id", bookingId).single();
  fail(error);
  return data;
}

// Live updates for one booking (the owner scanning the code changes its status).
export function watchBooking(bookingId: number, onChange: (row: any) => void) {
  const ch = sb().channel(`booking-${bookingId}`)
    .on("postgres_changes", { event: "UPDATE", schema: "public", table: "bookings", filter: `id=eq.${bookingId}` }, p => onChange(p.new))
    .subscribe();
  return () => { sb().removeChannel(ch); };
}

// ── Chat ─────────────────────────────────────────────────────────────────────
export async function fetchMessages(dbListingId: number, renterId: string) {
  const { data, error } = await sb().from("messages").select("id, sender_id, body, created_at")
    .eq("listing_id", dbListingId).eq("renter_id", renterId).order("created_at");
  fail(error);
  return data || [];
}
export async function sendMessage(dbListingId: number, renterId: string, body: string) {
  const { error } = await sb().from("messages").insert({ listing_id: dbListingId, renter_id: renterId, body });
  fail(error);
}
export function watchMessages(dbListingId: number, renterId: string, onNew: (row: any) => void) {
  const ch = sb().channel(`chat-${dbListingId}-${renterId}`)
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: `listing_id=eq.${dbListingId}` }, p => {
      if ((p.new as any).renter_id === renterId) onNew(p.new);
    })
    .subscribe();
  return () => { sb().removeChannel(ch); };
}
// All conversations I'm part of, newest first, one entry per (listing, renter).
export async function myConversations() {
  const { data, error } = await sb().from("messages")
    .select("listing_id, renter_id, sender_id, body, created_at, renter:profiles!messages_renter_id_fkey(name)")
    .order("created_at", { ascending: false }).limit(300);
  fail(error);
  const seen = new Set<string>(); const out: any[] = [];
  for (const m of data || []) {
    const k = `${m.listing_id}:${m.renter_id}`;
    if (!seen.has(k)) { seen.add(k); out.push(m); }
  }
  return out;
}

// ── Ask Baku ─────────────────────────────────────────────────────────────────
export async function fetchRequests() {
  const { data, error } = await sb().from("requests")
    .select("id, user_id, what, when_key, metro, budget, created_at, author:profiles!requests_user_id_fkey(name), offers(user_id, listing_id, created_at, helper:profiles(name), listing:listings(id, title, price, photo_url, active))")
    .order("created_at", { ascending: false }).limit(50);
  fail(error);
  return data || [];
}
export async function postRequest(row: { what: string; when_key: string; metro: string; budget: number }) {
  const { error } = await sb().from("requests").insert(row);
  fail(error);
}
export async function offerHelp(requestId: number, listingId: number | null = null) {
  const { error } = await sb().from("offers").insert({ request_id: requestId, listing_id: listingId });
  if (error && (error as any).code !== "23505") fail(error);
}

// ── "Notify me when it's listed" ─────────────────────────────────────────────
export async function fetchAlerts() {
  const { data, error } = await sb().from("search_alerts").select("id, query, cat, created_at").order("created_at", { ascending: false });
  fail(error);
  return data || [];
}
export async function addAlert(query: string, cat: string | null) {
  const { data, error } = await sb().from("search_alerts").insert({ query: query.trim().toLowerCase().slice(0, 60), cat }).select("id, query, cat, created_at").single();
  if (error && (error as any).code === "23505") return null;
  if (error && (error as any).code === "42501") throw new Error("You can keep up to 10 alerts. Remove one first.");
  fail(error);
  return data;
}
export async function removeAlert(id: number) {
  const { error } = await sb().from("search_alerts").delete().eq("id", id);
  fail(error);
}

// ── Support chat with the LEND team ──────────────────────────────────────────
export async function fetchSupport(userId: string) {
  const { data, error } = await sb().from("support_messages").select("id, user_id, from_team, body, created_at").eq("user_id", userId).order("created_at");
  fail(error);
  return data || [];
}
export async function sendSupport(userId: string, body: string, fromTeam = false) {
  const { error } = await sb().from("support_messages").insert({ user_id: userId, body, from_team: fromTeam });
  fail(error);
}
// For the team: newest message of every support conversation.
export async function supportInbox() {
  const { data, error } = await sb().from("support_messages")
    .select("user_id, from_team, body, created_at, person:profiles!support_messages_user_id_fkey(name, avatar_url)")
    .order("created_at", { ascending: false }).limit(500);
  fail(error);
  const seen = new Set<string>(); const out: any[] = [];
  for (const m of data || []) if (!seen.has(m.user_id)) { seen.add(m.user_id); out.push(m); }
  return out;
}

// ── Reports ──────────────────────────────────────────────────────────────────
export async function reportListing(dbListingId: number, reason: string) {
  const { error } = await sb().from("reports").insert({ listing_id: dbListingId, reason });
  if (error && (error as any).code !== "23505") fail(error);
}
export async function fetchReports() {
  const { data, error } = await sb().from("reports")
    .select("id, reason, resolved, created_at, listing_id, listing:listings(id, title, active, photo_url, owner_id, owner:profiles!listings_owner_id_fkey(name, banned)), reporter:profiles!reports_reporter_id_fkey(name)")
    .order("created_at", { ascending: false }).limit(100);
  fail(error);
  return data || [];
}
export async function resolveReport(id: number) {
  const { error } = await sb().from("reports").update({ resolved: true }).eq("id", id);
  fail(error);
}

// ── Notifications: things that happened since the person last looked ───────
export async function activitySince(userId: string, since: string) {
  const [msgs, bookings, support] = await Promise.all([
    sb().from("messages").select("id, listing_id, renter_id, sender_id, body, created_at").neq("sender_id", userId).gt("created_at", since).order("created_at", { ascending: false }).limit(30),
    sb().from("bookings").select("id, listing_id, start_date, end_date, created_at, listing:listings!inner(title, owner_id), renter:profiles!bookings_renter_id_fkey(name)").eq("listing.owner_id", userId).gt("created_at", since).order("created_at", { ascending: false }).limit(30),
    sb().from("support_messages").select("id, body, created_at").eq("user_id", userId).eq("from_team", true).gt("created_at", since).limit(10),
  ]);
  return { messages: msgs.data || [], bookings: bookings.data || [], support: support.data || [] };
}

// Deletes the signed-in person's files, then their account and everything linked to it.
export async function deleteMyAccount(userId: string) {
  const store = sb().storage.from("listing-media");
  for (;;) {
    const { data, error } = await store.list(userId, { limit: 100 });
    fail(error);
    if (!data || data.length === 0) break;
    const { error: e2 } = await store.remove(data.map(f => `${userId}/${f.name}`));
    fail(e2);
    if (data.length < 100) break;
  }
  const { error } = await sb().rpc("delete_my_account");
  fail(error);
  await sb().auth.signOut();
  try {
    for (const k of Object.keys(localStorage)) if (k.startsWith("lend-")) localStorage.removeItem(k);
  } catch {}
}

// ── Launch switch and visit counts ─────────────────────────────────────────
export async function getSetting(key: string) {
  const { data, error } = await sb().from("app_settings").select("value").eq("key", key).maybeSingle();
  fail(error);
  return data?.value;
}

export async function setSetting(key: string, value: unknown) {
  const { error } = await sb().from("app_settings").update({ value, updated_at: new Date().toISOString() }).eq("key", key);
  fail(error);
}

// Counts a visit once per browser tab session, and item views. No cookies, no names.
export function track(kind: "visit" | "view") {
  try {
    if (kind === "visit") {
      if (sessionStorage.getItem("lend-counted")) return;
      sessionStorage.setItem("lend-counted", "1");
    }
  } catch {}
  sb().from("events").insert({ kind }).then(() => {}, () => {});
}

export async function adminStats() {
  const { data, error } = await sb().rpc("admin_stats");
  fail(error);
  return data;
}

// Completed rentals and average rating per listing (public numbers only).
export async function listingStats() {
  const { data, error } = await sb().rpc("listing_stats");
  fail(error);
  return (data || []) as { listing_id: number; owner_id: string; rentals: number; ratings: number; avg_rating: number | null }[];
}

// Admin: block or unblock an account (also pauses their listings).
export async function setBanned(userId: string, value: boolean) {
  const { error } = await sb().rpc("set_banned", { target: userId, value });
  fail(error);
}

// ── Phone notifications (Web Push) ─────────────────────────────────────────
// Public key only; the private key lives in the Supabase function secrets.
const VAPID_PUBLIC_KEY = "BOgFxsNeRKCg_NOy_1rwTI5a3hTKyAletyyCpibv-GJcqYXCLGoGi1jUb8tDZ_WyJnz8akBGxYyITrjJP3k54Pg";
const keyBytes = (k: string) => Uint8Array.from(atob(k.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((k.length + 3) % 4)), c => c.charCodeAt(0));

export const pushSupported = () =>
  typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window && window.isSecureContext;

async function swReady() {
  const reg = (await navigator.serviceWorker.getRegistration()) || (await navigator.serviceWorker.register("/sw.js"));
  await navigator.serviceWorker.ready;
  return reg;
}

// "on" = this phone gets notifications, "off" = not yet, "blocked" = the person said no in the browser.
export async function pushState(): Promise<"on" | "off" | "blocked" | "unsupported"> {
  if (!pushSupported()) return "unsupported";
  if (Notification.permission === "denied") return "blocked";
  const reg = await navigator.serviceWorker.getRegistration();
  const sub = reg && (await reg.pushManager.getSubscription());
  return sub && Notification.permission === "granted" ? "on" : "off";
}

export async function enablePush(lang: string) {
  const perm = await Notification.requestPermission();
  if (perm !== "granted") throw new Error(perm === "denied" ? "BLOCKED" : "DISMISSED");
  const reg = await swReady();
  const sub = (await reg.pushManager.getSubscription()) ||
    (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(VAPID_PUBLIC_KEY) }));
  const j = sub.toJSON() as { endpoint: string; keys: { p256dh: string; auth: string } };
  const { data: u } = await sb().auth.getUser();
  const { error } = await sb().from("push_subscriptions")
    .upsert({ endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, lang, user_id: u.user?.id }, { onConflict: "endpoint" });
  fail(error);
}

export async function disablePush() {
  const reg = await navigator.serviceWorker.getRegistration();
  const sub = reg && (await reg.pushManager.getSubscription());
  if (!sub) return;
  await sb().from("push_subscriptions").delete().eq("endpoint", sub.endpoint);
  await sub.unsubscribe();
}

// Keeps the notification language in step with the app language.
export async function updatePushLang(lang: string) {
  if (!pushSupported() || Notification.permission !== "granted") return;
  const reg = await navigator.serviceWorker.getRegistration();
  const sub = reg && (await reg.pushManager.getSubscription());
  if (sub) await sb().from("push_subscriptions").update({ lang }).eq("endpoint", sub.endpoint);
}
