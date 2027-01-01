<img src="docs/icon.png" width="96" align="right" alt="Icon">

# 🎳 Kegelclub für Home Assistant

🇬🇧 **English?** → [README in English](README.en.md)

**Schluss mit Zettelwirtschaft auf der Kegelbahn.** Strafen per Fingertipp, die Abrechnung rechnet sich selbst, und die Kegelkasse weiß immer, wer noch was schuldet. Im Dashboard, in der Seitenleiste und als eigene Handy-App, die auch ohne Netz geht.

Ein Klick öffnet es direkt in deinem Home Assistant: [![In HACS öffnen](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=misterm2310&repository=kegelclub-card&category=integration) [![Integration hinzufügen](https://my.home-assistant.io/badges/config_flow_start.svg)](https://my.home-assistant.io/redirect/config_flow_start/?domain=kegelclub) [![Downloads](https://img.shields.io/github/downloads/misterm2310/kegelclub-card/total?label=Downloads)](https://github.com/misterm2310/kegelclub-card/releases)

![Vorschau – Kegelclub (nur ausgedachte Namen und Zahlen)](docs/screenshot.png)

> 🔒 **Eure Daten bleiben bei euch.** Alles liegt nur in deinem Home Assistant. Keine Cloud, kein fremder Server. In diesem Repo stehen nur ausgedachte Beispieldaten.

---

## ✨ Was kann das Ding?

- 🎳 **Kegelabend**: Person antippen, Strafe antippen, fertig. Jeder Tipp = +1, mit **−** und ↩️ Rückgängig, dazu **eigene Strafen** per Hand.
- 💶 **Kassieren am Tisch**: Grundbetrag am Anfang, Strafen per Münze in der Abrechnung.
- 📅 **Abend vorplanen**: Absagen schon vorher eintragen – beim Start steht gleich richtig „abgemeldet“ oder „nicht abgemeldet“.
- ⏰ **Grundbetrag vergessen?** Nach 30 Minuten kommt ein dezenter Hinweis, wenn „Grundbetrag kassiert“ noch nicht gedrückt wurde (abschaltbar).
- 🏆 **Live-Rekorde** im laufenden Abend: „Heute: 12× Pumpe · Rekord 18“ – geknackt gibt es 🔥 (abschaltbar).
- 👥 **Fünf Zustände**: kegelt · schaut zu · gegangen (zahlt danach keine Neuner der anderen) · abgemeldet · nicht abgemeldet – dazu **Gäste** mit den gleichen Regeln (auf Wunsch ohne Grundbetrag).
- 💸 **Eigenes Sündenregister**: Name, Symbol, Betrag und **wer zahlt** – er selbst oder **alle anderen, die mitkegeln** (z. B. „Alle Neune“).
- 🧮 **Regeln als Einstellung**: Grundbetrag, Zuschauer zahlen ja/nein, Gäste zahlen ja/nein, Fehlende zahlen ja/nein, Extra bei „nicht abgemeldet“, Kegelbahn pro Stunde (aus der Kasse, aufgeteilt oder aus). Passt so für jeden Club.
- 🙌 **Strafen erlassen** für Ausflug, Weihnachtsfeier & Co.
- 🏦 **Kegelkasse** mit „Wer schuldet was“, Einzahlungen, Ausgaben und CSV.
- 💸 **Auszahlung berechnen** (Reiter „Kasse“): rechnet aus, welcher Anteil an der Kasse auf wen entfällt – nach besuchten Abenden, nach Grundbeträgen oder zu gleichen Teilen, zu einem Stichtag. Dazu eine PDF mit Tabelle, Rechenweg und Erklärung zum Unterschreiben. Es wird **nur gerechnet**, nichts gebucht.
- 🧮 **Taschenrechner** wie bei Fixkosten auf Kasse und nach „Abend abschließen“ – auf der Kasse geht das Ergebnis direkt als Einzahlung oder Ausgabe.
- 🚫 **Kein Guthaben, nur Schulden**: Wer mehr zahlt, als er schuldet, steht auf 0 € – das Geld liegt einfach in der Kasse.
- 🎯 **Spielmodus** am Kegelabend: nur wer kegelt, nur Strafen, seitlich wischen = nächster Spieler.
- 📊 **Statistik** (ein Jahr oder alle Jahre): Überblick mit Vergleich zum Vorjahr und Rekorden, Könige, Kasse-Verlauf · Personen mit eigener Detailseite · Tabelle Abend für Abend · Strafen nach Art und „Wer hat was?“-Tabelle. Im Look der Einkaufsliste: Jahr oben per Ausklappliste, lila Reiter, Balken und Kasse als Monats-Säulen.
- 📤 **Drucken & Teilen**: Abrechnung eines Abends drucken, als echte PDF teilen (iPhone: Teilen → Drucken), als QR-Code fürs Handy oder als Text. Unten auf PDF und Ausdruck steht ein kurzer ⚖️ Hinweis „ohne Gewähr“. 📸 Fotos für Mitglieder.
- 🏠 **Über den Club**: Name, Gründung (mit Glückwunsch am Jahrestag), Bahn, Termin, Notizen. ✉️ E-Mail je Mitglied und „Mail an alle“. 💡 Bildschirm bleibt beim Kegelabend an.
- 📥 **Umzug aus der App „Alle Neune“** – mit allen alten Abenden, Strafen und der kompletten Kasse.
- 📱 **Offline-App** für die Kegelbahn, 🔒 **PIN-Sperre** (entsperren klappt auch ohne Netz), 💾 **Sicherung**, 📜 **Verlauf**.
- 🌍 **Deutsch oder Englisch** (automatisch wie Home Assistant) und 💱 **Währung wählbar**.

---

## 📦 Installation

1. **HACS** öffnen, oben rechts **⋮ → Benutzerdefinierte Repositories**, `https://github.com/misterm2310/kegelclub-card` eintragen, Typ **Integration**, **Hinzufügen**.
2. Nach **Kegelclub** suchen, **Herunterladen**, danach **Home Assistant neu starten**.
3. **Einstellungen → Geräte & Dienste → Integration hinzufügen → Kegelclub** → Name des Clubs → Absenden. 🎉
4. Dashboard → **Bearbeiten → Karte hinzufügen → Kegelclub**.

> 🆕 **Ab Home Assistant 2026.11:** HACS findest du unter **Einstellungen → Marketplace**.

```yaml
type: custom:kegelclub-card
```

> 🙌 Eine Ressource musst du **nicht** von Hand eintragen, das macht die Integration selbst.

<details><summary>Ohne HACS (von Hand)</summary>

Den Ordner `custom_components/kegelclub` nach `/config/custom_components/kegelclub` kopieren und Home Assistant neu starten. Dann weiter mit Schritt 3.
</details>

---

## 👆 So wird's benutzt

<details><summary>Erster Start, Kegelabend, Kasse – <i>aufklappen</i></summary>

1. **Erster Start**: Die Karte fragt, wie ihr starten wollt – **leer**, mit **Beispiel-Strafen** oder mit der **Datei aus „Alle Neune“**.
2. **Mitglieder** anlegen (⚙️ → **Mitglieder & Strafen**, dort auch Fotos) und unter ⚙️ → **Regeln & Beträge** Grundbetrag und Kegelbahn einstellen.
3. Schon vorher abgesagt? **„Abend vorplanen“** aufklappen und die Person antippen (kommt → abgemeldet → nicht abgemeldet). **Kegelabend starten** übernimmt das. Der kleine Knopf unter jeder Person schaltet weiter: kegelt → schaut zu → 🚪 gegangen → abgemeldet → nicht abgemeldet. Bei 🚪 **gegangen** stellst du in der Abrechnung unter **„Zahlt mit“** ein, wie viele Neuner er vor dem Gehen noch mitbezahlt (praktisch, wenn ihr erst hinterher aufschreibt).
4. **„Grundbetrag kassiert“** antippen, wenn am Anfang alle bezahlt haben. Vergessen? Nach 30 Minuten kommt oben ein Hinweis mit **„Jetzt kassieren“**.
5. **Strafe buchen**: erst die Person, dann die Strafe antippen. Das rote **−** oben links nimmt eine zurück, **„Eigene“** = Betrag und Grund selbst eintippen.
6. Zum Schluss in der **Abrechnung** auf die **Münze** tippen, wenn jemand seine Strafen bezahlt hat.
7. **Abend abschließen**. Wer noch offen ist, landet unter „Wer schuldet was“. Die Kegelbahn wird jetzt aus der Kasse gebucht.

Alles Weitere steht in der Karte unter **📖 Anleitung** (mit Suche).
</details>

<details><summary>🧮 Beispiel-Rechnung – <i>aufklappen</i></summary>

Grundbetrag 7,50 €, Pumpe 0,10 €, „Alle Neune“ 0,10 € (alle anderen zahlen). Anna, Bernd und Carla kegeln, Dieter schaut zu.

- Anna wirft 3 Pumpen und 1 Neun → Anna: 7,50 + 0,30 = **7,80 €** (ihre Neun zahlt sie nicht)
- Bernd und Carla zahlen Annas Neun mit → je 7,50 + 0,10 = **7,60 €**
- Dieter schaut zu → **7,50 €** (Neuner zahlen nur Mitkegler)

</details>

<details><summary>💸 Auszahlung berechnen – <i>aufklappen</i></summary>

Zum Beispiel, wenn jemand aus der Runde aussteigt und ihr wissen wollt, wie viel von der Kasse rechnerisch auf ihn entfällt. Reiter **Kasse** → **„Auszahlung berechnen“**:

1. **Stichtag** wählen (Standard: heute). Kassenstand, offene Beträge und Abende gelten bis zu diesem Tag.
2. **Verteilung** wählen: **nach besuchten Abenden** (Standard), **nach Grundbeträgen** oder **zu gleichen Teilen**.
3. **Ankreuzen**, wer eine Auszahlung bekommt. Darunter stehen die Summe und was danach in der Kasse bleibt.

So wird gerechnet:

- Zu verteilen = Kassenstand + offene Beträge der aktuellen Mitglieder
- Nach besuchten Abenden: Anteil = zu verteilen × eigene Abende ÷ alle Anwesenheiten. Es zählt jeder Abend, an dem man da war (kegelt, schaut zu oder gegangen).
- Nach Grundbeträgen: Anteil = zu verteilen × eigene Grundbeträge ÷ Grundbeträge aller aktuellen Mitglieder. Es zählt jeder fällige Grundbetrag bis zum Stichtag, auch bei Abwesenheit, wenn an dem Abend „Fehlende Mitglieder zahlen den Grundbetrag“ galt (bei Zuschauern „Zuschauer zahlen den Grundbetrag“). Strafen, Kegelbahn und Abende vor dem Beitritt zählen nicht.
- Zu gleichen Teilen: Jeder bekommt gleich viel, egal wie oft er da war.
- Rechn. Anteil = Anteil – offener Betrag. Die Summe ist auf den Cent genau der Kassenstand.
- Gäste und Ehemalige zählen nicht mit. Ist die Kasse leer oder im Minus, gibt es nichts zu verteilen.

Beispiel nach besuchten Abenden: In der Kasse sind 100 €, Anna schuldet noch 20 €. Zu verteilen sind 120 €. Anna war 2-mal da, Bernd 4-mal: Annas Anteil ist 40 €, minus 20 € = **20 €**. Bernd bekommt **80 €**. Zusammen genau 100 €.

Beispiel nach Grundbeträgen: In der Kasse sind 100 €, niemand schuldet etwas. Der Grundbetrag ist 6 €. Anna ist seit 6 Abenden dabei (36 €) und hat 2-mal gefehlt, Bernd erst seit 4 Abenden (24 €). Anna bekommt 100 € × 36 ÷ 60 = **60 €**, Bernd **40 €**.

**Abende aus „Alle Neune“:** Dort steht immer der Grundbetrag vom Import, auch wenn ihr früher einen anderen gezahlt habt. Trag ihn unter ⚙️ → **Regeln & Beträge** → **Früherer Grundbetrag** mit Betrag und **galt bis** ein (der Tag zählt noch mit). Das Feld gibt es nur, wenn importierte Abende da sind. Es ändert nur die Verteilung nach Grundbeträgen, nicht die Kasse, und ist in der Sicherung enthalten. Fehlt der Eintrag, zeigt die Karte einen Hinweis.

**PDF mit Unterschrift:** Tabelle, Rechenweg, Erklärung und Felder für Name, Datum und Unterschrift stehen zusammen auf einem Blatt. Mit Häkchen gibt es ein Blatt pro Person, Name und Betrag sind schon eingetragen. Ohne Häkchen bleiben sie leer zum Ausfüllen von Hand. Bei sehr vielen Mitgliedern geht es auf einem zweiten Blatt weiter. Den Text der Erklärung änderst du unter ⚙️ → **Regeln** → **Text der Erklärung**. Er ist ein **Mustertext, nicht rechtlich geprüft**.

Die Funktion rechnet nur: Sie bucht kein Geld aus und ändert keine Mitglieder.
</details>

---

## 📥 Umzug aus „Alle Neune“

<details><summary>So kommen eure alten Daten rüber – <i>aufklappen</i></summary>

1. In der App **„Alle Neune“** die Daten exportieren (Datenbank-Datei, `.db`).
2. In der Karte ⚙️ → **Import & Sicherung** → Datei wählen.
3. Erst kommt eine **Vorschau** (Club, Mitglieder, Ehemalige, Gäste, Strafen, Abende, Kassenstand). Geändert wird erst nach **„Übernehmen“**.

Übernommen werden Mitglieder, Ehemalige, Gäste, Strafen mit Preisen (aus „X (Andere)“ wird „alle anderen zahlen“), alle Abende mit allen Strafen und die **komplette Kasse**. Alte Abende zählen **nicht** als offen, die waren in der App ja schon abgerechnet. Spiele werden nicht übernommen.

> Der Kegelclub ist nicht mit der App „Alle Neune“ verbunden – der Import liest nur deren Export-Datei.
</details>

---

## 📱 Offline-App

<details><summary>Für die Kegelbahn mit schlechtem WLAN – <i>aufklappen</i></summary>

Adresse steht in der Karte unter ⚙️ → **Offline-App** (`/kegelclub/app/`). Im Handy-Browser öffnen, mit dem Home-Assistant-Benutzer anmelden, **„Zum Startbildschirm hinzufügen“**.
Ohne Netz läuft alles weiter: Was du buchst, wartet im Postausgang und wird nachgeschickt, sobald das Netz wieder da ist – auf Android-Handys sogar im Hintergrund, wenn die App zu ist (iPhone: beim nächsten Öffnen). Nichts zählt doppelt, auch wenn zwei Handys gleichzeitig buchen. Für unterwegs braucht es eine **https**-Adresse (z. B. Nabu Casa).
</details>

---

## 🎛️ Karten-Optionen

<details><summary>Was du im YAML der Karte einstellen kannst – <i>aufklappen</i></summary>

```yaml
type: custom:kegelclub-card
title: Kegelclub   # optional
buch: Damenclub    # optional: welcher Club (leer = erster Club), auch im Karten-Editor wählbar
privat: true       # optional: Beträge erst nach Antippen von 👁️ zeigen
language: en       # optional: de oder en (ohne = wie Home Assistant)
```

</details>

---

## 🤖 Für Automationen

<details><summary>Sensoren und Aktionen – <i>aufklappen</i></summary>

| Entität | Was |
|---|---|
| `sensor.kegelclub_kegelkasse` | Kassenstand (Attribute: offen, Soll, Kegelbahn gesamt, Abende) |
| `sensor.kegelclub_offen` | Was noch offen ist (Attribut `personen`: wer wie viel) |
| `sensor.kegelclub_letzter_abend` | Datum des letzten abgeschlossenen Abends |
| `sensor.kegelclub_abende` | Anzahl Abende |
| `binary_sensor.kegelclub_abend_laeuft` | an, solange ein Kegelabend läuft |

Aktionen: `kegelclub.strafe_buchen`, `kegelclub.abend_starten`, `kegelclub.abend_abschliessen`, `kegelclub.einzahlung`, `kegelclub.ausgabe`, `kegelclub.daten_abrufen` (gibt alles als Antwort zurück). Bei mehreren Clubs gibt es das Feld `club`.

Beispiel: Erinnerung, wenn um Mitternacht noch ein Abend offen ist.

```yaml
alias: Kegelabend nicht abgeschlossen
description: Erinnert kurz nach Mitternacht, wenn der Kegelabend noch offen ist.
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
      message: "🎳 Der Kegelabend ist noch offen – bitte abschließen!"
```

</details>

---

## 🏠 Mehrere Clubs

<details><summary>Herren-, Damen-, Jugendclub … – <i>aufklappen</i></summary>

**Einstellungen → Geräte & Dienste → Kegelclub → Eintrag hinzufügen** und einen Namen geben. Jeder Club hat eigene Mitglieder, Strafen, Kasse, PIN und Sensoren (`sensor.kegelclub_<name>_…`). In der Karte wählst du ihn bei „Welcher Club?“.
</details>

**⏳ Wann kommt die nächste Beta?** Ehrlich gesagt: Ich baue die Integrationen mit Hilfe von Claude (KI). Wie schnell neue Betas kommen, hängt davon ab, wie viel Claude-Kontingent (Tokens) gerade frei ist. Ist es aufgebraucht, muss ich warten, bis es wieder aufgefüllt ist – keine Tokens, keine Betas. 😅 Danke für eure Geduld und euer Verständnis! 🙏

---

## ⚖️ Hinweis

Diese Übersicht der Kegelrunde ist ohne Gewähr – der gleiche Satz steht unten auf jeder PDF und jedem Ausdruck.

---

## 💙 Gefällt dir der Kegelclub?

⭐ **Gefällt dir die Karte? Gib uns einen Stern:** Auf [GitHub](https://github.com/misterm2310/kegelclub-card) oben rechts auf „⭐ Star“ tippen (kostenloses GitHub-Konto nötig) – so sehe ich, wie vielen der Kegelclub gefällt, und andere finden ihn leichter. Den Knopf gibt es auch unter ⚙️ → Credits.

📊 **Download-Zähler:** Das Schild „Downloads“ oben zählt, wie oft die fertige ZIP-Datei der Releases (Betas und offizielle Versionen zusammen) geladen wurde. Das zählt nur GitHub, von dir wird nichts übertragen. Die gleiche Zahl steht auch unter 🙏 Credits als „📥 rund N Downloads (Stand letztes Release)“ – sie wird beim Release mit in die ZIP gelegt, die Karte fragt GitHub also nie selbst.

Er ist und bleibt **kostenlos**. Wenn du magst, kannst du mir ganz freiwillig eine kleine Spende per PayPal schicken: [paypal.me/MarcoStrickmann](https://paypal.me/MarcoStrickmann). Den Link gibt es auch unter ⚙️ → Credits. Die nächste Runde geht auf dich. 🍻

[![PayPal](https://img.shields.io/badge/PayPal-Spenden-0070BA?logo=paypal&logoColor=white)](https://paypal.me/MarcoStrickmann)

---

## 💡 Ideen, Wünsche und Fehler

- **Idee oder Wunsch?** Schreib sie bei den [Diskussionen](https://github.com/misterm2310/kegelclub-card/discussions).
- **Etwas funktioniert nicht?** Mach ein [Issue](https://github.com/misterm2310/kegelclub-card/issues) auf, mit deiner Version (oben rechts in der Karte). **Bitte keine echten Clubdaten mitschicken!**

---

## 🧪 Für Entwickler

<details><summary>Tests – <i>aufklappen</i></summary>

```bash
pip install -r requirements_test.txt
pytest
```

Dazu ein **Oberflächen-Test** im Browser (Abrechnung, Alle Neune, Strafen erlassen, Offline-Postausgang, Englisch, Offline-App): `cd tests/ui && npm install && npx playwright install chromium && node ui.test.mjs`.

</details>

Lizenz: MIT · von [Mister-M](https://github.com/misterm2310) · Symbole: [Material Design Icons](https://pictogrammers.com) (Apache 2.0)
