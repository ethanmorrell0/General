const SITE = "https://morrells-pool-picks.lovable.app", DB = "https://plxxhclrytquguzxhxba.supabase.co/rest/v1/";
const FULL = { maxWidth: "infinity", maxHeight: "infinity" }, LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const P = (light, dark) => ({ light, dark });
const GROUND = P("#FFFFFF", "#15162E"), INK = P("#23234F", "#F1F0FA"), GRAY = P("#23234FB3", "#F1F0FAB3"), TRACK = P("#23234F26", "#F1F0FA26");
const TURF = ["#1C7343", "#217C4A"], WHITE = "#FFFFFF", GOLD = "#FFD54A";
const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: INK, lineLimit: 1, ...o });

const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const dayOf = (when, zone) => {
  if (typeof when === "string" && /^\d{4}-\d{2}-\d{2}([T ][\d:.]+)?$/.test(when)) return dayAt(+when.slice(0, 4), +when.slice(5, 7), +when.slice(8, 10));
  if (typeof when === "number" && Math.abs(when) < 1e7) return when;
  const date = new Date(typeof when === "number" && when >= 1e9 && when < 4e9 ? when * 1000 : when ?? NaN), p = {};
  if (isNaN(date)) return NaN;
  for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date)) p[type] = +value;
  return dayAt(p.year, p.month, p.day);
};

async function get(url, name, headers) {
  const r = await fetch(url, headers ? { headers } : {});
  if (!r.ok) throw new Error("HTTP " + r.status + " for " + name + ": " + (await r.text()).slice(0, 200));
  return r;
}
// The site hands every visitor the public address card of its database. Read it there, as the site's own page does, so nothing is stored here.
async function visitor() {
  const html = await (await get(SITE + "/", "home page")).text();
  const files = [...new Set(html.match(/\/assets\/[\w.-]+\.js/g) ?? [])].sort((a, b) => b.includes("QueryClientProvider") - a.includes("QueryClientProvider"));
  for (const file of files.slice(0, 6)) {
    const found = (await (await get(SITE + file, "site script")).text()).match(/VITE_SUPABASE_PUBLISHABLE_KEY:[`"']([^`"']+)/);
    if (found) return { apikey: found[1] };
  }
  throw new Error("The site's data address was not found");
}
// Places as on the site: equal points share a place.
const rank = list => { const s = [...list].sort((a, b) => b.total - a.total || a.order - b.order); return s.map(p => ({ ...p, place: 1 + s.filter(q => q.total > p.total).length })); };

const names = who => (who.length < 3 ? who.map(p => p.name).join(", ") : who.length + "-way tie");
const top = d => { const best = Math.max(...d.players.map(p => p.week)), who = d.players.filter(p => p.week === best); return best > 0 ? { name: names(who), tail: who.length < 3 ? "won last week" : "last week" } : { name: "No points", tail: "last week" }; };
const lead = d => { const who = d.players.filter(p => p.place === 1); return { name: names(who), total: who[0].total, many: who.length }; };
const refresh = (color, at) => Button({ action: "refresh" }, Icon("arrow-clockwise", { label: "Refresh", font: 17, color, width: 32, height: 32, frameAlign: at }));

// The pitch: mown stripes, 1 for each player in the order of the table, and the rest at the edges. The column is last week's points.
const stripes = (w, h, first = 20, n = 6) => { const lane = (w - 20 - first) / n; return HStack({ spacing: 0, width: w, height: h }, [first, ...Array(n).fill(lane), 20].map((x, i) => Rectangle({ fill: TURF[i % 2], width: x, height: h }))); };
const lanes = (d, w, zone, named) => { const best = Math.max(1, ...d.players.map(p => p.week)), lane = w / d.players.length;
  return ZStack({ label: "Last week: " + d.players.map(p => p.name + " " + p.week).join(", "), width: w }, HStack({ spacing: 0, align: "bottom", width: w }, d.players.map(p => { const c = p.week === best ? GOLD : WHITE;
    return VStack({ spacing: 0, width: lane }, VStack({ spacing: 2, height: zone, frameAlign: "bottom" }, t(p.week, 15, "bold", { color: c, contentTransition: "numericText" }), Rectangle({ fill: c, width: 24, height: Math.max(3, p.week / best * (zone - 21)), accentable: p.week === best })),
      named ? t(p.name, 13, "semibold", { color: WHITE, height: 18, frameAlign: "bottom" }) : null); }))); };
const winner = d => t(top(d).name + " " + top(d).tail, 20, "bold", { color: GOLD, minScale: 0.75, accentable: true, ...LEFT });
const pitch = (d, w, h, button = true) => ZStack({ align: "top", width: w, height: h }, stripes(w, h, 20, d.players.length),
  VStack({ spacing: 0, padding: { top: 20, bottom: 6, horizontal: 20 }, width: w, height: h }, HStack({ spacing: 6, align: "top", height: 32 }, winner(d), button ? refresh("#FFFFFFD9", "topTrailing") : null), Spacer({ minLength: 0 }), lanes(d, w - 40, h - 80, true)));

const table = (d, w, h, head, button) => { const most = Math.max(1, ...d.players.map(p => p.total)), room = w - 24 - 60 - 40 - 24;
  return List({ id: "table", spacing: 0 }, Header({ height: head }, t("Season table", 15, "semibold", LEFT), button ? refresh(GRAY, "trailing") : null), d.players.map(p => Link(SITE + "/leaderboard", HStack({ spacing: 8, height: h, maxWidth: "infinity" },
    t(p.place, 15, "regular", { color: GRAY, width: 24, frameAlign: "leading" }), t(p.name, 15, "semibold", { width: 60, frameAlign: "leading" }),
    ZStack({ align: "leading", width: room, height: 8 }, Capsule({ fill: TRACK, width: room, height: 8 }), Capsule({ fill: p.color, width: Math.max(8, p.total / most * room), height: 8 })),
    t(p.total, 15, "semibold", { width: 40, frameAlign: "trailing", monospacedDigit: true, contentTransition: "numericText" }))))); };
// The last 5 weeks, the newest at the right. The best of each week is bold and green.
const form = (d, w) => { const cell = (w - 62) / 5, heads = d.heads.split("|"), best = heads.map((_, i) => Math.max(1, ...d.players.map(p => p.recent[i])));
  const line = (name, cells) => HStack({ spacing: 0, height: 20 }, t(name, 13, "regular", { color: GRAY, width: 62, frameAlign: "leading" }), cells);
  return VStack({ align: "leading", spacing: 0, width: w }, t("Points by week", 15, "semibold", { height: 28, frameAlign: "topLeading", maxWidth: "infinity" }), line("From", heads.map(x => t(x, 13, "regular", { color: GRAY, width: cell, frameAlign: "trailing" }))),
    d.players.map(p => line(p.name, p.recent.map((n, i) => t(n, 13, n === best[i] ? "bold" : "regular", { color: n === best[i] ? GREEN : INK, width: cell, frameAlign: "trailing", monospacedDigit: true }))))); };

const waiting = ctx => { const small = ctx.family === "small", ball = Icon("soccer-ball", { font: 34, style: "fill", color: WHITE });
  return ZStack({ align: "topLeading", ...ROOT }, stripes(ctx.width, ctx.height), VStack({ align: "leading", spacing: 4, padding: 20, width: ctx.width, height: ctx.height }, small ? ball : null,
    HStack({ spacing: 8, ...LEFT }, VStack({ align: "leading", spacing: 4, ...LEFT }, t("Morrell Pools", 17, "semibold", { color: WHITE, minScale: 0.8 }), small ? null : t("Waiting for scores", 15, "regular", { color: WHITE })), small ? null : ball), Spacer({ minLength: 0 }),
    Button({ action: "refresh", margin: { horizontal: -4, bottom: -4 }, maxWidth: "infinity" }, t("Refresh", 15, "semibold", { color: "#123D28", background: WHITE, clip: "capsule", height: 36, maxWidth: "infinity" })))); };
const GREEN = P("#1C7343", "#5FD39A"), ROOT = { fullBleed: true, padding: 0, containerBackground: { linear: [GROUND, GROUND] }, tint: GREEN, color: INK, design: "rounded", ...FULL };

widget = {
  layout: 2,
  initialState: { data: null },
  refreshMinutes: 60,
  async load(ctx) {
    const headers = await visitor(), read = async (q, name) => (await get(DB + q, name, headers)).json();
    const [players, rounds, fixtures, adjustments, first] = await Promise.all([
      read("players?select=id,name,color,sort_order&order=sort_order", "players"),
      read("rounds?select=id,week_no,label,end_date,season&order=week_no", "rounds"),
      read("fixtures?select=id,round_id,actual_home&order=kickoff_at", "fixtures"),
      read("adjustments?select=*", "adjustments"), read("predictions?select=fixture_id,player_id,points&order=id&limit=1000&offset=0", "predictions")]);
    let picks = first;   // the database gives 1,000 rows at a time
    for (let page = first, n = 1000; page.length === 1000 && n < 5000; n += 1000) { page = await read("predictions?select=fixture_id,player_id,points&order=id&limit=1000&offset=" + n, "predictions"); picks = picks.concat(page); }
    if (!players.length) throw new Error("No players in the reply");
    const today = dayOf(ctx.now, "Europe/London"), played = new Set(fixtures.filter(f => f.actual_home != null).map(f => f.round_id));
    const past = rounds.filter(r => dayOf(r.end_date, "Europe/London") < today && played.has(r.id)), last = past[past.length - 1];
    const season = last?.season ?? rounds[0]?.season, inSeason = new Set(rounds.filter(r => r.season === season).map(r => r.id)), roundOf = new Map(fixtures.map(f => [f.id, f.round_id]));
    const sum = (id, ok) => picks.reduce((n, p) => n + (p.player_id === id && ok(roundOf.get(p.fixture_id)) ? p.points ?? 0 : 0), 0) + adjustments.reduce((n, a) => n + (a.player_id === id && ok(a.round_id) ? a.points ?? 0 : 0), 0);
    const recent = past.slice(-5), weekly = (p, r) => sum(p.id, x => x === r.id);
    ctx.state.data = {
      heads: recent.map(r => r.label.replace("w/c ", "")).join("|"),   // the column heads
      players: rank(players.map(p => ({ name: p.name, color: p.color, order: p.sort_order, week: last ? weekly(p, last) : 0, total: sum(p.id, r => inSeason.has(r)), recent: recent.map(r => weekly(p, r)) }))).slice(0, 6),
    };
  },
  actions: { async refresh(ctx) { await widget.load(ctx); } },
  leftOut: { small: ["refresh"] },
  render(ctx) {
    const f = ctx.family, w = ctx.width, h = ctx.height, d = ctx.state.data;
    if (!d) return waiting(ctx);
    if (f === "small") return ZStack({ align: "top", ...ROOT, color: WHITE }, VStack({ spacing: 0, ...FULL, frameAlign: "top" }, stripes(w, 52)),
      VStack({ padding: { top: 10, horizontal: 20, bottom: 18 }, width: w, height: h }, List({ id: "small", spacing: 0 }, Header({ height: 44, padding: { bottom: 12 } }, t("Table", 17, "semibold", { color: WHITE, ...LEFT })), d.players.map(p => HStack({ spacing: 4, height: (h - 72) / 2, maxWidth: "infinity" },
        VStack({ align: "leading", spacing: 4, ...LEFT }, t(p.place + " " + p.name, 15, "semibold"), t(p.week + " last week", 13, "regular", { color: GRAY })), t(p.total, 20, "bold", { fixedSize: true, accentable: true }))))));
    if (f === "medium") { const lane = w - 40 - 50; return VStack({ ...ROOT, spacing: 0 }, ZStack({ align: "top", width: w, height: 104 }, stripes(w, 104, 70, d.players.length), VStack({ spacing: 0, padding: { top: 20, horizontal: 20 }, width: w, height: 104 }, HStack({ spacing: 6, align: "top", height: 32 }, winner(d), refresh("#FFFFFFD9", "topTrailing")), Spacer({ minLength: 0 }),
        HStack({ spacing: 0, align: "bottom" }, Spacer({ minLength: 0 }), lanes(d, lane, 50, false)))),
      Link(SITE + "/leaderboard", HStack({ spacing: 0, align: "bottom", height: h - 124, padding: { top: 4 }, width: w - 40 }, t("Season", 13, "regular", { color: GRAY, width: 50, frameAlign: "leading" }), d.players.map(p => VStack({ spacing: 0, width: lane / d.players.length }, t(p.name, 13, "regular", { color: GRAY }), t(p.total, 15, "bold", { contentTransition: "numericText" }))))), Spacer({ minLength: 0 })); }
    const low = (...kids) => VStack({ spacing: 0, padding: { horizontal: 20, top: 8, bottom: 12 }, ...FULL }, kids);
    if (f === "extraWide") return HStack({ ...ROOT, spacing: 0 }, VStack({ spacing: 0, width: w / 2, height: h }, pitch(d, w / 2, 164, false), low(form(d, w / 2 - 40), Spacer({ minLength: 0 }))),
      VStack({ padding: 20, width: w / 2, height: h }, table(d, w / 2 - 40, (h - 72) / 6, 32, true)));
    const xl = f === "extraLarge";
    return VStack({ ...ROOT, spacing: 0 }, pitch(d, w, xl ? h - 414 : h - 236), low(VStack({ height: 216 }, table(d, w - 40, 32, 24)), xl ? VStack({ padding: { top: 4, bottom: 6 } }, form(d, w - 40)) : null));
  },
  lockScreen: {
    circular: ctx => { const d = ctx.state.data; return d ? VStack({ spacing: 0 }, t(lead(d).many > 1 ? "Tied" : lead(d).name, 13, "semibold", { color: undefined, minScale: 0.6, width: 46 }), t(lead(d).total, 20, "bold", { color: undefined, minScale: 0.6 })) : Icon("soccer-ball", { font: 28, label: "Morrell Pools" }); },
    rectangular: ctx => { const d = ctx.state.data; return VStack({ align: "leading", spacing: 0, ...LEFT }, Text("Morrell Pools", { font: 15, weight: "semibold", lineLimit: 1 }),
      Text(d ? "Week: " + top(d).name : "Waiting for scores", { font: 15, lineLimit: 1, minScale: 0.7 }), d ? Text("Season: " + lead(d).name + " " + lead(d).total, { font: 15, lineLimit: 1, minScale: 0.7 }) : null); },
    inline: ctx => { const d = ctx.state.data; return Text(d ? (lead(d).many > 1 ? lead(d).many + " tied on " : lead(d).name + " leads on ") + lead(d).total : "Morrell Pools"); },
  },
  extraWide: ctx => widget.render(ctx),
};
