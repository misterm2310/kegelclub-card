<img src="docs/icon.png" width="96" align="right" alt="Icon">

# 🎳 Bowling club (Kegelclub) for Home Assistant

🇩🇪 **Deutsch?** → [README auf Deutsch](README.md)

**No more paper lists at the bowling alley.** Book fines with one tap, the bill calculates itself, and the club cash always knows who still owes what. In the dashboard, in the sidebar and as a phone app that also works offline.

One click opens it right in your Home Assistant: [![Open in HACS](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=misterm2310&repository=kegelclub-card&category=integration) [![Add integration](https://my.home-assistant.io/badges/config_flow_start.svg)](https://my.home-assistant.io/redirect/config_flow_start/?domain=kegelclub) [![Downloads](https://img.shields.io/github/downloads/misterm2310/kegelclub-card/total?label=Downloads)](https://github.com/misterm2310/kegelclub-card/releases)

![Preview – made-up names and numbers only](docs/screenshot.png)

> 🔒 **Your data stays with you.** Everything lives only in your Home Assistant. No cloud. This repo only contains made-up sample data.

---

## ✨ Features

- 🎳 **Bowling evening**: tap a person, tap a fine, done. Every tap = +1, with **−** and ↩️ undo, plus **custom fines** typed in by hand.
- 💶 **Collect at the table**: base fee at the start, fines via the coin in the bill.
- 📅 **Plan the evening**: enter cancellations in advance – when you start, they already show as “excused” or “no-show”.
- ⏰ **Base fee forgotten?** After 30 minutes a subtle hint appears if “Base fee collected” has not been pressed (can be switched off).
- 🏆 **Live records** during the evening: “Today: 12× gutter ball · record 18” – break it and you get 🔥 (can be switched off).
- 👥 **Five states**: bowling · watching · left early (pays no nines of the others afterwards) · excused · no-show – plus **guests** with the same rules (without the base fee if you like).
- 💸 **Your own list of fines**: name, icon, amount and **who pays** – the thrower or **all others who are bowling** (e.g. “all nine”).
- 🧮 **Rules are settings**: base fee, watchers pay yes/no, guests pay yes/no, absent members pay yes/no, extra for no-shows, lane per hour (from the cash, split or off). Fits any club.
- 🙌 **Waive fines** for trips, Christmas parties & co.
- 🏦 **Club cash** with “who owes what”, payments, expenses and CSV.
- 💸 **Calculate payout** (“Cash” tab): works out which share of the cash falls to whom – by evenings attended, by base fees or in equal parts, for a cut-off date. Plus a PDF with the table, the calculation and a declaration to sign. It **only calculates**, nothing is booked.
- 🧮 **Calculator** like in Fixkosten on the cash tab and after “Close evening” – on the cash tab the result goes straight into a payment or expense.
- 🚫 **No credit, only debts**: whoever pays more than they owe stays at 0 € – the money simply stays in the cash box.
- 🎯 **Game mode** during the evening: only players, only fines, swipe sideways = next player.
- 📊 **Statistics** (one year or all years): overview with previous-year comparison and records, kings, cash history · people with their own detail page · evening-by-evening table · fines by type and a “who got what” table. Same look as the shopping list card: pick the year from a drop-down at the top, purple tabs, bars and the cash as monthly columns.
- 📤 **Print & share**: print an evening's bill, share a real PDF (iPhone: Share → Print), QR code for phones or plain text. A short ⚖️ “no guarantee” note sits at the bottom of every PDF and printout. 📸 Member photos.
- 🏠 **About the club**: name, founding date (with a greeting on the anniversary), lane, schedule, notes. ✉️ E-mail per member and “Mail everyone”. 💡 The screen stays on during the evening.
- 📥 **Move from the “Alle Neune” app** – with all old evenings, fines and the complete cash.
- 📱 **Offline app** for the bowling alley, 🔒 **PIN lock** (unlocking also works offline), 💾 **backup**, 📜 **history**.
- 🌍 **German or English** (automatic, like Home Assistant) and 💱 **selectable currency**.

---

## 📦 Installation

1. Open **HACS**, top right **⋮ → Custom repositories**, add `https://github.com/misterm2310/kegelclub-card`, type **Integration**, **Add**.
2. Search **Kegelclub**, **Download**, then **restart Home Assistant**.
3. **Settings → Devices & services → Add integration → Kegelclub** → name of the club → Submit. 🎉
4. Dashboard → **Edit → Add card → Kegelclub**.

> 🆕 **From Home Assistant 2026.11:** you find HACS under **Settings → Marketplace**.

```yaml
type: custom:kegelclub-card
```

> 🙌 You do **not** have to add a resource by hand, the integration does that itself.

<details><summary>Without HACS (manual)</summary>

Copy the folder `custom_components/kegelclub` to `/config/custom_components/kegelclub` and restart Home Assistant. Then continue with step 3.
</details>

---

## 👆 How to use it

<details><summary>First start, bowling evening, cash – <i>expand</i></summary>

1. **First start**: the card asks how you want to start – **empty**, with **sample fines** or with the **file from “Alle Neune”**.
2. Add **members** (⚙️ → **Members & fines**, photos too) and set base fee and lane under ⚙️ → **Rules & amounts**.
3. Someone cancelled in advance? Open **“Plan the evening”** and tap them (coming → excused → no-show). **Start bowling evening** takes that over. The small button under each person switches: bowling → watching → 🚪 left early → excused → no-show. For 🚪 **left early**, set under **“Pays along”** in the bill how many nines they still paid before leaving (handy if you write everything down afterwards).
4. Tap **“Base fee collected”** once everyone has paid at the start. Forgot? After 30 minutes a hint with **“Collect now”** appears at the top.
5. **Book a fine**: tap the person first, then the fine. The red **−** at the top left takes one back, **“Custom”** = type amount and reason yourself.
6. At the end, tap the **coin** in the **bill** when someone has paid their fines.
7. **Close evening**. Whoever still owes something shows up under “Who owes what”. The lane is now booked from the cash.

Everything else is in the card under **📖 Guide** (with search).
</details>

<details><summary>🧮 Example bill – <i>expand</i></summary>

Base fee 7.50 €, gutter ball 0.10 €, “all nine” 0.10 € (all others pay). Anna, Bernd and Carla are bowling, Dieter is watching.

- Anna throws 3 gutter balls and 1 nine → Anna: 7.50 + 0.30 = **7.80 €** (she doesn't pay for her own nine)
- Bernd and Carla pay for Anna's nine → each 7.50 + 0.10 = **7.60 €**
- Dieter is watching → **7.50 €** (nines are only paid by those bowling)

</details>

<details><summary>💸 Calculate payout – <i>expand</i></summary>

For example when somebody leaves the group and you want to know which share of the cash would be theirs. **Cash** tab → **“Calculate payout”**:

1. Pick the **cut-off date** (default: today). Cash balance, open amounts and evenings count up to that day.
2. Pick the **split**: **by evenings attended** (default), **by base fees** or **in equal parts**.
3. **Tick** who gets a payout. Below you see the total and what stays in the cash.

How it is calculated:

- To split = cash balance + open amounts of the current members
- By evenings attended: share = amount to split × own evenings ÷ all attendances. Every evening counts where the person was there (bowling, watching or left early).
- By base fees: share = amount to split × own base fees ÷ base fees of all current members. Every base fee due up to the cut-off date counts, also for evenings missed if “Absent members pay the base fee” applied that evening (for watchers “Watchers pay the base fee”). Fines, the lane and evenings before joining do not count.
- In equal parts: everybody gets the same, no matter how often they were there.
- Calc. share = share – open amount. The total is exactly the cash balance, to the cent.
- Guests and former members do not count. If the cash is empty or in the red, there is nothing to split.

Example by evenings attended: there are €100 in the cash and Anna still owes €20, so €120 are to be split. Anna was there 2 times, Bernd 4 times: Anna's share is €40, minus €20 = **€20**. Bernd gets **€80**. Together exactly €100.

Example by base fees: there are €100 in the cash and nobody owes anything. The base fee is €6. Anna has been a member for 6 evenings (€36) and missed 2 of them, Bernd only for 4 evenings (€24). Anna gets €100 × 36 ÷ 60 = **€60**, Bernd **€40**.

**Evenings from “Alle Neune”:** they always carry the base fee from the import, even if you used to pay a different one. Enter it under ⚙️ → **Rules & amounts** → **Former base fee** with the amount and **valid until** (that day still counts). The field only appears if there are imported evenings. It only changes the split by base fees, not the cash, and is part of the backup. If it is missing, the card shows a hint.

**PDF to sign:** table, calculation, declaration and fields for name, date and signature are together on one sheet. With ticks there is one sheet per person, name and amount are already filled in. Without ticks they stay empty to fill in by hand. With very many members it continues on a second sheet. You change the declaration text under ⚙️ → **Rules** → **Declaration text**. It is a **sample text, not legally checked**.

The feature only calculates: it does not book any money and does not change any members.
</details>

---

## 📥 Move from “Alle Neune”

<details><summary>How your old data comes over – <i>expand</i></summary>

1. In the **“Alle Neune”** app, export the data (database file, `.db`).
2. In the card ⚙️ → **Import & backup** → choose the file.
3. First you get a **preview** (club, members, former members, guests, fines, evenings, cash balance). Nothing changes until **“Apply”**.

Taken over are members, former members, guests, fines with prices (“X (others)” becomes “all others pay”), all evenings with all fines and the **complete cash**. Old evenings do **not** count as open – they were already settled in the app. Games are not taken over.

> Kegelclub is not affiliated with the “Alle Neune” app – the import only reads its export file.
</details>

---

## 📱 Offline app

<details><summary>For the bowling alley with bad Wi-Fi – <i>expand</i></summary>

The address is in the card under ⚙️ → **Offline app** (`/kegelclub/app/`). Open it in the phone browser, sign in with your Home Assistant user, **“Add to home screen”**.
Without network everything keeps working: what you book waits in the outbox and is sent as soon as the network is back – on Android phones even in the background when the app is closed (iPhone: the next time you open it). Nothing counts twice, even if two phones book at the same time. On the go you need an **https** address (e.g. Nabu Casa).
</details>

---

## 🎛️ Card options

<details><summary>What you can set in the card's YAML – <i>expand</i></summary>

```yaml
type: custom:kegelclub-card
title: Kegelclub   # optional
buch: Ladies       # optional: which club (empty = first club), also selectable in the card editor
privat: true       # optional: show amounts only after tapping 👁️
language: en       # optional: de or en (default = like Home Assistant)
```

</details>

---

## 🤖 For automations

<details><summary>Sensors and actions – <i>expand</i></summary>

| Entity | What |
|---|---|
| `sensor.kegelclub_kegelkasse` | Cash balance (attributes: open, target, lane total, evenings) |
| `sensor.kegelclub_offen` | What is still open (attribute `personen`: who owes how much) |
| `sensor.kegelclub_letzter_abend` | Date of the last closed evening |
| `sensor.kegelclub_abende` | Number of evenings |
| `binary_sensor.kegelclub_abend_laeuft` | on while a bowling evening is running |

Actions: `kegelclub.strafe_buchen` (book fine), `kegelclub.abend_starten` (start evening), `kegelclub.abend_abschliessen` (close evening), `kegelclub.einzahlung` (payment), `kegelclub.ausgabe` (expense), `kegelclub.daten_abrufen` (returns everything as a response). With several clubs there is the `club` field.

Example: reminder if an evening is still open at midnight.

```yaml
alias: Bowling evening not closed
description: Reminds shortly after midnight if the bowling evening is still open.
triggers:
  - trigger: time
    at: "00:30:00"
conditions:
  - condition: state
    entity_id: input_boolean.schalter_wartung
    state: "off"
  - condition: state
    entity_id: binary_sensor.kegelclub_abend_laeuft
    state: "on"
actions:
  - action: notify.notify
    continue_on_error: true
    data:
      message: "🎳 The bowling evening is still open – please close it!"
```

</details>

---

## 🏠 Several clubs

<details><summary>Men's, ladies', youth club … – <i>expand</i></summary>

**Settings → Devices & services → Kegelclub → Add entry** and give it a name. Every club has its own members, fines, cash, PIN and sensors (`sensor.kegelclub_<name>_…`). In the card you choose it under “Which club?”.
</details>

**⏳ When will the next beta come?** To be honest: I build these integrations with the help of Claude (AI). How fast new betas come depends on how much Claude quota (tokens) is available. Once it is used up, I have to wait until it is refilled – no tokens, no betas. 😅 Thank you for your patience and understanding! 🙏

---

## ⚖️ Note

This overview of the bowling group comes without guarantee – the same sentence is printed at the bottom of every PDF and printout.

---

## 💙 Like the bowling club?

⭐ **Like the card? Give us a star:** on [GitHub](https://github.com/misterm2310/kegelclub-card), tap “⭐ Star” at the top right (free GitHub account needed) – that shows me how many people like the bowling club and helps others find it. The button is also under ⚙️ → Credits.

📊 **Download counter:** the “Downloads” badge at the top counts how often the ready-made ZIP file of the releases (betas and official versions together) was downloaded. Only GitHub counts this, nothing about you is sent. The same number also shows under 🙏 Credits as “📥 about N downloads (as of last release)” – it is put into the ZIP at release time, so the card never asks GitHub itself.

It is and stays **free**. If you like, you can send me a small donation via PayPal – completely voluntary: [paypal.me/MarcoStrickmann](https://paypal.me/MarcoStrickmann). The link is also under ⚙️ → Credits. The next round is on you. 🍻

[![PayPal](https://img.shields.io/badge/PayPal-Donate-0070BA?logo=paypal&logoColor=white)](https://paypal.me/MarcoStrickmann)

---

## 💡 Ideas, wishes and bugs

- **Idea or wish?** Write it in the [Discussions](https://github.com/misterm2310/kegelclub-card/discussions).
- **Something doesn't work?** Open an [Issue](https://github.com/misterm2310/kegelclub-card/issues) with your version (top right in the card). **Please don't send real club data!**

---

## 🧪 For developers

<details><summary>Tests – <i>expand</i></summary>

```bash
pip install -r requirements_test.txt
pytest
```

Plus a **UI test** in the browser (bill, all nine, waive fines, offline outbox, English, offline app): `cd tests/ui && npm install && npx playwright install chromium && node ui.test.mjs`.

</details>

License: MIT · by [Mister-M](https://github.com/misterm2310) · Icons: [Material Design Icons](https://pictogrammers.com) (Apache 2.0)
