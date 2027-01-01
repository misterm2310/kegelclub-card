// 🧪 Oberflächen-Test der Karte und der Offline-App (Browser, ohne Home Assistant). Start: node tests/ui/ui.test.mjs
// Optional: SHOTS=ordner → Screenshots dort speichern.
import { chromium } from "playwright";
import http from "http";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const app = path.join(root, "custom_components/kegelclub/www/app");
const srv = http.createServer((q, r) => {
  const url = q.url.split("?")[0];
  if (url === "/favicon.ico") { r.statusCode = 204; r.end(); return; }
  if (url.startsWith("/auth/")) { r.statusCode = 503; r.end("{}"); return; }
  let f = url === "/" ? path.join(root, "tests/ui/harness.html")
    : url.startsWith("/kegelclub/app/") ? path.join(app, url.slice(15) || "index.html")
    : url.startsWith("/kegelclub/files/") ? path.join(root, "custom_components/kegelclub/www", url.slice(17))
    : path.join(root, url);
  r.setHeader("content-type", f.endsWith(".js") ? "text/javascript" : f.endsWith(".svg") ? "image/svg+xml" : f.endsWith(".png") ? "image/png" : f.endsWith(".json") ? "application/json" : f.endsWith(".webmanifest") ? "application/manifest+json" : "text/html");
  try { const buf = fs.readFileSync(f); r.end(/\.(png|webp)$/.test(f) ? buf : buf.toString().replaceAll("__KC_VERSION__", "test")); } catch (e) { r.statusCode = 404; r.end(); }
}).listen(0);
const port = srv.address().port;
const exe = process.env.PLAYWRIGHT_CHROMIUM || (fs.existsSync("/opt/pw-browsers/chromium") ? "/opt/pw-browsers/chromium" : undefined);
const b = await chromium.launch(exe ? { executablePath: exe } : {});
const shots = process.env.SHOTS;
const p = await b.newPage({ viewport: { width: 560, height: 1100 }, deviceScaleFactor: shots ? 2 : 1 });
const errs = [];
p.on("pageerror", (e) => errs.push(String(e)));
p.on("console", (m) => { if (m.type() === "error" || /Symbol fehlt/.test(m.text())) errs.push(m.text()); });
// 📥 Download-Zahl wie aus der Release-ZIP (im Repo liegt nur der Platzhalter mit 0)
await p.route("**/kegelclub/files/downloads.json*", (rt) => rt.fulfill({ contentType: "application/json", body: '{"downloads": 1234, "stand": "2026-11-27"}' }));
await p.goto(`http://localhost:${port}/`);
await p.waitForFunction(() => window.__ready);
await p.waitForTimeout(200);

let fails = 0;
const check = (name, ok, info = "") => { console.log(`${ok ? "✅" : "❌"} ${name}${ok ? "" : " – " + info}`); if (!ok) fails++; };
const sr = (js) => p.evaluate(`(() => { const h = document.querySelector('#c1').shadowRoot; ${js} })()`);
const shot = async (name) => { if (shots) await p.locator("#c1").screenshot({ path: path.join(shots, name) }); };
const tap = async (sel) => { await p.locator("#c1").locator(sel).first().click(); await p.waitForTimeout(120); };
const heroBig = () => sr(`return h.querySelector('.hero .big')?.textContent.replace(/\\s+/g, ' ').trim();`);

// 🎳 Laufender Abend: Personen, Strafen, Abrechnung (oben groß = nur die Strafen von heute)
check("Laufender Abend wird gezeigt", /Kegelabend/.test(await sr(`return h.querySelector('.hero .lbl').textContent;`)));
check("Strafen heute 2,20 €", (await heroBig()) === "2,20 €", await heroBig());
check("Strafen gesperrt, solange keiner gewählt ist", await sr(`return [...h.querySelectorAll('.fine')].every((b) => b.disabled);`));
await shot("1-abend.png");
// 🏆 Live-Rekord-Info: „Heute 4× Pumpe · Rekord …“ (aus den alten Abenden)
const recTxt = () => sr(`return [...h.querySelectorAll('.recbar')].map((x) => [x.querySelector('b').textContent, ...[...x.querySelectorAll('.chipx')].map((c) => c.textContent.replace(/\\s+/g, ' ').trim())].join(' ')).join(' | ');`);
check("Live-Rekord: „Heute: 4× Pumpe · Rekord 25“", /Heute: 4× Pumpe · Rekord 25/.test(await recTxt()), await recTxt());
check("Live-Rekord: Alle Neune (2×) und Klingeln (1×) auch dabei, höchstens 3", await sr(`return h.querySelector('.recbar').querySelectorAll('.chipx.rc').length === 3;`) && /2× Alle Neune/.test(await recTxt()), await recTxt());
await tap('.pp[data-id="m2"]');
await tap('.fine[data-id="s1"]');
let last = await p.evaluate(() => fake.applied.at(-1));
check("Pumpe für Bernd gebucht", last?.type === "abend_count" && last.member === "m2" && last.strafe === "s1" && last.delta === 1, JSON.stringify(last));
check("Summe +0,10 €", (await heroBig()) === "2,30 €", await heroBig());
await tap('.fine[data-id="s4"]');
check("Alle Neune von Bernd: 4 andere Mitkegler zahlen je 0,10 € (Zuschauerin nicht)", (await heroBig()) === "2,70 €", await heroBig());
check("Bernd zahlt seine Neun nicht selbst (Kachel = nur Strafen 0,70 €)", await sr(`return h.querySelector('.pp[data-id="m2"] .sum').textContent.includes("0,70");`), await sr(`return h.querySelector('.pp[data-id="m2"] .sum').textContent;`));
// ➖ oben links auf der Kachel
check("Minus oben links erscheint bei gezählter Strafe", await sr(`return !!h.querySelector('.fine[data-id="s4"] .fminus') && !h.querySelector('.fine[data-id="s3"] .fminus');`));
await tap('.fine[data-id="s4"] .fminus');
last = await p.evaluate(() => fake.applied.at(-1));
check("Minus nimmt eine zurück", last?.type === "abend_count" && last.strafe === "s4" && last.delta === -1 && (await heroBig()) === "2,30 €", JSON.stringify(last));
await tap('[data-a="undo"]');
check("Rückgängig bringt sie wieder", (await heroBig()) === "2,70 €", await heroBig());
await shot("2-strafe.png");
// ✍️ Eigene Strafe
await tap('[data-a="handopen"]');
await p.locator("#c1").locator('form[data-a="hand"] input[name="name"]').fill("Bier umgekippt");
await p.locator("#c1").locator('form[data-a="hand"] input[name="amount"]').fill("2,00");
await tap('form[data-a="hand"] button[type="submit"]');
last = await p.evaluate(() => fake.applied.at(-1));
check("Eigene Strafe gebucht", last?.type === "abend_extra_add" && last.member === "m2" && last.amount === 2 && (await heroBig()) === "4,70 €", JSON.stringify(last) + " " + (await heroBig()));
await tap('[data-a="handdel"]');
check("Eigene Strafe wieder raus", (await heroBig()) === "2,70 €", await heroBig());
// 🙈 Wer fehlt, ist ausgeblendet
await tap('.stbtn[data-id="m6"]');
last = await p.evaluate(() => fake.applied.at(-1));
check("Status weiter: schaut zu → gegangen", last?.type === "abend_status" && last.status === "gone" && await sr(`return /gegangen \\d\\d:\\d\\d/.test(h.querySelector('.stbtn[data-id="m6"]').textContent);`), JSON.stringify(last));
check("Gegangen: Zeile „Zahlt mit“ in der Abrechnung", await sr(`const it = [...h.querySelectorAll('.bill .item')].find((x) => /Frida Holz/.test(x.textContent)); return /Zahlt mit: Alle Neune/.test(it?.textContent) && it.querySelector('.gcn').textContent === "3" && /von 3/.test(it.textContent);`), await sr(`return [...h.querySelectorAll('.gonecap')].map((x) => x.textContent).join(" | ");`));
await tap('.gonecap .gcb[data-d="-1"]');
last = await p.evaluate(() => fake.applied.at(-1));
check("Zahlt mit − : nachgetragen, Frida zahlt eine Neun weniger", last?.type === "abend_gone_cap" && last.member === "m6" && last.n === 2 && await sr(`return h.querySelector('.gonecap .gcn').textContent === "2";`), JSON.stringify(last));
await shot("2b-gegangen-zahlt-mit.png");
await tap('.gonecap .gcb[data-d="1"]');
await tap('.stbtn[data-id="m6"]');
last = await p.evaluate(() => fake.applied.at(-1));
check("Status weiter: gegangen → abgemeldet", last?.type === "abend_status" && last.status === "excused", JSON.stringify(last));
check("Abgemeldet: blasse Kachel, keine Zeile „Fehlen heute“, blass in der Abrechnung mit offenem Grundbetrag", await sr(`const it = [...h.querySelectorAll('.bill .item')].find((x) => /Frida Holz/.test(x.textContent)); return h.querySelector('.pp[data-id="m6"]').classList.contains('off') && !h.querySelector('.away') && it?.classList.contains('off') && /Grundbetrag 7,50\\s€ offen/.test(it.textContent);`));
await tap('.pp[data-id="m6"]');
check("Fehlende: normale Strafen gesperrt, „Eigene“ geht", await sr(`return [...h.querySelectorAll('.fine[data-a="fine"]')].every((b) => b.disabled) && !h.querySelector('[data-a="handopen"]').disabled;`));
await tap('[data-a="handopen"]');
await p.locator("#c1").locator('form[data-a="hand"] input[name="name"]').fill("Kranzgeld");
await p.locator("#c1").locator('form[data-a="hand"] input[name="amount"]').fill("3");
await tap('form[data-a="hand"] button[type="submit"]');
check("Fehlende mit Hand-Strafe: Betrag steht in der Abrechnung", await sr(`const it = [...h.querySelectorAll('.bill .item')].find((x) => /Frida Holz/.test(x.textContent)); return /Kranzgeld/.test(it?.textContent || '') && /3,00/.test(it.querySelector('.amt').textContent);`));
await tap('[data-a="handdel"]');
await tap('.pp[data-id="m2"]');
check("Abrechnung in fester Reihenfolge wie unter Mitglieder", await sr(`return [...h.querySelectorAll('.bill .item b')].map((x) => x.textContent).join() === "Anna Beispiel,Bernd Muster,Carla Kugel,Dieter Pumpe,Emil Neuner,Frida Holz";`), await sr(`return [...h.querySelectorAll('.bill .item b')].map((x) => x.textContent).join();`));
// 🏆 Person gewählt: eigener Bestwert, Rekord gebrochen = 🔥
await p.evaluate(() => { const c = document.querySelector("#c1"); c._server.abende.find((e) => e.id === "evnow").counts.m2.s1 = 26; c._force = true; c._render(); });
await p.waitForTimeout(120);
check("Live-Rekord: 26 Pumpen = neuer Rekord (vorher 25) 🔥, Bernd mit Bestwert", /26× Pumpe · neuer Rekord! \(vorher 25\) 🔥/.test(await recTxt()) && /Bernd Muster: .*26× Pumpe · neuer Rekord! \(vorher 9\)/.test(await recTxt()), await recTxt());
await shot("12-live-rekord.png");
await p.evaluate(() => { const c = document.querySelector("#c1"); c._server.abende.find((e) => e.id === "evnow").counts.m2.s1 = 4; });
// ⏰ Grundbetrag vergessen? Erst nach 30 Minuten ein dezenter Hinweis
check("Grundbetrag-Hinweis: vor 30 Minuten noch nicht da", !(await sr(`return !!h.querySelector('.feehint');`)));
await p.evaluate(() => { const c = document.querySelector("#c1"); c._server.abende.find((e) => e.id === "evnow").started = Date.now() - 41 * 60000; c._force = true; c._render(); });
await p.waitForTimeout(120);
check("Grundbetrag-Hinweis nach 41 Minuten: „seit 41 Minuten … (5 offen)“ mit „Jetzt kassieren“", await sr(`const t = h.querySelector('.feehint'); return !!t && /seit 41 Minuten/.test(t.textContent) && /5 offen/.test(t.textContent) && !!t.querySelector('[data-a="basepay"]');`), await sr(`return h.querySelector('.feehint')?.textContent;`));
await shot("13-grundbetrag-vergessen.png");
await tap('.feehint [data-a="feehintoff"]');
check("Grundbetrag-Hinweis: ✕ = für diesen Abend weg", !(await sr(`return !!h.querySelector('.feehint');`)));
// 💶 Grundbetrag kassiert + Münze
check("Knopf „Grundbetrag kassiert (5)“", await sr(`return /Grundbetrag kassiert \\(5\\)/.test(h.querySelector('[data-a="basepay"]').textContent);`), await sr(`return h.querySelector('[data-a="basepay"]').textContent;`));
await tap('[data-a="basepay"]');
const base = await p.evaluate(() => fake.applied.filter((o) => o.type === "pay" && o.tag === "base"));
check("Grundbetrag kassiert: 5 × 7,50 € mit Abend", base.length === 5 && base.every((o) => o.amount === 7.5 && o.abend === "evnow"), JSON.stringify(base));
await tap('.stbtn[data-id="m4"]'); await tap('.stbtn[data-id="m4"]'); await tap('.stbtn[data-id="m4"]');
check("Dieter danach abgemeldet → sein Grundbetrag ist wieder aus der Kasse", await p.evaluate(() => fake.data.kasse.filter((k) => k.tag === "base").length === 4 && !fake.data.kasse.some((k) => k.tag === "base" && k.member === "m4")));
check("Bernd hat Strafen → Grundbetrag gesperrt 🔒", await sr(`return !h.querySelector('.bill [data-a="basetoggle"][data-id="m2"]') && /🔒/.test([...h.querySelectorAll('.bill .item')].find((x) => /Bernd Muster/.test(x.textContent))?.textContent || '');`));
await tap('.bill [data-a="basetoggle"][data-id="m4"]');
last = await p.evaluate(() => fake.applied.at(-1));
check("Fehlender Dieter: Grundbetrag antippen = bezahlt (jemand zahlt für ihn)", last?.type === "pay" && last.tag === "base" && last.member === "m4" && last.amount === 7.5, JSON.stringify(last));
await tap('.bill [data-a="coin"][data-id="m2"]');
last = await p.evaluate(() => fake.applied.at(-1));
check("Münze: Bernd zahlt seine Strafen (0,70 €)", last?.type === "pay" && last.tag === "fines" && last.amount === 0.7, JSON.stringify(last));
check("Münze wird grün", await sr(`return h.querySelector('.bill [data-a="coin"][data-id="m2"]').classList.contains('ok');`));
await shot("3-abrechnung.png");
// 🎯 Spielmodus: Knopf oben neben „läuft“ – nur „Wer war's?“ und „Strafen“
check("Spielmodus-Knopf oben neben „läuft“", await sr(`const b = h.querySelector('.head .badge'); return /läuft/.test(b?.textContent || "") && b.nextElementSibling?.dataset.a === "playmode";`));
await tap('[data-a="playmode"]');
await shot("3b-spielmodus.png");
check("Spielmodus an: nur Personen und Strafen, ohne Status-Knöpfchen", await sr(`return !h.querySelector('.hero') && !h.querySelector('.evbar') && !h.querySelector('.bill') && !h.querySelector('[data-a="evclose"]') && !!h.querySelector('.ppl.play .pp') && getComputedStyle(h.querySelector('.ppl.play .stbtn')).display === "none" && !!h.querySelector('.fines .fine');`));
check("Spielmodus: nur wer kegelt, unten keine Anleitung", await sr(`const ev = h.host._data.abende.find((e) => !e.closed); const n = Object.values(ev.status).filter((x) => x === "play").length; return h.querySelectorAll('.ppl.play .pp').length === n && n < Object.keys(ev.status).length && !h.querySelector('.foot');`), await sr(`return h.querySelectorAll('.ppl.play .pp').length;`));
{ // 👈👉 seitlich wischen = nächster Spieler
  const swipe = (dx) => p.evaluate((dx) => { const c = document.querySelector('#c1'), t0 = c.shadowRoot.querySelector('.ppl'); const mk = (x) => new Touch({ identifier: 1, target: t0, clientX: x, clientY: 300 });
    c.shadowRoot.dispatchEvent(new TouchEvent("touchstart", { touches: [mk(200)], changedTouches: [mk(200)], bubbles: true, composed: true }));
    c.shadowRoot.dispatchEvent(new TouchEvent("touchend", { touches: [], changedTouches: [mk(200 + dx)], bubbles: true, composed: true })); return c._sel; }, dx);
  const selBefore = await p.evaluate(() => document.querySelector('#c1')._sel);
  await p.evaluate(() => { const c = document.querySelector('#c1'); c._sel = null; c._force = true; c._render(); });
  const ids = await sr(`return [...h.querySelectorAll('.ppl.play .pp')].map((x) => x.dataset.id);`);
  const s1 = await swipe(-120), s2 = await swipe(-120), s3 = await swipe(120);
  check("Spielmodus: nach links wischen = nächster, nach rechts = voriger Spieler", s1 === ids[0] && s2 === ids[1] && s3 === ids[0], JSON.stringify({ ids, s1, s2, s3 }));
  const s4 = await swipe(-30);
  check("Spielmodus: kurzes Wischen wechselt nicht", s4 === ids[0], s4);
  await p.evaluate((x) => { const c = document.querySelector('#c1'); c._sel = x; c._force = true; c._render(); }, selBefore);
}
check("Spielmodus wird pro Gerät gemerkt", await p.evaluate(() => localStorage.getItem("kegelclub_spielmodus") === "true"));
await tap('[data-a="playmode"]');
check("Spielmodus aus: wieder alles da", await sr(`return !!h.querySelector('.hero') && !!h.querySelector('.bill') && !!h.querySelector('[data-a="evclose"]') && !!h.querySelector('.foot');`));
check("Laufender Abend: kein 🧮 oben (kommt erst nach „Abend abschließen“)", await sr(`return !h.querySelector('.head [data-a="calc"]');`));
// 📤 Drucken & Teilen
check("Bildschirm-an-Knopf oben vor dem Schloss, kein Auge mehr", await sr(`const b = [...h.querySelectorAll('.head .iconbtn')].map((x) => x.dataset.a).join(','); return b.includes('awake,lock') && !b.includes('hide') && !h.querySelector('.hero [data-a="awake"]');`));
await tap('.bill ~ .btnrow [data-a="share"], [data-a="share"]');
check("Drucken & Teilen: Seite mit Vorschau", await sr(`return h.querySelectorAll('.kcprev .kstab tr').length >= 6 && !!h.querySelector('[data-a="shpdf"]') && !!h.querySelector('[data-a="shprint"]');`));
await tap('[data-a="shmode"]');
check("QR-Code gezeichnet", await sr(`return !!h.querySelector('.prqrc svg path');`));
await shot("3b-teilen.png");
const [dl] = await Promise.all([p.waitForEvent("download"), p.locator("#c1").locator('[data-a="shpdf"]').click()]);
const pdfPath = path.join(process.env.SHOTS || "/tmp", "abrechnung-test.pdf");
await dl.saveAs(pdfPath);
const pdfHead = fs.readFileSync(pdfPath).subarray(0, 5).toString();
check("PDF ist eine echte PDF-Datei", pdfHead === "%PDF-", pdfHead);
{ // ⚖️ Hinweis „ohne Gewähr“ steht in PDF und Vorschau, nie „Verein“ oder „Quittung“
  const pdfTxt = [...fs.readFileSync(pdfPath).toString("latin1").matchAll(/\(((?:\\.|[^\\)])*)\) Tj/g)] // alle Texte der PDF, Zeilen zusammen
    .map((x) => x[1].replace(/\\([0-7]{3})/g, (_, o) => String.fromCharCode(parseInt(o, 8))).replace(/\\(.)/g, "$1")).join(" ");
  check("PDF: Hinweis „Diese Übersicht der Kegelrunde ist ohne Gewähr.“ steht drin", /Hinweis: Diese Übersicht der Kegelrunde ist ohne Gewähr\./.test(pdfTxt) && !/Verein|Quittung/i.test(pdfTxt), pdfTxt.slice(-200));
  const prev = await sr(`return h.querySelector('.kcprev .ksnote')?.textContent || "";`);
  check("Vorschau: Hinweis-Kasten „ohne Gewähr“", /Hinweis: Diese Übersicht der Kegelrunde ist ohne Gewähr\./.test(prev) && !/Verein/i.test(prev), prev);
}
await tap('[data-a="back"]');
check("Zurück aus Teilen landet wieder am Abend", await sr(`return !!h.querySelector('.bill');`));
// ⚠️ Abschließen mit Offenen fragt nach (hier: Nein)
let dlg = "";
p.once("dialog", (x) => { dlg = x.message(); x.dismiss(); });
await tap('[data-a="evclose"]');
check("Abschließen warnt bei Offenen", /Noch nicht bezahlt: Anna Beispiel/.test(dlg) && !/Bernd/.test(dlg), dlg);
await tap('[data-a="nofines"]');
check("Strafen erlassen: 0,00 €", (await heroBig()) === "0,00 €", await heroBig());
await tap('[data-a="nofines"]');

// 🏦 Kasse
await tap('[data-a="tab"][data-v="kasse"]');
check("Kegelkasse (Bahn nur für abgeschlossene Abende)", (await heroBig()) === "315,30 €", await heroBig());
check("Kegelbahn als eigene Zeile in den Buchungen", await sr(`return [...h.querySelectorAll('.item b')].filter((x) => /^Kegelbahn /.test(x.textContent)).length === 3;`));
check("Schuldner-Liste da", await sr(`return h.querySelectorAll('[data-a="open"][data-k="pay"]').length >= 3;`), await sr(`return h.querySelectorAll('[data-a="open"][data-k="pay"]').length;`));
check("Kasse: kein „Guthaben“, „Buchen“ ist zugeklappt", await sr(`return !/Guthaben/.test(h.textContent) && !!h.querySelector('[data-a="kfold"]') && !h.querySelector('form[data-a="kadd"]');`));
check("Kasse: bei „Wer schuldet was“ keine graue „bezahlt …“-Zeile mehr", await sr(`const it = [...h.querySelectorAll('.item[data-k="pay"]')]; return it.length > 0 && !it.some((e) => /bezahlt/.test(e.querySelector(".n")?.textContent || ""));`));
await shot("3-kasse.png");
// 🧮 Taschenrechner auf der Kasse
await tap('[data-a="calc"]');
for (const k of ["K", "−", "1", "5", "=", "+", "5", "%"]) await tap(`.calc [data-a="ckey"][data-v="${k}"]`);
check("Rechner: K = Kassenstand, rechnet 315,30 − 15 + 5 %", await sr(`return /^300,35.€$/.test(h.querySelector('.calc .res').textContent.trim()) && h.querySelector('.calc .expr').textContent.trim() === "300,3+5%";`), await sr(`return h.querySelector('.calc .expr').textContent + " = " + h.querySelector('.calc .res').textContent;`));
await tap('.calc [data-a="ckey"][data-v="C"]');
for (const k of ["1", "2", ",", "5", "0", "×", "2"]) await tap(`.calc [data-a="ckey"][data-v="${k}"]`);
await shot("3c-rechner.png");
await tap('.calc [data-a="cuse"][data-v="out"]');
check("Rechner: „Als Ausgabe“ trägt 25 ins Buchen-Feld ein und klappt zu", await sr(`return !h.querySelector('.calc') && h.querySelector('form[data-a="kadd"] input[name="amount"]').value === "25" && h.querySelector('[data-a="kform"][data-v="out"]').classList.contains("on");`), await sr(`return h.querySelector('form[data-a="kadd"] input[name="amount"]').value;`));

// 📅 Einzahlung mit Person: gewähltes Datum geht mit, „heute“ bleibt der Zeitpunkt der Buchung
await tap('[data-a="kform"][data-v="in"]');
const paid = await sr(`const c = h.host, out = [];
  const own = Object.prototype.hasOwnProperty.call(c, "_send"), old = c._send; c._send = (op) => { out.push(op); };
  for (const day of ["2026-01-15", null]) {
    const f = h.querySelector('form[data-a="kadd"]'), sel = f.querySelector('[name="member"]');
    sel.value = [...sel.options].find((o) => o.value).value; f.querySelector('[name="amount"]').value = "5";
    if (day) f.querySelector('[name="date"]').value = day;
    f.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true, composed: true }));
  }
  if (own) c._send = old; else delete c._send;
  return out.map((o) => [o.type, !!o.member, o.when ? new Date(o.when).toLocaleDateString("sv") : null]);`);
check("Einzahlung mit Person: gewähltes Datum wird übernommen", JSON.stringify(paid) === '[["pay",true,"2026-01-15"],["pay",true,null]]', JSON.stringify(paid));
// 📖 Anleitung: jedes Kapitel hat sein eigenes Symbol und seinen Untertitel
const heads = await sr(`const g = document.createElement("div"); g.innerHTML = h.host._guideView(); return [...g.querySelectorAll("summary")].map((x) => x.textContent.replace(/\\s+/g, " ").trim());`);
check("Anleitung: Symbole und Untertitel passen zum Kapitel", [/^👤.*Gäste.*gleiche Regeln/, /^🧮.*Taschenrechner.*Betrag ausrechnen/, /^🏦.*Kegelkasse.*Stand, Schulden/, /^💸.*Auszahlung berechnen.*Anteile/, /^📊.*Statistik.*Könige/, /^👁️.*Ansicht, Verlauf.*für alle/].every((re) => heads.some((x) => re.test(x))) && !heads.some((x) => x.includes("📌")), JSON.stringify(heads));

// 💸 Auszahlung berechnen
const pdfText = (file) => [...fs.readFileSync(file).toString("latin1").matchAll(/\(((?:\\.|[^\\)])*)\) Tj/g)].map((x) => x[1].replace(/\\([0-7]{3})/g, (_, o) => String.fromCharCode(parseInt(o, 8))).replace(/\\(.)/g, "$1")).join(" ").replaceAll("\x80", "€").replaceAll("\x96", "–").replaceAll("\xa0", " ");
{ // 🧮 Rechnen ohne Oberfläche, mit ausgedachten Zahlen
  const r = await p.evaluate(() => {
    const P = customElements.get("kegelclub-card").payout, iso = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
    const at = (n, h = "20:00") => new Date(`${iso(n)}T${h}:00`).getTime();
    const mem = (...ids) => ids.map((id) => ({ id, name: id.toUpperCase(), active: true }));
    const club = (o) => ({ members: mem("a", "b", "c"), strafen: [], abende: [], kasse: [], settings: { base_fee: 0, lane_mode: "off", start_balance: 0, ...o.settings }, ...o, ...(o.settings ? { settings: { base_fee: 0, lane_mode: "off", unexcused_extra: 0, start_balance: 0, ...o.settings } } : {}) });
    const ev = (id, n, status, x = {}) => ({ id, date: iso(n), started: at(n, "19:00"), closed: true, booked: true, hours: 0, status, counts: {}, ...x });
    const fee = (id, n, status, f) => ev(id, n, status, { rules: { base_fee: f, lane_mode: "off", unexcused_extra: 0, watch_pays: true, missing_pays: true } });
    const net = (c) => c.rows.map((x) => x.net).join(), sum = (c) => c.rows.reduce((s, x) => s + x.net, 0);
    const out = {};
    // README-Beispiel: 100 € Kasse, A schuldet 20 €, A 2× da, B 4× da
    const two = club({ members: mem("a", "b"), settings: { start_balance: 100 }, abende: [fee("e1", 40, { a: "play" }, 20), ev("e2", 30, { a: "watch", b: "gone" }), ev("e3", 20, { a: "excused", b: "play" }), ev("e4", 10, { a: "absent", b: "play" }), ev("e5", 5, { b: "play" })] });
    let c = P(two, "", "evenings"); out.bsp = [c.pot, c.sumN, c.rows.map((x) => x.n).join(), net(c), sum(c) === c.kasse].join("|");
    // übrige Cents: 100,00 € auf 3 gleiche = 33,34 / 33,33 / 33,33
    c = P(club({ settings: { start_balance: 100 } }), "", "equal"); out.cent = net(c);
    // größter Rest zuerst: 0,10 € auf 1/2/4 Abende = 1,43 / 2,86 / 5,71 Cent
    const many = [0, 1, 2, 3].map((i) => ev("m" + i, 10 + i, { a: i < 1 ? "play" : "excused", b: i < 2 ? "play" : "absent", c: "play" }));
    c = P(club({ settings: { start_balance: 0.1 }, abende: many }), "", "evenings"); out.rest = net(c);
    // Ehemalige und Gäste zählen nicht – auch ihre Schulden nicht
    c = P(club({ members: [...mem("a", "b"), { id: "x", name: "X", active: false, left: true }, { id: "g", name: "G", active: true, guest: true }], settings: { start_balance: 50 }, abende: [fee("f", 3, { a: "play", b: "play", x: "play", g: "play" }, 5)] }), "", "evenings");
    out.weg = [c.rows.length, c.sumN, c.open, c.pot, c.otherOpen, net(c)].join("|");
    // Stichtag: späterer Abend und spätere Buchung fehlen, nach Mitternacht kassiert gehört noch zum Abend
    const st = club({ settings: { start_balance: 10 }, abende: [fee("s1", 20, { a: "play", b: "play" }, 5), fee("s2", 2, { a: "play", b: "play", c: "play" }, 5)],
      kasse: [{ id: "k1", ts: at(19, "00:40"), kind: "in", member: "a", amount: 5, abend: "s1", tag: "base" }, { id: "k2", ts: at(8), kind: "in", member: "b", amount: 5 }, { id: "k3", ts: at(25), kind: "out", amount: 3 }] });
    c = P(st, iso(20), "evenings"); out.tag = [c.kasse, c.open, c.sumN, net(c)].join("|");
    c = P(st, iso(8), "evenings"); out.tag2 = [c.kasse, c.open, c.sumN].join("|");
    c = P(st, "2999-01-01", "evenings"); const S = customElements.get("kegelclub-card").summary(st); out.heute = c.day === iso(0) && c.kasse === Math.round(S.kasse * 100) && c.open === Math.round(S.open * 100);
    // Sonderfälle
    out.leer = P(club({}), "", "evenings").err; out.minus = P(club({ settings: { start_balance: -5 } }), "", "equal").err;
    out.null0 = P(club({ settings: { start_balance: 5 } }), "", "evenings").err; out.niemand = P(club({ members: [], settings: { start_balance: 5 } }), "", "equal").err;
    c = P(club({ members: mem("a", "b"), settings: { start_balance: 10 }, abende: [fee("d", 5, { a: "excused", b: "play" }, 0), fee("d2", 4, { a: "play" }, 50)] }), "", "evenings"); out.schuld = [net(c), sum(c)].join("|");
    // 💶 Nach Grundbeträgen: A hat 2-mal gefehlt, B kam später dazu
    const evs = [0, 1, 2, 3, 4, 5].map((i) => fee("g" + i, 20 - i, { a: i < 2 ? "excused" : "play", ...(i < 2 ? {} : { b: "play" }) }, 5));
    c = P(club({ members: mem("a", "b"), settings: { start_balance: 40 }, abende: evs, kasse: evs.flatMap((e) => Object.keys(e.status).map((m) => ({ id: e.id + m, ts: e.started + 1e3, kind: "in", member: m, amount: 5, abend: e.id }))) }), "", "fees");
    out.grund = [c.kasse, c.pot, c.sumFee, c.rows.map((x) => x.fee).join(), net(c), c.fees.away].join("|");
    // Regeln je Abend: Zuschauer/Abwesende zahlen nicht · Strafe, Extra und Bahn zählen nicht
    const rl = (o) => ({ rules: { base_fee: 5, lane_mode: "split", lane_rate: 10, unexcused_extra: 5, watch_pays: true, missing_pays: true, ...o } });
    const reg = [ev("h1", 5, { a: "play", b: "watch", c: "absent" }, { ...rl({}), hours: 3, extra: [{ id: "x", member: "a", amount: 9 }] }), ev("h2", 4, { a: "gone", b: "watch", c: "excused" }, rl({ watch_pays: false, missing_pays: false }))];
    c = P(club({ settings: { start_balance: 10 }, abende: reg }), "", "fees"); out.regeln = [c.rows.map((x) => x.fee).join(), c.fees.away, sum(c) === c.kasse].join("|");
    // 📥 Früherer Grundbetrag: nur importierte Abende, „galt bis“ zählt noch mit, app_paid (mit Strafen) ist egal
    const imp = (id, n, status) => ev(id, n, status, { ...rl({ lane_mode: "off" }), imported: true, app_paid: { a: 99 } });
    const mix = (s) => club({ members: mem("a", "b"), settings: { start_balance: 10, ...s }, abende: [imp("i1", 30, { a: "play" }), imp("i2", 20, { a: "excused", b: "play" }), imp("i3", 19, { a: "play" }), fee("i4", 25, { b: "play" }, 5)] });
    const show = (x) => [x.rows.map((y) => y.fee).join(), x.fees.missing, x.fees.old ? `${x.fees.old.fee}>${x.fees.old.later.join("/")}` : "-"].join("|");
    out.alt = show(P(mix({ old_fee: 3, old_fee_until: iso(20) }), "", "fees")); out.altNull = show(P(mix({ old_fee: 0, old_fee_until: iso(20) }), "", "fees"));
    out.altOhne = show(P(mix({}), "", "fees")); out.altHalb = show(P(mix({ old_fee: 3 }), "", "fees")); out.altTag = show(P(mix({ old_fee: 3, old_fee_until: iso(20) }), iso(30), "fees"));
    out.grund0 = P(club({ settings: { start_balance: 5 }, abende: [fee("z", 3, { a: "play" }, 0)] }), "", "fees").err;
    // 🎲 200 ausgedachte Clubs: Summe immer genau der Kassenstand
    let bad = 0, z = 7; const rnd = (n) => (z = (z * 1103515245 + 12345) % 2147483648) % n;
    for (let i = 0; i < 200; i++) { const ids = [..."abcdefghijk"].slice(0, 1 + rnd(11)); const x = P(club({ members: mem(...ids), settings: { start_balance: (1 + rnd(99999)) / 100 }, abende: Array.from({ length: 1 + rnd(9) }, (_, k) => fee("r" + k, k + 1, Object.fromEntries(ids.map((m) => [m, ["play", "watch", "gone", "excused", "absent"][rnd(5)]])), rnd(900) / 100)) }), "", ["equal", "evenings", "fees"][i % 3]); if (!x.err && (sum(x) !== x.kasse || x.rows.some((y) => y.share < 0 || !Number.isInteger(y.net)))) bad++; }
    out.bad = bad;
    return out;
  });
  const want = { bsp: "12000|6|2,4|2000,8000|true", cent: "3334,3333,3333", rest: "1,3,6", weg: "2|2|1000|6000|1000|2500,2500", tag: "1200|500|2|850,350,0", tag2: "1700|0|2", heute: true, leer: "empty", minus: "minus", null0: "evenings", niemand: "members", schuld: "-2000,3000|1000", grund: "9000|9000|5000|3000,2000|5400,3600|yes", regeln: "1000,500,500|some|true", alt: "1100,800|false|3>5", altNull: "500,500|false|0>5", altOhne: "1500,1000|true|-", altHalb: "1500,1000|true|-", altTag: "300,0|false|3>", grund0: "fees", bad: 0 };
  for (const [k, v] of Object.entries(want)) check(`Auszahlung rechnen: ${k}`, r[k] === v, `${r[k]} statt ${v}`);
}
{
  const n0 = await p.evaluate(() => fake.applied.length), before0 = await p.evaluate(() => JSON.stringify([fake.data.members, fake.data.kasse, fake.data.abende]));
  await tap('[data-a="tab"][data-v="kasse"]');
  const club = (name) => p.evaluate((n) => { const c = document.querySelector("#c1"); fake.data.settings.club_info = c._server.settings.club_info = n ? { name: n } : {}; c._undo = null; c._force = true; c._render(); }, name);
  await club("Die Testkugeln");
  await shot("20-kasse-knopf.png");
  await tap('[data-a="payout"]');
  check("Auszahlung: niemand angekreuzt, heute, nach Abenden", await sr(`const i = [...h.querySelectorAll('[data-a="posel"]')], t = new Date(); return i.length === 6 && i.every((x) => !x.checked) && h.querySelector('[data-a="poday"]').value === [t.getFullYear(), String(t.getMonth() + 1).padStart(2, "0"), String(t.getDate()).padStart(2, "0")].join("-") && h.querySelector('[data-a="pomode"].on').dataset.v === "evenings";`));
  check("Auszahlung: Gast steht nicht in der Liste, Summe = Kassenstand", await sr(`return !/Gast Gustav/.test(h.textContent) && h.querySelector('.posum .amt').textContent === h.querySelector('.tiles .tile b').textContent;`));
  await tap('[data-a="posel"][data-id="m1"]'); await tap('[data-a="posel"][data-id="m5"]');
  const calc = await p.evaluate(() => { const c = document.querySelector("#c1"), x = c._poCalc(c._data), f = (v) => new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" }).format(v / 100).replace(/\u00a0/g, " "); return { a: f(x.rows[0].net), sum: f(x.sum), left: f(x.left), ok: x.sum === x.rows[0].net + x.rows[4].net && x.sum + x.left === x.kasse }; });
  const two = await sr(`return [...h.querySelectorAll('.tile.po2 b')].map((x) => x.textContent.replace(/\\u00a0/g, " ")).join("|");`);
  check("Auszahlung: Summe und Rest stimmen", calc.ok && two === `${calc.sum}|${calc.left}`, JSON.stringify(calc) + two);
  await shot("21-auszahlung.png");
  const save = async (name) => { const [x] = await Promise.all([p.waitForEvent("download"), p.locator("#c1").locator('[data-a="popdf"]').click()]); const file = path.join(process.env.SHOTS || "/tmp", name); await x.saveAs(file); return pdfText(file); };
  const pages = (name) => (fs.readFileSync(path.join(process.env.SHOTS || "/tmp", name)).toString("latin1").match(/\/Type \/Page /g) || []).length;
  const t2 = await save("22-zwei-personen.pdf");
  check("PDF: ein Blatt pro Person mit Tabelle, Rechenweg, Hinweis, Erklärung, Unterschrift, ohne Gewähr", pages("22-zwei-personen.pdf") === 2 && ["Rechnerische Anteile an der Kegelkasse · Stand", "# Name Abende Anteil offen Rechn. Anteil", "So gerechnet:", "Der Kegelclub wird nicht", "Name Datum Unterschrift", "ohne Gewähr."].every((x) => t2.split(x).length === 3) && !/Gast Gustav/.test(t2), t2);
  check("PDF: Name und Betrag eingetragen, kein Platzhalter übrig", t2.includes(`Kulanzzahlung von ${calc.a}.`) && !/\[|____/.test(t2) && (t2.match(/Anna Beispiel/g) || []).length === 3 && (t2.match(/Emil Neuner/g) || []).length === 3, t2);
  check("PDF: Kegelabend läuft noch → kein Satz „Kegelbahn ist bereits bezahlt“", !/Kegelbahn/.test(t2));
  await tap('[data-a="posel"][data-id="m1"]'); await tap('[data-a="posel"][data-id="m5"]');
  const t1 = await save("23-leer.pdf");
  check("PDF ohne Häkchen: ein Blatt mit leeren Linien", pages("23-leer.pdf") === 1 && /Kulanzzahlung von ____________ €\./.test(t1) && (t1.match(/Anna Beispiel/g) || []).length === 1, t1);
  await tap('[data-a="posel"][data-id="m1"]'); await tap('[data-a="posel"][data-id="m5"]');
  // ✍️ eigener Text über ⚙️, Zurück führt wieder zur Auszahlung, die Häkchen bleiben
  await tap('[data-a="potextgo"]');
  check("Text der Erklärung: Mustertext + Hinweis „nicht rechtlich geprüft“", await sr(`return /einmalige, freiwillige Kulanzzahlung von \\[Betrag\\]/.test(h.querySelector('[data-a="potext"]').value) && /Mustertext, nicht rechtlich geprüft/.test(h.querySelector('.pagebody').textContent);`));
  await shot("24-text.png");
  await p.locator("#c1").locator('[data-a="potext"]').fill("[Name] bekommt [Betrag] von [Clubname]. Tschüss!");
  await p.locator("#c1").locator(".sechead").click(); await p.waitForTimeout(300);
  await tap('[data-a="back"]');
  check("Zurück zur Auszahlung, Häkchen noch da", await sr(`return h.querySelectorAll('[data-a="posel"]:checked').length === 2;`));
  const t3 = await save("abrechnung-eigener-text.pdf");
  check("PDF mit eigenem Text", t3.includes(`Anna Beispiel bekommt ${calc.a} von Die Testkugeln. Tschüss!`), t3);
  await tap('[data-a="potextgo"]'); await tap('[data-a="potextreset"]');
  check("Mustertext zurückgeholt", await sr(`return /^Ich erhalte aus der Kegelkasse/.test(h.querySelector('[data-a="potext"]').value) && !h.querySelector('[data-a="potextreset"]');`));
  await tap('[data-a="back"]');
  await tap('[data-a="pomode"][data-v="equal"]');
  check("Zu gleichen Teilen: alle Anteile höchstens 1 Cent auseinander", await p.evaluate(() => { const c = document.querySelector("#c1"), s = c._poCalc(c._data).rows.map((x) => x.share); return Math.max(...s) - Math.min(...s) <= 1; }));
  check("Zu gleichen Teilen: Seite zeigt keine Abende", await sr(`return ![...h.querySelectorAll('.item.po .tag')].some((x) => /Abend/.test(x.textContent)) && /Kassenstand und offene Beträge gelten/.test(h.textContent);`));
  await p.evaluate(() => { document.querySelector("#c1")._po.sel = new Set(["m1"]); });
  const q1 = await save("27-gleiche-teile.pdf");
  check("PDF zu gleichen Teilen: Rechenweg, Kästchen und Tabelle ohne Abende", /# Name Anteil offen Rechn\. Anteil/.test(q1) && /6 aktuelle Mitglieder/.test(q1) && /zu gleichen Teilen auf die 6 aktuellen/.test(q1) && /spielt keine Rolle/.test(q1) && !/Abend|Anwesenheit|Gezählt/.test(q1), q1);
  // 💶 Nach Grundbeträgen, mit drei ausgedachten Abenden aus „Alle Neune“ (November 2023 bis Januar 2024)
  const imported = (on) => p.evaluate((on) => { const c = document.querySelector("#c1"), play = (...m) => Object.fromEntries(m.map((x) => [x, "play"]));
    const evs = [["im1", "2023-11-10", play("m1", "m2", "m3")], ["im2", "2023-12-08", { ...play("m1", "m2", "m5"), m3: "excused" }], ["im3", "2024-01-12", { ...play("m1", "m2", "m3", "m5"), m6: "excused" }]];
    for (const d of [fake.data, c._server]) { d.abende = d.abende.filter((e) => !e.imported); if (on) d.abende.unshift(...evs.map(([id, date, status]) => ({ id, date, started: Date.parse(date), closed: true, booked: true, hours: 0, status, counts: {}, prices: {}, rules: { base_fee: 7.5, lane_mode: "off", watch_pays: true, missing_pays: true, unexcused_extra: 0 }, imported: true, app_paid: {} }))); }
    c._force = true; c._render(); }, on);
  await tap('[data-a="pomode"][data-v="fees"]');
  check("Nach Grundbeträgen ohne importierte Abende: kein Hinweis", await sr(`return !h.querySelector('[data-a="pofeego"]');`));
  await imported(true);
  check("Nach Grundbeträgen: Kästchen, Beträge statt Abende, Hinweis auf früheren Grundbetrag", await sr(`const t = h.textContent.replace(/\\u00a0/g, " "); return /Grundbeträge der 6 Mitglieder\\s*270,00 €/.test(t) && /Grundbeträge 52,50 €/.test(t) && !/\\d Abende/.test([...h.querySelectorAll('.item.po')].map((x) => x.textContent).join()) && !!h.querySelector('[data-a="pofeego"]');`), await sr(`return h.querySelector('.pagehost').textContent;`));
  await shot("29-grundbetraege-hinweis.png");
  await tap('[data-a="pofeego"]');
  const setOld = async (k, v) => { const x = p.locator("#c1").locator(`[data-a="oldfee"][data-v="${k}"]`); await x.fill(v); await x.blur(); await p.waitForTimeout(250); };
  check("Regeln: Feld „Früherer Grundbetrag“ ist leer da", await sr(`return [...h.querySelectorAll('[data-a="oldfee"]')].map((x) => x.value).join("|") === "|";`));
  await setOld("old_fee", "4,00");
  check("Regeln: nur Betrag → Datum fehlt noch", await sr(`return /Es fehlt noch das Datum/.test(h.textContent);`));
  await setOld("old_fee_until", "2023-12-08");
  check("Früherer Grundbetrag wird gespeichert", await p.evaluate(() => fake.data.settings.old_fee === 4 && fake.data.settings.old_fee_until === "2023-12-08") && await sr(`return !/Es fehlt noch/.test(h.textContent);`));
  await shot("30-frueherer-grundbetrag.png");
  await tap('[data-a="back"]');
  check("Zurück zur Auszahlung: Hinweis weg, beide Beträge und Datum stehen da", await sr(`const t = h.textContent.replace(/\\u00a0/g, " "); return !h.querySelector('[data-a="pofeego"]') && /4,00 € bis 08\\.12\\.2023, danach 7,50 €/.test(t) && /Grundbeträge 45,50 €/.test(t);`));
  await p.evaluate(() => { const c = document.querySelector("#c1"); c._po.sel = new Set(["m1"]); c._force = true; c._render(); });
  await shot("31-grundbetraege.png");
  const f1 = await save("32-grundbetraege.pdf");
  check("PDF nach Grundbeträgen: Spalte, Kästchen und Rechenweg", pages("32-grundbetraege.pdf") === 1 && /# Name Grundbeträge Anteil offen Rechn\. Anteil/.test(f1) && /245,50 € Grundbeträge der 6 Mitglieder/.test(f1) && /× eigene Grundbeträge ÷ 245,50 €\./.test(f1) && /zählt auch bei Abwesenheit\./.test(f1) && /4,00 € bis 08\.12\.2023, danach 7,50 €/.test(f1) && /ohne Gewähr/.test(f1) && /Name Datum Unterschrift/.test(f1) && !/Anwesenheiten|eigene Abende/.test(f1), f1);
  await p.locator("#c1").locator('[data-a="poday"]').fill("2001-01-01"); await p.locator("#c1").locator('[data-a="poday"]').blur(); await p.waitForTimeout(200);
  await tap('[data-a="pomode"][data-v="evenings"]');
  check("Stichtag vor dem ersten Abend: Hinweis statt Tabelle, keine PDFs", await sr(`return /war niemand an einem Kegelabend/.test(h.textContent) && !h.querySelector('[data-a="popdf"]');`));
  await club(""); // ohne Clubnamen steht „unserem Kegelclub“ da
  // 🌍 Englisch: auf der Seite und in den PDFs bleibt kein deutsches Wort stehen
  await p.evaluate(() => { const c = document.querySelector("#c1"); c._po = { day: "", mode: "evenings", sel: new Set(["m1"]) }; c.setConfig({ title: "Kegelclub", language: "en" }); c.hass = c._hass; });
  await p.waitForTimeout(500);
  const de = /[äöüß]|\b(der|die|das|und|nicht|Abend|Kasse|Anteil|offen|Summe|Betrag)\b/i, enPage = await sr(`return h.querySelector('.pagehost').textContent;`);
  check("Englisch: Seite ganz übersetzt", /Calculate payout/.test(enPage) && !de.test(enPage), enPage.match(de)?.[0] + " in " + enPage);
  await shot("25-english.png");
  const e1 = await save("26-en.pdf");
  check("Englisch: PDF ganz übersetzt", /Calculated shares of the club cash · as of/.test(e1) && /I receive a one-time, voluntary goodwill payment of €/.test(e1) && /our bowling club/.test(e1) && /Signature/.test(e1) && !de.test(e1), e1.match(de)?.[0] + " in " + e1);
  await tap('[data-a="pomode"][data-v="equal"]');
  const e2 = await save("28-en-equal.pdf"), enPage2 = await sr(`return h.querySelector('.pagehost').textContent;`);
  check("Englisch: auch zu gleichen Teilen ganz übersetzt", /current members/.test(e2) && /does not matter/.test(e2) && !/evening/i.test(e2) && !de.test(e2) && !de.test(enPage2), (e2.match(de)?.[0] || enPage2.match(de)?.[0]) + " in " + e2);
  await imported(true); await tap('[data-a="pomode"][data-v="fees"]');
  const e3 = await save("33-en-grundbetraege.pdf"), enPage3 = await sr(`return h.querySelector('.pagehost').textContent;`);
  check("Englisch: auch nach Grundbeträgen ganz übersetzt", /by base fees/.test(enPage3) && /own base fees ÷/.test(e3) && /until .* then/.test(e3) && !/Grundbe/.test(e3 + enPage3) && !de.test(e3) && !de.test(enPage3), (e3.match(de)?.[0] || enPage3.match(de)?.[0]) + " in " + e3 + enPage3);
  await p.evaluate(() => { for (const s of [fake.data.settings, document.querySelector("#c1")._server.settings]) { s.old_fee = null; s.old_fee_until = ""; } }); await imported(true);
  await tap('[data-a="pofeego"]');
  const enRules = await sr(`return h.querySelector('.pagebody').textContent;`);
  check("Englisch: Feld und Hinweis übersetzt", /Former base fee/.test(enRules) && /valid until/.test(enRules) && !/Früher|galt/.test(enRules), enRules);
  await tap('[data-a="back"]'); await imported(false);
  await tap('[data-a="potextgo"]');
  const enSet = await sr(`return h.querySelector('.pagebody').textContent + h.querySelector('[data-a="potext"]').value;`);
  check("Englisch: Text-Seite ganz übersetzt", !de.test(enSet), enSet.match(de)?.[0] + " in " + enSet);
  const enGuide = await sr(`const g = document.createElement("div"); g.innerHTML = h.host._guideView(); return [...g.querySelectorAll("details")].filter((x) => /Auszahlung berechnen/.test(x.querySelector("summary").textContent)).map((x) => customElements.get("kegelclub-card").i18n.kcT(customElements.get("kegelclub-card").i18n.kcBlockKey(x.querySelector(":scope > div")))).join();`);
  check("Englisch: Anleitungs-Kapitel übersetzt", /only calculates/.test(enGuide) && !/Ankreuzen/.test(enGuide), enGuide.slice(0, 200));
  const enGuests = await sr(`const g = document.createElement("div"); g.innerHTML = h.host._guideView(); const K = customElements.get("kegelclub-card").i18n; return [...g.querySelectorAll("details")].filter((x) => /Gäste|Was kostet was/.test(x.querySelector("summary").textContent)).map((x) => K.kcT(K.kcBlockKey(x.querySelector(":scope > div")))).join();`);
  check("Englisch: Anleitung zu Gästen und Beträgen übersetzt", /Guests pay the base fee/.test(enGuests) && /Guests pay<\/b> the base fee/.test(enGuests) && !/Grundbetrag/.test(enGuests), enGuests.slice(0, 300));
  await p.evaluate(() => { const c = document.querySelector("#c1"); c.setConfig({ title: "Kegelclub", language: "de" }); c.hass = c._hass; });
  await p.waitForTimeout(100);
  await tap('[data-a="back"]'); await tap('[data-a="back"]');
  check("Zurück führt zur Kasse", await sr(`return !!h.querySelector('[data-a="payout"]');`));
  const sent = await p.evaluate((n) => fake.applied.slice(n).map((o) => o.type).join(), n0);
  check("Auszahlung bucht nichts und ändert nichts (nur Text und früherer Grundbetrag wurden gespeichert)", sent === "settings,settings,settings,settings" && before0 === await p.evaluate(() => JSON.stringify([fake.data.members, fake.data.kasse, fake.data.abende])), sent);
}

// 📴 Offline: Strafe landet im Postausgang und wird später nachgeschickt
await tap('[data-a="tab"][data-v="abend"]');
await p.evaluate(() => setOnline(false));
const before = await p.evaluate(() => fake.applied.length);
await tap('.pp[data-id="m1"]');
await tap('.fine[data-id="s2"]');
check("Offline: Änderung wartet im Handy", await p.evaluate(() => JSON.parse(localStorage.getItem("kegelclub_queue") || "[]").length === 1));
await p.evaluate(() => setOnline(true));
await p.waitForTimeout(400);
check("Wieder online: nachgeschickt", await p.evaluate((n) => fake.applied.length === n + 1 && JSON.parse(localStorage.getItem("kegelclub_queue") || "[]").length === 0, before));

// 🔒📴 PIN ohne Netz: Karte prüft selbst mit dem Offline-Schlüssel (beta.10)
{
  const salt = "a1b2c3d4e5f60718293a4b5c6d7e8f90", hash = (await import("crypto")).pbkdf2Sync("4711", Buffer.from(salt, "hex"), 100000, 32, "sha256").toString("hex");
  const keys = async (pin) => { for (const k of pin) await sr(`h.querySelector('[data-a="pkey"][data-v="${k}"]').click();`); };
  const push = (po) => p.evaluate((po) => { fake.pin = "4711"; fake.data.pin = true; fake.data.pin_off = po; fake.data.settings.lock_all = true; cb && cb(JSON.parse(JSON.stringify(fake.data))); }, po);
  await push(null); await p.waitForTimeout(80);
  await p.evaluate(() => setOnline(false)); await p.waitForTimeout(60);
  check("Offline + PIN: Zahlenfeld da", await sr(`return !!h.querySelector('.ppad');`));
  await keys("4711✔"); await p.waitForTimeout(150);
  check("Offline ohne Schlüssel: ehrlicher Hinweis, bleibt zu", await sr(`return !!h.querySelector('.ppad');`) && await p.evaluate(() => toasts.some((t) => t.includes("kennt das Gerät noch nicht"))), await p.evaluate(() => toasts.slice(-2).join(" | ")));
  await p.evaluate(() => setOnline(true)); await push({ salt, iter: 100000, hash }); await p.waitForTimeout(80);
  await p.evaluate(() => setOnline(false)); await p.waitForTimeout(60);
  await keys("0000✔"); await p.waitForTimeout(400);
  check("Offline: falsche PIN bleibt zu", await sr(`return !!h.querySelector('.ppad');`) && await p.evaluate(() => toasts.at(-1) === "❌ Falsche PIN"), await p.evaluate(() => toasts.slice(-2).join(" | ")));
  await keys("4711✔"); await p.waitForTimeout(400);
  check("Offline: richtige PIN entsperrt", !(await sr(`return !!h.querySelector('.ppad');`)), await p.evaluate(() => toasts.slice(-3).join(" | ")));
  await p.evaluate(() => { fake.pin = null; fake.data.pin = false; fake.data.pin_off = null; fake.data.settings.lock_all = false; localStorage.removeItem("kegelclub_pinfehler"); setOnline(true); cb && cb(JSON.parse(JSON.stringify(fake.data))); });
  await p.waitForTimeout(150);
}

// 📊 Statistik + 👥 Mitglieder + ⚙️
await tap('[data-a="tab"][data-v="stats"]');
check("Statistik Überblick: Zahlen, Rekorde, Könige", await sr(`return h.querySelectorAll('.kpis .tile').length >= 4 && h.querySelectorAll('.recs .tile').length > 0 && h.querySelectorAll('.kings .tile').length > 0;`));
const months = new Date().getMonth() + 1; // 📅 das laufende Jahr zeigt nur die Monate bis heute, im Januar (1 Monat) noch keine Säulen
check("Statistik: Kasse übers Jahr als Säulen (letzte = jetzt)", await sr(`return h.querySelectorAll('.st .yrmonths span').length === ${months > 1 ? months : 0} && !!h.querySelector('.st .yrmonths span.best') === ${months > 1};`));
await shot("4-statistik.png");
await tap('[data-a="stattab"][data-v="people"]');
check("Statistik Personen: Balken + Tabelle", await sr(`return h.querySelectorAll('.hbar.click').length > 0 && h.querySelectorAll('table.sttab tr.click').length > 0;`));
await shot("4b-statistik-personen.png");
await tap('table.sttab tr.click');
check("Statistik Person: eigene Seite", await sr(`return !!h.querySelector('.hero') && /Abend für Abend|Welche Strafen/.test(h.textContent);`));
await shot("4c-statistik-person.png");
await tap('[data-a="stattab"][data-v="evs"]');
check("Statistik Abende: Tabelle", await sr(`return h.querySelectorAll('table.sttab tr[data-a="evopen"]').length > 0;`));
await shot("4d-statistik-abende.png");
await tap('table.sttab tr[data-a="evopen"]');
await tap('[data-a="back"]');
check("Abend aus Statistik: Zurück landet wieder in Statistik", await sr(`return !!h.querySelector('.stseg');`));
await tap('[data-a="stattab"][data-v="fines"]');
check("Statistik Strafen: Matrix", await sr(`return h.querySelectorAll('table.matrix td').length > 0 && !!h.querySelector('.pie .disc');`));
await shot("4e-statistik-strafen.png");
await p.locator("#c1").locator('select[data-a="yearpick"]').selectOption("0"); await p.waitForTimeout(150);
await tap('[data-a="stattab"][data-v="over"]');
check("Statistik alle Jahre (Ausklappliste „Alle Jahre“ ganz oben und gewählt)", await sr(`const s = h.querySelector('.yearnav select'); return s.value === "0" && /Alle Jahre/.test(s.options[0].textContent) && !h.querySelector('.yearnav .btn') && h.querySelectorAll('.kpis .tile').length >= 4;`));
// 🎨 1.0.7-beta.1: Look wie Statistik der Einkaufsliste
check("Statistik-Look wie Einkaufsliste: lila Reiter-Pillen, Jahr-Chips, Emoji-Überschriften, Kasse als Säulen", await sr(`return h.querySelectorAll('.st .sttabs .tab').length === 4 && !!h.querySelector('.st .sttabs .tab.active') && h.querySelectorAll('.st .yrsel select option').length >= 2 && h.querySelectorAll('.st h4.sth .em').length >= 3 && !h.querySelector('.st .ghead');`));
await p.locator("#c1").locator('select[data-a="yearpick"]').selectOption({ index: 1 }); await p.waitForTimeout(150);
check("Kein Reiter „Mitglieder“ mehr", await sr(`return !h.querySelector('[data-a="tab"][data-v="edit"]');`));
await tap('[data-a="tab"][data-v="set"]');
await tap('.lgbox >> nth=0');
await tap('[data-a="sheet"][data-v="club"]');
check("⚙️ → Mitglieder & Strafen: Mitglieder + Gast + Strafen gelistet", await sr(`return /Gast Gustav/.test(h.textContent) && /Alle Neune/.test(h.textContent);`));
// 📸 Foto für Anna
await tap('[data-a="open"][data-k="member"][data-id="m1"]');
const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFklEQVR4nGP8z8DAwMDAxMDAwMDAAAANHQEDasKb6QAAAABJRU5ErkJggg==", "base64");
await p.locator("#c1").locator('input[data-a="photofile"]').setInputFiles({ name: "anna.png", mimeType: "image/png", buffer: png });
await p.waitForTimeout(300);
await tap('form[data-a="save"] button[type="submit"]');
last = await p.evaluate(() => fake.applied.at(-1));
check("Foto gespeichert (klein, JPEG)", last?.type === "member_save" && /^data:image\/jpeg;base64,/.test(last.item.photo || "") && last.item.photo.length < 20000, JSON.stringify(last).slice(0, 200));
check("Foto in der Liste", await sr(`return !!h.querySelector('[data-id="m1"] img.phav');`));
await shot("4f-mitglieder.png");
await tap('[data-a="back"]');
// 🏠 Über den Club
await tap('[data-a="sheet"][data-v="about"]');
await p.locator("#c1").locator('input[data-a="clubinfo"][data-v="name"]').fill("Die Testkugeln");
await p.locator("#c1").locator('input[data-a="clubinfo"][data-v="name"]').press("Tab");
await p.locator("#c1").locator('input[data-a="clubinfo"][data-v="founded"]').fill("2019-05-11");
await p.locator("#c1").locator('textarea[data-a="clubinfo"]').click();
await p.locator("#c1").locator('.sechead').click();
await p.waitForTimeout(300);
check("Über den Club: gespeichert + Alter", await p.evaluate(() => fake.data.settings.club_info?.name === "Die Testkugeln" && fake.data.settings.club_info?.founded === "2019-05-11") && await sr(`return /Jahre/.test(h.querySelector('.hero')?.textContent || '');`), await p.evaluate(() => JSON.stringify(fake.data.settings.club_info)));
await shot("4g-ueber-den-club.png");
await tap('[data-a="back"]');
await tap('.lgbox >> nth=1');
await tap('[data-a="sheet"][data-v="rules"]');
check("Regeln: Grundbetrag 7,5", await sr(`return h.querySelector('input[data-v="base_fee"]')?.value === "7,5";`));
check("Regeln: Erklärungen erst zu (ⓘ statt Textwand)", await sr(`return h.querySelectorAll('.finfo').length >= 5 && !h.querySelector('[data-fh="base_fee"]').checkVisibility();`));
await tap('.finfo[data-v="base_fee"]');
check("Regeln: ⓘ antippen klappt die Erklärung auf", await sr(`const x = h.querySelector('[data-fh="base_fee"]'); return x.checkVisibility() && /ab sofort/.test(x.textContent) && h.querySelector('.finfo[data-v="base_fee"]').getAttribute('aria-expanded') === 'true';`));
await shot("5-regeln.png");
await tap('.finfo[data-v="base_fee"]');
check("Regeln: vier Gruppen, Texte linksbündig", await sr(`const v = h.querySelector('input[data-v="guest_pays"]').closest(".switch").querySelector(".vt"), l = (x) => Math.round(x.getBoundingClientRect().left); return h.querySelectorAll('.rbox').length === 4 && l(v.querySelector("b")) === l(v.querySelector("small"));`));
await shot("34-regeln.png");
{ // 👤 Gäste-Schalter: wirkt auf den laufenden Abend, abgeschlossene Abende bleiben
  const fees = () => p.evaluate(() => { const K = customElements.get("kegelclub-card"), d = fake.data, mm = Object.fromEntries(d.members.map((m) => [m.id, m])), ss = Object.fromEntries(d.strafen.map((s) => [s.id, s])); const ev = (e) => K.bill({ ...e, status: { ...e.status, g1: "play" } }, mm, ss, d.settings).people; const run = d.abende.find((e) => !e.closed), old = d.abende.find((e) => e.closed); return [ev(run).g1.fee, ev(run).m1.fee, ev(old).g1.fee].join("|"); });
  const a = await fees(); await tap('input[data-v="guest_pays"]'); await p.waitForTimeout(200);
  const b2 = await fees(); await tap('input[data-v="guest_pays"]'); await p.waitForTimeout(200);
  check("Gäste-Schalter: nur Gäste zahlen keinen Grundbetrag, alte Abende bleiben", a === "7.5|7.5|7.5" && b2 === "0|7.5|7.5" && (await fees()) === a, a + " / " + b2);
}
check("Regeln: nochmal antippen klappt sie zu", await sr(`return !h.querySelector('[data-fh="base_fee"]').checkVisibility();`));
await tap('[data-a="back"]');

// 🌍 Englisch
await p.evaluate(() => { const c = document.querySelector("#c1"); c._view = "kasse"; c._sheet = null; c.setConfig({ title: "Kegelclub", language: "en" }); c.hass = c._hass; });
await p.waitForTimeout(500);
await shot("6-english.png");
check("Englisch: Kasse heißt „Club cash“", await sr(`return /Club cash/.test(h.querySelector('.hero .lbl').textContent);`), await sr(`return h.querySelector('.hero .lbl').textContent;`));
await p.evaluate(() => { const c = document.querySelector("#c1"); c.setConfig({ title: "Kegelclub", language: "de" }); c.hass = c._hass; });
await new Promise((r) => setTimeout(r, 80));

// 📱 Offline-App: Anmeldeseite lädt ohne Fehler
const a = await b.newPage({ viewport: { width: 390, height: 760 }, deviceScaleFactor: shots ? 2 : 1 });
a.on("pageerror", (e) => errs.push("app: " + String(e)));
await a.goto(`http://localhost:${port}/kegelclub/app/`);
await a.waitForSelector("#loginBtn");
check("App: Anmeldeseite da", await a.evaluate(() => document.querySelector("h1")?.textContent === "Kegelclub"));
check("App: Icon lädt", await a.evaluate(() => { const i = document.querySelector(".login img"); return i && i.complete && i.naturalWidth === 192; }));
if (shots) await a.screenshot({ path: path.join(shots, "6-app-anmeldung.png") });

// 🆕 1.0.1-beta.1: Reiter, Texte, Abrechnung ohne −, In Kasse buchen, Buchung ändern, PIN für Kasse, Kegelfigur
{
  const redraw = () => p.evaluate(() => { const c = document.querySelector("#c1"); c._force = true; c._render(); });
  await p.evaluate(() => { const c = document.querySelector("#c1"); c._view = "abend"; c._open = null; c._pad = null; c._sheet = null; });
  await redraw(); await p.waitForTimeout(100);
  check("Reiter: Abend · Statistik · Kasse", await sr(`return [...h.querySelectorAll('.tabs .tab')].map((x) => x.dataset.v).join() === "abend,stats,kasse";`), await sr(`return [...h.querySelectorAll('.tabs .tab')].map((x) => x.dataset.v).join();`));
  check("Oben klar: „Grundbetrag kassiert: … von …“ und Kegelbahn extra", await sr(`const t = h.querySelector('.hero').textContent; return /Grundbetrag kassiert:/.test(t) && /von/.test(t) && /In Kasse buchen/.test(t) && !/beim Abschließen in der Kasse/.test(t);`), await sr(`return h.querySelector('.hero').textContent;`));
  check("Schalter heißt „Heute keine Strafen berechnen“", await sr(`return /Heute keine Strafen berechnen/.test(h.querySelector('.evbar').textContent);`));
  check("Abrechnung: kein − an gezählten Strafen", await sr(`return !h.querySelector('.bill [data-a="minus"]') && h.querySelectorAll('.bill .chipx').length > 0;`));
  p.once("dialog", (x) => x.accept());
  await tap('[data-a="evclose"]');
  check("Nach „Abend abschließen“: „In Kasse buchen“ rechts neben „Wieder öffnen“", await sr(`const bk=h.querySelector('[data-a="evbook"]'); return !!bk && bk.previousElementSibling?.dataset.a === "evreopen" && /Kegelabend/.test(h.querySelector('.sechead').textContent);`));
  await shot("7-in-kasse-buchen.png");
  await tap('[data-a="back"]');
  check("Ohne Buchen geht's nicht weiter (kein „Kegelabend starten“)", await sr(`return !h.querySelector('form[data-a="evstart"]') && !!h.querySelector('[data-a="evbook"]');`));
  check("Nach dem Abschließen: Grundbetrag nur noch Anzeige", await sr(`return !h.querySelector('.bill [data-a="basetoggle"]') && [...h.querySelectorAll('.bill .tag')].some((x) => /Grundbetrag/.test(x.textContent));`));
  const nApplied = await p.evaluate(() => fake.applied.length);
  await tap('.bill [data-a="coin"][data-ev]');
  last = await p.evaluate(() => fake.applied.at(-1));
  check("Nach dem Abschließen: 🪙 rechts abhaken klappt", (await p.evaluate(() => fake.applied.length)) > nApplied && (last?.type === "pay" ? last.abend && last.tag === "fines" : last?.type === "kasse_delete"), JSON.stringify(last));
  await tap('.head [data-a="calc"]');
  check("Nach dem Abschließen: 🧮 da, ganz normaler Rechner (ohne A)", await sr(`return !!h.querySelector('.calc') && !h.querySelector('.calc [data-v="A"]') && !h.querySelector('.calc [data-a="cuse"][data-v="in"]');`));
  for (const k of ["7", ",", "5", "×", "4", "="]) await tap(`.calc [data-a="ckey"][data-v="${k}"]`);
  check("Rechner nach dem Abend: 7,5 × 4 = 30", await sr(`return h.querySelector('.calc .expr').textContent.trim() === "30";`), await sr(`return h.querySelector('.calc .expr').textContent;`));
  await shot("7b-rechner-nach-abend.png");
  await tap('.head [data-a="calc"]');
  await tap('[data-a="evbook"]');
  last = await p.evaluate(() => fake.applied.at(-1));
  check("„In Kasse buchen“ schickt abend_book und geht zurück zum Start", last?.type === "abend_book" && await sr(`return !!h.querySelector('form[data-a="evstart"]');`), JSON.stringify(last));
  // 📅 Abend vorplanen: Absagen vorher antippen, beim Start stehen sie gleich richtig da
  check("Vorplanen: am Anfang zugeklappt, nur die Kopfzeile", await sr(`return !!h.querySelector('[data-a="planfold"][aria-expanded="false"]') && !h.querySelector('.ppl.plan');`));
  await tap('[data-a="planfold"]');
  check("Vorplanen: Tipp auf die Überschrift klappt auf", await sr(`return !!h.querySelector('[data-a="planfold"][aria-expanded="true"]') && !!h.querySelector('.ppl.plan');`));
  check("Vorplanen: alle Mitglieder (ohne Gäste) mit „kommt“", await sr(`const t = [...h.querySelectorAll('.ppl.plan .pp')]; return t.length === 6 && t.every((x) => /kommt/.test(x.textContent));`));
  await tap('.ppl.plan .stbtn[data-id="m3"]');
  last = await p.evaluate(() => fake.applied.at(-1));
  check("Vorplanen: Carla antippen = abgemeldet", last?.type === "plan_status" && last.member === "m3" && last.status === "excused" && await sr(`return /abgemeldet/.test(h.querySelector('.ppl.plan .pp[data-id="m3"]').textContent);`), JSON.stringify(last));
  await tap('.ppl.plan .stbtn[data-id="m4"]'); await tap('.ppl.plan .stbtn[data-id="m4"]');
  check("Vorplanen: Dieter 2× = nicht abgemeldet, Kopf „1 abgemeldet · 1 nicht abgemeldet“", await sr(`return /nicht abgemeldet/.test(h.querySelector('.ppl.plan .pp[data-id="m4"]').textContent) && /1 abgemeldet · 1 nicht abgemeldet/.test(h.textContent);`));
  await p.locator("#c1").locator('input[data-a="plandate"]').fill("2099-12-05");
  await p.locator("#c1").locator('input[data-a="plandate"]').dispatchEvent("change");
  await p.locator("#c1").locator('input[data-a="plandate"]').blur();
  await p.waitForTimeout(300);
  last = await p.evaluate(() => fake.applied.at(-1));
  check("Vorplanen: Datum wird gemerkt und beim Start vorgeschlagen", last?.type === "plan_date" && last.date === "2099-12-05" && await sr(`return h.querySelector('form[data-a="evstart"] input[name="date"]').value === "2099-12-05";`), JSON.stringify(last));
  await shot("14-abend-vorplanen.png");
  const started = await p.evaluate(() => { const A = customElements.get("kegelclub-card").applyLocal, d = JSON.parse(JSON.stringify(fake.data)); A(d, { type: "abend_start", id: "neu", op_id: "x", ts: Date.now() }); const e = d.abende.find((x) => x.id === "neu"); return [e.status.m3, e.status.m4, e.status.m1, JSON.stringify(d.plan)].join(); });
  check("Vorplanen: beim Start Carla abgemeldet, Dieter nicht abgemeldet, Plan danach leer", started === "excused,absent,play,{}", started);
  await tap('[data-a="planfold"]');
  check("Vorplanen zu: Absagen stehen trotzdem in der Kopfzeile", await sr(`return !h.querySelector('.ppl.plan') && /1 abgemeldet · 1 nicht abgemeldet/.test(h.querySelector('[data-a="planfold"]').textContent);`));
  await tap('[data-a="planfold"]');
  await tap('[data-a="planclear"]');
  check("Vorplanung leeren", (await p.evaluate(() => fake.applied.at(-1)?.type)) === "plan_clear" && !(await sr(`return !!h.querySelector('[data-a="planclear"]');`)));
  await tap('[data-a="tab"][data-v="kasse"]');
  check("Kasse ohne PIN: Tipp zur PIN", await sr(`return /Mit einer PIN/.test(h.textContent);`));
  await tap('[data-a="open"][data-k="kedit"]');
  check("Buchung antippen = Formular zum Ändern (Name, Betrag, Datum)", await sr(`const f = h.querySelector('form[data-a="kedit"]'); return !!f && !!f.querySelector('input[name="amount"]') && !!f.querySelector('input[name="date"]');`));
  await shot("8-buchung-aendern.png");
  await p.locator("#c1").locator('form[data-a="kedit"] input[name="name"]').fill("Kranz Jubiläum groß");
  await p.locator("#c1").locator('form[data-a="kedit"] input[name="amount"]').fill("40");
  await tap('form[data-a="kedit"] button[type="submit"]');
  last = await p.evaluate(() => fake.applied.at(-1));
  check("Buchung geändert: kasse_edit mit Name, Betrag, Datum", last?.type === "kasse_edit" && last.name === "Kranz Jubiläum groß" && last.amount === 40 && /^\d{4}-\d\d-\d\d$/.test(last.date), JSON.stringify(last));
  // 🔒 mit PIN: Kasse und fertige Abende nur mit PIN
  await p.evaluate(() => { const c = document.querySelector("#c1"); c._server.pin = true; c._view = "abend"; });
  await redraw(); await p.waitForTimeout(100);
  if (!(await sr(`return /Gesperrt/.test(h.querySelector('[data-a="lock"]').title);`))) await tap('[data-a="lock"]'); // vom Offline-Test noch entsperrt → zusperren
  await tap('[data-a="tab"][data-v="kasse"]');
  check("Mit PIN: Kasse fragt nach der PIN", await sr(`return !!h.querySelector('.ppad') && /die Kasse/.test(h.textContent);`));
  await shot("9-kasse-pin.png");
  await p.evaluate(() => { const c = document.querySelector("#c1"); c._pad = null; c._view = "payout"; });
  await redraw(); await p.waitForTimeout(100);
  check("Mit PIN: Auszahlung fragt nach der PIN", await sr(`return !!h.querySelector('.ppad') && !h.querySelector('[data-a="posel"]') && /die Kasse/.test(h.textContent);`));
  await p.evaluate(() => { const c = document.querySelector("#c1"); c._pad = null; c._view = "ev"; c._evId = "ev7"; });
  await redraw(); await p.waitForTimeout(100);
  check("Mit PIN: fertiger Abend fragt nach der PIN", await sr(`return !!h.querySelector('.ppad') && /abgeschlossene Kegelabende/.test(h.textContent);`));
  await p.evaluate(() => { const c = document.querySelector("#c1"); c._server.pin = false; c._pad = null; c._view = "abend"; c._server.settings.mascot = true; });
  await redraw(); await p.waitForTimeout(100);
  check("Kegelfigur oben links (Schalter an)", await sr(`return !!h.querySelector('.head .mascotbox svg.mascot');`));
  await shot("10-kegelfigur.png");
  const deco = await p.evaluate(() => { const f = customElements.get("kegelclub-card").mascotDeco; return [f(new Date(2026, 11, 24)), f(new Date(2026, 9, 31)), f(new Date(2026, 6, 1)), f(new Date(2026, 0, 1))].join(); });
  check("Kegelfigur-Kostüme wie beim Sparschwein", deco === "santa,pumpkin,summer,party", deco);
  await tap('[data-a="tab"][data-v="set"]');
  await tap('.lgbox >> nth=4');
  await tap('[data-a="sheet"][data-v="mascot"]');
  check("⚙️ → Ansicht → Maskottchen: Vorschau mit Launen + Kostümen", await sr(`return h.querySelectorAll('.mascotprev svg').length === 14;`), await sr(`return h.querySelectorAll('.mascotprev svg').length;`));
  await shot("11-maskottchen-einstellung.png");
  await tap('[data-a="back"]'); await tap('[data-a="back"]');
}
// 🏠 Zweiter Club: Karte mit „buch“ fragt nach genau diesem Club, eigener Postausgang, Editor zeigt alle Clubs
const rb = await p.evaluate(async () => {
  fake.msgs = [];
  const c = document.createElement("kegelclub-card"); c.id = "c2"; c.setConfig({ buch: "Damenclub" }); document.body.append(c);
  c.hass = document.querySelector("#c1")._hass;
  await new Promise((res) => setTimeout(res, 80));
  const sub = fake.msgs.find((m) => m.type === "kegelclub/subscribe");
  const ed = document.createElement("kegelclub-card-editor"); document.body.append(ed);
  ed.setConfig({ buch: "Damenclub" }); ed.hass = c._hass;
  await new Promise((res) => setTimeout(res, 50));
  const opts = [...ed.querySelectorAll('select[data-k="buch"] option')].map((o) => [o.textContent, o.selected]);
  let changed = null; ed.addEventListener("config-changed", (e) => { changed = e.detail.config; });
  const sel = ed.querySelector('select[data-k="buch"]'); sel.value = ""; sel.dispatchEvent(new Event("change"));
  const out = { book: sub?.book, qk: c._qk, opts, changed, };
  c.remove(); ed.remove();
  return out;
});
check("Club: Karte abonniert genau ihr Buch", rb.book === "Damenclub", JSON.stringify(rb));
check("Club: eigener Postausgang im Handy", rb.qk === "kegelclub_queue_damenclub", rb.qk);
check("Club: Editor zeigt beide Bücher, „Damenclub“ gewählt", rb.opts.length === 2 && rb.opts[1][0] === "Damenclub" && rb.opts[1][1], JSON.stringify(rb.opts));
check("Club: Editor zurück auf erstes Buch entfernt „buch“", rb.changed && !("buch" in rb.changed), JSON.stringify(rb.changed));

// 📋 Kopieren, wenn das Handy die Zwischenablage sperrt (HA-App): Ersatzweg wie bei der Einkaufsliste, kein Fenster, kein Link
{
  let dialogs = 0; const onDlg = (dl) => { dialogs++; dl.dismiss(); }; p.on("dialog", onDlg);
  const r = await p.evaluate(async () => {
    const c = document.querySelector("#c1"), d = c._data || {};
    const oldUrl = d.app_url; d.app_url = "https://beispiel.ui.nabu.casa/kegelclub/app/";
    const oldCb = Object.getOwnPropertyDescriptor(Navigator.prototype, "clipboard");
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: () => Promise.reject(new Error("NotAllowedError")) } });
    const oldEx = document.execCommand; let copied = null;
    document.execCommand = (cmd) => { if (cmd === "copy") { const a = document.activeElement; const el = a?.shadowRoot?.activeElement || a; copied = (el?.value || "").slice(el.selectionStart, el.selectionEnd) || window.getSelection().toString(); } return true; };
    let toast = ""; const onT = (e) => { toast = e.detail?.message || ""; }; c.addEventListener("hass-notification", onT);
    const inp = document.createElement("input"); inp.id = "appUrl"; inp.value = d.app_url; c.shadowRoot.appendChild(inp);
    c._act({ dataset: { a: "appcopy" } }, new Event("click"));
    await new Promise((res) => setTimeout(res, 50));
    inp.remove(); c.removeEventListener("hass-notification", onT); document.execCommand = oldEx; delete navigator.clipboard; if (oldCb) Object.defineProperty(Navigator.prototype, "clipboard", oldCb); d.app_url = oldUrl;
    return { copied, toast };
  });
  p.off("dialog", onDlg);
  check("Offline-App-Adresse kopieren klappt auch ohne Zwischenablage-Erlaubnis (kein Fenster)", r.copied?.includes("/app/") && dialogs === 0 && /kopiert/i.test(r.toast), JSON.stringify({ ...r, dialogs }));
}
// 🆕 „Was ist neu“ wie Einkaufsliste: oranger Beta-Kasten, darunter max. 15 Neuerungen bis zur letzten offiziellen Version
{
  const r = await sr(`const c = h.host; const d = document.createElement("div"); d.innerHTML = c._newsHtml();
    const box = d.querySelector(".betabox"); const lis = [...d.querySelectorAll(":scope > div > ul > li")];
    return { box: box?.textContent || "", boxN: box?.querySelectorAll("li").length || 0, n: lis.length, head: d.querySelector(":scope > div > p.small")?.textContent || "", ver: [...d.querySelectorAll("b")].some((b) => /^v\d/.test(b.textContent)) };`);
  if (shots) { // 📸 „Was ist neu“ als Bild (nur mit SHOTS)
    await sr(`const d = document.createElement("div"); d.id = "kcnews"; d.style.cssText = "padding:12px;background:var(--card-background-color,#fff)"; d.innerHTML = h.host._newsHtml(); h.host.shadowRoot.appendChild(d); return 1;`);
    await p.locator("kegelclub-card >> #kcnews").first().screenshot({ path: path.join(shots, "9-was-ist-neu.png") });
    await sr(`h.host.shadowRoot.getElementById("kcnews")?.remove(); return 1;`);
  }
  check("Was ist neu: Beta-Kasten für 1.0.8-beta.4 mit „Auszahlung berechnen“", /Du bist in der Beta 1\.0\.8-beta\.4/.test(r.box) && /Auszahlung berechnen/.test(r.box) && /nach Grundbeträgen/.test(r.box) && /Gäste zahlen den Grundbetrag/.test(r.box) && r.boxN === 4, JSON.stringify(r));
  check("Was ist neu: höchstens 15 Neuerungen bis Version 1.0.7, offizielle 1.0.7 ganz oben", r.n > 0 && r.n <= 15 && /bis Version 1\.0\.7/.test(r.head) && !r.ver, JSON.stringify(r));
}
// ⭐ Credits: Stern-Knopf ist nur ein Link zur GitHub-Seite (nichts wird übertragen)
{
  const r = await sr(`const d = document.createElement("div"); d.innerHTML = h.host._creditsHtml(); const a = d.querySelector("a.elcbtn.star");
    return { href: a?.getAttribute("href") || "", txt: a?.textContent || "", target: a?.getAttribute("target") || "" };`);
  await p.waitForTimeout(300); // Download-Zahl ist inzwischen nachgeladen
  const dl = await sr(`const d = document.createElement("div"); d.innerHTML = h.host._creditsHtml(); const x = d.querySelector(".kcdl"); return { txt: x?.textContent || "", hidden: !!x?.hidden };`);
  check("Credits: „📥 rund 1.234 Downloads (Stand letztes Release)“ aus downloads.json", !dl.hidden && dl.txt === "📥 rund 1.234 Downloads (Stand letztes Release)", JSON.stringify(dl));
  check("Credits: ⭐-Knopf „Gefällt dir die Karte? Gib uns einen Stern“ öffnet das GitHub-Repo", r.href === "https://github.com/misterm2310/kegelclub-card" && /Gib uns einen Stern/.test(r.txt) && r.target === "_blank", JSON.stringify(r));
}
check("Keine Fehler in der Konsole", errs.length === 0, errs.join(" | "));
await b.close();
srv.close();
console.log(fails ? `\n${fails} Prüfung(en) fehlgeschlagen` : "\nAlles grün 🎉");
process.exit(fails ? 1 : 0);
