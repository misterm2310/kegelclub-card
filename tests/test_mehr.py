"""🧪 Mehr Tests: WebSocket-Befehle, Einrichtung, mehrere Clubs, Kasse und Einstellungen.

Nur AUSGEDACHTE Namen und Zahlen!"""

from unittest.mock import patch

import pytest
from pytest_homeassistant_custom_component.common import MockConfigEntry

from homeassistant import config_entries
from homeassistant.data_entry_flow import FlowResultType
from homeassistant.exceptions import HomeAssistantError
from homeassistant.setup import async_setup_component

from custom_components.kegelclub.books import get_manager, list_books
from custom_components.kegelclub.const import DOMAIN

from .test_kegelclub import club, mgr, ok, setup  # noqa: F401  (setup ist ein Fixture)


async def _ws(hass, hass_ws_client, **msg):
    """🔌 Einen WebSocket-Befehl schicken und die Antwort holen."""
    client = await hass_ws_client(hass)
    await client.send_json({"id": 1, **msg})
    return await client.receive_json()


async def _deps_da(hass):
    """🧩 Abhängigkeiten wie im echten Home Assistant bereitstellen (die Oberfläche gibt es im Test nicht, die wird nur als „da“ markiert)."""
    assert await async_setup_component(hass, "http", {})
    hass.config.components.update({"frontend", "lovelace", "panel_custom"})


async def _second_club(hass, title="Damenclub"):
    """🏠 Einen zweiten Club anlegen (eigener Speicher)."""
    entry = MockConfigEntry(domain=DOMAIN, title=title, data={"store": f"{DOMAIN}.test2"})
    entry.add_to_hass(hass)
    with patch("custom_components.kegelclub.frontend.add_extra_js_url"):
        assert await hass.config_entries.async_setup(entry.entry_id)
        await hass.async_block_till_done()
    return entry


# ------------------------------------------------------------------ 🔌 WebSocket


async def test_ws_subscribe_schickt_alles_und_jede_aenderung(hass, setup, hass_ws_client):
    """📡 Abo: erst „ok“, dann sofort alles – und nach jeder Änderung nochmal. Die echte PIN geht nie raus."""
    m = mgr(hass)
    club(m)
    m.set_pin("1234")
    client = await hass_ws_client(hass)
    await client.send_json({"id": 1, "type": "kegelclub/subscribe"})
    res = await client.receive_json()
    assert res["success"]
    snap = (await client.receive_json())["event"]
    assert {x["name"] for x in snap["members"]} >= {"Anna", "Bernd"}
    assert snap["pin"] is True and "1234" not in str(snap) and "seen" not in snap
    assert snap["book"]["primary"] is True and snap["version"]
    ok(m, {"type": "member_save", "item": {"id": "e", "name": "Emil"}})
    await hass.async_block_till_done()
    snap2 = (await client.receive_json())["event"]
    assert any(x["name"] == "Emil" for x in snap2["members"])


async def test_ws_apply_gibt_pro_aenderung_ein_ergebnis(hass, setup, hass_ws_client):
    """✏️ apply: gute Änderung ok, kaputte Änderung mit Fehler – die gute bleibt trotzdem."""
    club(mgr(hass))
    res = await _ws(hass, hass_ws_client, type="kegelclub/apply", ops=[
        {"type": "kasse_add", "op_id": "k1", "kind": "in", "amount": "5,00", "name": "Spende"},
        {"type": "gibt_es_nicht", "op_id": "k2"},
    ])
    assert res["success"]
    r = {x["op_id"]: x for x in res["result"]["results"]}
    assert r["k1"]["ok"] and not r["k2"]["ok"] and "Unbekannte" in r["k2"]["error"]
    assert mgr(hass).summary()["kasse"] == 5.0


async def test_ws_unbekannter_club(hass, setup, hass_ws_client):
    """🏠 Club gibt es nicht → saubere Fehlermeldung statt Absturz."""
    res = await _ws(hass, hass_ws_client, type="kegelclub/apply", book="Gibtsnicht", ops=[])
    assert not res["success"] and res["error"]["code"] == "not_ready"
    res = await _ws(hass, hass_ws_client, type="kegelclub/subscribe", book="Gibtsnicht")
    assert not res["success"] and res["error"]["code"] == "not_ready"


async def test_ws_pin_setzen_und_pruefen(hass, setup, hass_ws_client):
    """🔒 PIN: zu kurz geht nicht, alte PIN muss stimmen, Prüfen sagt ja/nein."""
    client = await hass_ws_client(hass)
    await client.send_json({"id": 1, "type": "kegelclub/pin/set", "pin": "12"})
    res = await client.receive_json()
    assert not res["success"] and res["error"]["code"] == "pin"
    await client.send_json({"id": 2, "type": "kegelclub/pin/set", "pin": "2468"})
    assert (await client.receive_json())["success"]
    await client.send_json({"id": 3, "type": "kegelclub/pin/check", "pin": "2468"})
    assert (await client.receive_json())["result"] == {"ok": True}
    await client.send_json({"id": 4, "type": "kegelclub/pin/check", "pin": "0000"})
    assert (await client.receive_json())["result"] == {"ok": False}
    await client.send_json({"id": 5, "type": "kegelclub/pin/set", "pin": "1357", "old": "9999"})
    res = await client.receive_json()
    assert not res["success"] and "alte PIN" in res["error"]["message"]
    await client.send_json({"id": 6, "type": "kegelclub/pin/set", "pin": "", "old": "2468"})  # 🔓 PIN entfernen
    assert (await client.receive_json())["success"]
    assert mgr(hass).data["pin"] is None


async def test_pin_sperre_nach_fuenf_fehlversuchen(hass, setup):
    """⏳ 5× falsch → 60 Sekunden Pause, auch die richtige PIN wird dann abgewiesen."""
    m = mgr(hass)
    m.set_pin("4711")
    for _ in range(5):
        assert not m.check_pin("0000")
    with pytest.raises(HomeAssistantError, match="warten"):
        m.check_pin("4711")


async def test_ws_health_fehler_und_aufraeumen(hass, setup, hass_ws_client):
    """🩺 Fehler-Protokoll: kaputte Änderung landet drin, „errors_clear“ leert es."""
    m = mgr(hass)
    club(m)
    m.apply([{"type": "pay", "member": "a", "amount": "0"}], "Test")
    client = await hass_ws_client(hass)
    await client.send_json({"id": 1, "type": "kegelclub/health"})
    h = (await client.receive_json())["result"]
    assert h["counts"]["members"] == 5 and h["counts"]["strafen"] == 2 and h["size"] > 0
    assert h["errors"] and h["errors"][0]["type"] == "pay"
    await client.send_json({"id": 2, "type": "kegelclub/errors_clear"})
    assert (await client.receive_json())["success"]
    assert m.health()["errors"] == []


async def test_ws_werkseinstellungen_pin_bleibt(hass, setup, hass_ws_client):
    """💣 Werkseinstellungen: alles weg, nur die PIN bleibt."""
    m = mgr(hass)
    club(m)
    m.set_pin("4711")
    res = await _ws(hass, hass_ws_client, type="kegelclub/factory_reset")
    assert res["success"]
    assert m.data["members"] == [] and m.data["strafen"] == [] and m.data["pin"]


# ------------------------------------------------------------------ 🛠️ Einrichtung


async def test_config_flow_erster_club(hass):
    """🎉 Erster Club: Name „Kegelclub“ vorgeschlagen, Seitenleiste wählbar, eigener Speicher nicht nötig."""
    await _deps_da(hass)
    with patch("custom_components.kegelclub.async_setup_entry", return_value=True):
        r = await hass.config_entries.flow.async_init(DOMAIN, context={"source": config_entries.SOURCE_USER})
        assert r["type"] is FlowResultType.FORM
        r = await hass.config_entries.flow.async_configure(r["flow_id"], {"name": "  ", "sidebar": False})
    assert r["type"] is FlowResultType.CREATE_ENTRY
    assert r["title"] == "Kegelclub" and r["data"] == {} and r["options"] == {"sidebar": False}


async def test_config_flow_weiterer_club(hass):
    """🏠 Weiterer Club: Name Pflicht, doppelt geht nicht, bekommt eigenen Speicher."""
    await _deps_da(hass)
    MockConfigEntry(domain=DOMAIN, title="Kegelclub").add_to_hass(hass)
    with patch("custom_components.kegelclub.async_setup_entry", return_value=True):
        r = await hass.config_entries.flow.async_init(DOMAIN, context={"source": config_entries.SOURCE_USER})
        r = await hass.config_entries.flow.async_configure(r["flow_id"], {"name": "kegelCLUB"})
        assert r["type"] is FlowResultType.FORM and r["errors"] == {"name": "name_taken"}
        r = await hass.config_entries.flow.async_configure(r["flow_id"], {"name": "Damenclub"})
    assert r["type"] is FlowResultType.CREATE_ENTRY
    assert r["title"] == "Damenclub" and r["data"]["store"].startswith(f"{DOMAIN}.")


# ------------------------------------------------------------------ 🏠 Mehrere Clubs


async def test_mehrere_clubs_getrennt(hass, setup, hass_ws_client):
    """🏠 Zwei Clubs: eigene Daten, Finden per Name/Schreibweise, Aktionen mit „club“."""
    await _second_club(hass)
    erst, zweit = get_manager(hass), get_manager(hass, "damenclub")
    assert erst is not zweit and erst.primary and not zweit.primary
    assert get_manager(hass, "DAMENCLUB") is zweit and get_manager(hass, zweit.entry_id) is zweit
    with pytest.raises(HomeAssistantError):
        get_manager(hass, "Jugendclub")
    assert [b["title"] for b in list_books(hass)] == ["Kegelclub", "Damenclub"]  # erster Club immer oben

    ok(zweit, {"type": "member_save", "item": {"id": "x", "name": "Xenia"}})
    await hass.services.async_call(DOMAIN, "einzahlung", {"club": "Damenclub", "mitglied": "Xenia", "betrag": 12}, blocking=True)
    assert zweit.summary()["kasse"] == 12 and erst.summary()["kasse"] == 0
    assert erst.data["members"] == []

    res = await _ws(hass, hass_ws_client, type="kegelclub/books")
    assert {b["title"] for b in res["result"]["books"]} == {"Kegelclub", "Damenclub"}


# ------------------------------------------------------------------ 🏦 Kasse und Abend


async def test_kasse_bearbeiten_und_loeschen(hass, setup):
    """🏦 Buchung ändern (Name, Betrag, Datum, Person) und löschen – Fehler bei Unsinn."""
    m = mgr(hass)
    club(m)
    ok(m, {"type": "kasse_add", "id": "k1", "kind": "in", "member": "a", "amount": "10", "name": "Einzahlung"})
    ok(m, {"type": "kasse_edit", "id": "k1", "name": "Nachzahlung", "amount": "-12,50", "date": "2026-10-01", "member": "b"})
    k = next(x for x in m.data["kasse"] if x["id"] == "k1")
    assert k["name"] == "Nachzahlung" and k["amount"] == 12.5 and k["member"] == "b"
    assert m.summary()["kasse"] == 12.5
    for bad in ({"amount": "0"}, {"date": "1.10.2026"}, {"member": "zz"}):
        assert not m.apply([{"type": "kasse_edit", "id": "k1", **bad}])[0]["ok"]
    assert not m.apply([{"type": "kasse_edit", "id": "gibtsnicht", "name": "x"}])[0]["ok"]
    ok(m, {"type": "kasse_add", "id": "k2", "kind": "out", "amount": "2,50", "name": "Kreide"})
    assert m.summary()["kasse"] == 10.0
    ok(m, {"type": "kasse_delete", "id": "k2"})
    assert m.summary()["kasse"] == 12.5


async def test_abend_stunden_datum_notiz_und_handstrafe(hass, setup):
    """⏱ Stunden, 📅 Datum, 📝 Notiz und ✍️ Strafe per Hand im laufenden Abend."""
    m = mgr(hass)
    club(m)
    ok(m, {"type": "abend_start", "id": "ev1"})
    ok(m, {"type": "abend_hours", "abend": "ev1", "hours": "2,5"},
       {"type": "abend_date", "abend": "ev1", "date": "2026-11-06"},
       {"type": "abend_note", "abend": "ev1", "note": "Bahn 3"},
       {"type": "abend_extra_add", "abend": "ev1", "id": "x1", "member": "a", "amount": "1,00", "name": "Zu spät"})
    ev = m.evening("2026-11-06")
    assert ev["hours"] == 2.5 and ev["note"] == "Bahn 3" and ev["extra"][0]["amount"] == 1.0
    assert not m.apply([{"type": "abend_hours", "abend": "ev1", "hours": 30}])[0]["ok"]
    assert not m.apply([{"type": "abend_date", "abend": "ev1", "date": "06.11."}])[0]["ok"]
    assert not m.apply([{"type": "abend_extra_add", "abend": "ev1", "member": "g", "amount": 1}])[0]["ok"]  # Gast nicht dabei
    assert not m.apply([{"type": "abend_extra_add", "abend": "ev1", "member": "a", "amount": 0}])[0]["ok"]
    ok(m, {"type": "abend_extra_delete", "abend": "ev1", "id": "x1"})
    assert m.evening("ev1")["extra"] == []
    with pytest.raises(HomeAssistantError):
        m.evening("1999-01-01")


async def test_abend_wieder_oeffnen_nur_wenn_kein_anderer_laeuft(hass, setup):
    """🔓 Abgeschlossenen Abend wieder öffnen – aber nicht, wenn schon ein anderer läuft."""
    m = mgr(hass)
    club(m)
    ok(m, {"type": "abend_start", "id": "ev1"}, {"type": "abend_close", "abend": "ev1", "book": True})
    ok(m, {"type": "abend_start", "id": "ev2"})
    assert not m.apply([{"type": "abend_close", "abend": "ev1", "value": False}])[0]["ok"]
    assert not m.apply([{"type": "abend_book", "abend": "ev2"}])[0]["ok"]  # läuft noch
    ok(m, {"type": "abend_delete", "id": "ev2"}, {"type": "abend_close", "abend": "ev1", "value": False})
    assert m.open_evening()["id"] == "ev1" and "booked" not in m.evening("ev1")


# ------------------------------------------------------------------ ⚙️ Einstellungen


async def test_einstellungen_pruefen(hass, setup):
    """⚙️ Einstellungen: Unsinn wird abgelehnt, Regeln gelten sofort auch für den laufenden Abend."""
    m = mgr(hass)
    club(m)
    ok(m, {"type": "abend_start", "id": "ev1"})
    ok(m, {"type": "settings", "settings": {"base_fee": "8,00", "currency": "CHF", "club_info": {"name": "Gut Holz", "founded": "1987"},
                                             "unbekannt": 1}})
    st = m.data["settings"]
    assert st["base_fee"] == 8.0 and st["currency"] == "CHF" and st["club_info"]["founded"] == "1987" and "unbekannt" not in st
    assert m.evening("ev1")["rules"]["base_fee"] == 8.0
    ok(m, {"type": "settings", "settings": {"guest_pays": False}})  # 👤 gilt sofort auch für den laufenden Abend
    assert m.evening("ev1")["rules"]["guest_pays"] is False
    for bad in ({"base_fee": "-1"}, {"currency": "XYZ"}, {"lane_mode": "gratis"}, {"club_info": {"founded": "letztes Jahr"}}):
        assert not m.apply([{"type": "settings", "settings": bad}])[0]["ok"]
    ok(m, {"type": "settings", "settings": {"club_info": {"name": ""}}})  # leer = Feld weg
    assert "name" not in m.data["settings"]["club_info"]


async def test_auszahlung_text(hass, setup):
    """💸 Text der Erklärung: wird gemerkt (höchstens 2000 Zeichen), leer = wieder der Mustertext."""
    m = mgr(hass)
    assert m.data["settings"]["payout_text"] == ""
    ok(m, {"type": "settings", "settings": {"payout_text": "  Ich bekomme [Betrag].\r\nDanke!  "}})
    assert m.snapshot()["settings"]["payout_text"] == "Ich bekomme [Betrag].\nDanke!"
    ok(m, {"type": "settings", "settings": {"payout_text": "x" * 5000}})
    assert len(m.data["settings"]["payout_text"]) == 2000
    ok(m, {"type": "settings", "settings": {"payout_text": None}})
    assert m.data["settings"]["payout_text"] == ""


async def test_frueherer_grundbetrag(hass, setup):
    """📥 Früherer Grundbetrag: wird geprüft, gemerkt und steckt in der Sicherung. Abende und Kasse ändern sich nicht."""
    import base64
    import json
    m = mgr(hass)
    club(m)
    ok(m, {"type": "abend_start", "id": "ev1"})
    before = m.summary()
    assert m.data["settings"]["old_fee"] is None and m.data["settings"]["old_fee_until"] == ""
    ok(m, {"type": "settings", "settings": {"old_fee": "4,50 €", "old_fee_until": "2023-12-08"}})
    assert m.data["settings"]["old_fee"] == 4.5 and m.snapshot()["settings"]["old_fee_until"] == "2023-12-08"
    assert m.summary() == before and "old_fee" not in m.evening("ev1")["rules"]
    for bad in ({"old_fee": "-1"}, {"old_fee": "viel"}, {"old_fee_until": "08.12.2023"}, {"old_fee_until": "2023-02-31"}):
        assert not m.apply([{"type": "settings", "settings": bad}])[0]["ok"]
    backup = base64.b64encode(json.dumps(m.export_json()).encode()).decode()
    ok(m, {"type": "settings", "settings": {"old_fee": None, "old_fee_until": ""}})
    assert m.data["settings"]["old_fee"] is None and m.data["settings"]["old_fee_until"] == ""
    ok(m, {"type": "settings", "settings": {"old_fee": 0}})  # 0 € ist ein echter Betrag, leer nicht
    assert m.data["settings"]["old_fee"] == 0
    await hass.async_add_executor_job(m.import_file, "x.json", backup, True, True)
    await hass.async_block_till_done()
    assert m.data["settings"]["old_fee"] == 4.5 and m.data["settings"]["old_fee_until"] == "2023-12-08"


async def test_einzahlung_mit_datum(hass, setup):
    """📅 Einzahlung mit Person: das gewählte Datum zählt, ohne Datum der Zeitpunkt der Buchung."""
    m = mgr(hass)
    club(m)
    m.apply([{"type": "pay", "member": "a", "amount": 5, "id": "p1", "ts": 2000, "when": 1000},
             {"type": "pay", "member": "a", "amount": 5, "id": "p2", "ts": 2000}], "Test")
    assert {k["id"]: k["ts"] for k in m.data["kasse"] if k["id"] in ("p1", "p2")} == {"p1": 1000, "p2": 2000}
