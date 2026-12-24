#!/usr/bin/env python3
"""Prüft Pflichtangaben, Widersprüche, Datenschutz und Barrierefreiheit von plottelier.de.

  python3 tools/pruefe-seite.py                     nur Dateien (ohne Installation)
  python3 tools/pruefe-seite.py --browser           zusätzlich im Browser (braucht playwright, AXE_JS=Pfad zu axe.min.js)
  python3 tools/pruefe-seite.py --browser --url https://plottelier.de    die Live-Seite im Browser

FEHLER = Ende mit Code 1. HINWEIS = bitte ansehen, bricht nicht ab.
Das Skript findet technische Lücken. Ob ein Rechtstext wirksam ist, kann es nicht beurteilen.
"""
import argparse
import datetime
import functools
import http.server
import os
import re
import subprocess
import sys
import threading
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parent.parent
PFLICHTLINKS = {
    "impressum.html": "Impressum",
    "datenschutz.html": "Datenschutz",
    "agb.html": "AGB",
    "widerruf.html": "Widerrufsrecht",
    "barrierefreiheit.html": "Barrierefreiheit",
    "vertrag-widerrufen.html": "Vertrag widerrufen",
}
ANSCHRIFT = ("Fatih Arslan", "Flensburger Straße 6", "33605 Bielefeld")
MAIL = "info@plottelier.de"
fehler, hinweise = [], []


def fehlt(wo, was):
    fehler.append(f"{wo}: {was}")


def hinweis(wo, was):
    hinweise.append(f"{wo}: {was}")


class Seite(HTMLParser):
    """Sammelt sichtbaren Text, Tags und Fußzeilen-Links."""

    def __init__(self, quelle):
        super().__init__()
        self.tags, self.texte, self.fuss, self._stumm, self._fuss, self._link = [], [], {}, 0, 0, None
        self.feed(quelle)
        self.text = re.sub(r"\s+", " ", " ".join(self.texte))

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        self.tags.append((tag, a))
        if tag in ("script", "style"):
            self._stumm += 1
        if tag == "footer":
            self._fuss += 1
        if tag == "a" and self._fuss:
            self._link = (a.get("href") or "").lstrip("/")
            self.fuss.setdefault(self._link, "")
        if tag == "img" and a.get("alt"):
            self.texte.append(a["alt"])

    def handle_endtag(self, tag):
        if tag in ("script", "style"):
            self._stumm -= 1
        if tag == "footer":
            self._fuss -= 1
        if tag == "a":
            self._link = None

    def handle_data(self, daten):
        if self._stumm:
            return
        self.texte.append(daten)
        if self._link is not None:
            self.fuss[self._link] += daten.strip()


def alle_seiten():
    seiten = {}
    for pfad in sorted([*ROOT.glob("*.html"), *ROOT.glob("*/index.html")]):
        quelle = pfad.read_text(encoding="utf-8")
        if 'http-equiv="refresh"' not in quelle:
            seiten[pfad.relative_to(ROOT).as_posix()] = (quelle, Seite(quelle))
    return seiten


def pruefe_grundlagen(seiten):
    for name in PFLICHTLINKS:
        if name not in seiten:
            fehlt(name, "Pflichtseite fehlt")
    for name, (quelle, s) in seiten.items():
        for ziel, titel in PFLICHTLINKS.items():
            if s.fuss.get(ziel) != titel:
                fehlt(name, f"Fußzeile ohne Link „{titel}“")
        if '<html lang="de"' not in quelle:
            fehlt(name, 'lang="de" fehlt')
        if not re.search(r"keine USt\. gem\. § 19 UStG", s.text):
            fehlt(name, "Hinweis auf § 19 UStG fehlt")
        if "zzgl. Versand" not in s.text:
            fehlt(name, "Hinweis „zzgl. Versand“ fehlt")
        if "ec.europa.eu/consumers/odr" in quelle:
            fehlt(name, "veralteter Link zur OS-Plattform")
        for fund in set(re.findall(r"\[[^\[\]\n]{3,60}\]", s.text)):
            fehlt(name, f"offener Platzhalter {fund}")
        if re.search(r"\bDE\d{2}(?: ?\d{4}){4} ?\d{2}\b", s.text):
            fehlt(name, "IBAN im sichtbaren Text")
        basis = any(t == "base" and a.get("href") == "/" for t, a in s.tags)
        for tag, a in s.tags:
            if tag == "img" and "alt" not in a:
                fehlt(name, f"Bild ohne alt-Text: {a.get('src')}")
            quelle_attr = a.get("src") or (a.get("href") if tag == "link" and "stylesheet" in (a.get("rel") or "") else None)
            if tag in ("script", "link", "img", "iframe", "source", "video", "audio") and quelle_attr and re.match(r"(https?:)?//", quelle_attr):
                fehlt(name, f"lädt fremden Dienst: {quelle_attr} (Datenschutz und Einwilligung prüfen)")
            ziel = a.get("href") if tag in ("a", "link") else a.get("src")
            if ziel and not re.match(r"(?:[a-z]+:|//|#)", ziel):
                pfad = unquote(urlsplit(ziel).path)
                if not pfad:
                    continue
                ort = ROOT / pfad.lstrip("/") if pfad.startswith("/") or basis else (ROOT / name).parent / pfad
                if not (ort.is_file() or (ort / "index.html").is_file()):
                    fehlt(name, f"toter Link: {ziel}")


def pruefe_angaben(seiten):
    for name in ("impressum.html", "agb.html", "widerruf.html", "datenschutz.html", "vertrag-widerrufen.html", "barrierefreiheit.html"):
        if name not in seiten:
            continue
        text = seiten[name][1].text
        for teil in (*ANSCHRIFT, MAIL):
            if teil not in text:
                fehlt(name, f"Anbieterangabe „{teil}“ fehlt")
    if "impressum.html" in seiten and not re.search(r"\+49 ?\d", seiten["impressum.html"][1].text):
        fehlt("impressum.html", "Telefonnummer fehlt")

    skript = (ROOT / "script.js").read_text(encoding="utf-8")
    generator = (ROOT / "tools/erzeuge-seiten.py").read_text(encoding="utf-8")
    grenze = re.search(r"FREE_SHIPPING_FROM = (\d+)", skript)
    grenze2 = re.search(r"FREE_SHIPPING_FROM = (\d+)", generator)
    if not grenze or not grenze2:
        fehlt("script.js / Generator", "Versandgrenze nicht gefunden")
    else:
        soll = grenze.group(1)
        if grenze2.group(1) != soll:
            fehlt("Generator", f"Versandgrenze {grenze2.group(1)} €, script.js sagt {soll} €")
        texte = {n: s.text for n, (_, s) in seiten.items()}
        texte["llms.txt"] = (ROOT / "llms.txt").read_text(encoding="utf-8")
        muster = r"ab (\d+) € versandkostenfrei|ab (\d+) € Warenwert|Warenwert von (\d+) €"
        for name, text in texte.items():
            for treffer in re.finditer(muster, text, re.I):
                wert = next(g for g in treffer.groups() if g)
                if wert != soll:
                    fehlt(name, f"Versandgrenze {wert} € statt {soll} €")

    for name, (_, s) in seiten.items():
        fuss = re.search(r"Zahlungsarten:(.{0,60})", s.text)
        if not fuss or "PayPal" not in fuss.group(1) or "Überweisung" not in fuss.group(1):
            fehlt(name, "Zahlungsarten in der Fußzeile weichen von den AGB ab (PayPal, Überweisung)")
    if "agb.html" in seiten and not re.search(r"PayPal oder Überweisung", seiten["agb.html"][1].text):
        fehlt("agb.html", "Zahlungsarten „PayPal oder Überweisung“ nicht gefunden")

    zeiten = {}
    for name in ("index.html", "agb.html"):
        for z in re.findall(r"(\d+[–-]\d+) Werktag", seiten[name][1].text):
            zeiten.setdefault(z.replace("-", "–"), set()).add(name)
    if len(zeiten) > 1:
        hinweis("Lieferzeit", "unterschiedliche Angaben: " + ", ".join(f"{z} ({', '.join(sorted(n))})" for z, n in zeiten.items()))


def pruefe_widerruf(seiten):
    if "vertrag-widerrufen.html" not in seiten:
        return
    quelle, s = seiten["vertrag-widerrufen.html"]
    felder = {a.get("name") for t, a in s.tags if t in ("input", "textarea")}
    for feld in ("name", "email", "vertrag"):
        if feld not in felder:
            fehlt("vertrag-widerrufen.html", f"Formularfeld „{feld}“ fehlt")
    if 'data-netlify="true"' not in quelle:
        fehlt("vertrag-widerrufen.html", "Formular wird nicht mehr an Netlify geschickt")
    if "Widerruf bestätigen" not in s.text:
        fehlt("vertrag-widerrufen.html", "Knopf „Widerruf bestätigen“ fehlt")
    if not (ROOT / "netlify/functions/widerruf-bestaetigung.mjs").exists():
        hinweis("Widerruf", "Eingangsbestätigung geht noch nicht automatisch raus, bitte von Hand schicken (PR #62)")


def pruefe_datenschutz(seiten):
    text = seiten["datenschutz.html"][1].text if "datenschutz.html" in seiten else ""
    for dienst in ("Netlify", "WhatsApp", "Instagram", "PayPal"):
        if dienst not in text:
            fehlt("datenschutz.html", f"Abschnitt zu {dienst} fehlt")
    for datei in sorted(ROOT.glob("*.js")):
        code = datei.read_text(encoding="utf-8")
        if "document.cookie" in code:
            fehlt(datei.name, "setzt Cookies, die Datenschutzerklärung sagt „keine Cookies“")
        for fund in set(re.findall(r"(?:fetch|sendBeacon|importScripts|import)\(\s*[\"'](https?://[^\"']+)", code)):
            fehlt(datei.name, f"verbindet sich mit {fund}")
        if re.search(r"sk_live_|AIza[0-9A-Za-z_-]{30}|-----BEGIN [A-Z ]*PRIVATE KEY", code):
            fehlt(datei.name, "möglicher geheimer Schlüssel im Code")
    for datei in sorted([*ROOT.glob("*.css"), *ROOT.glob("fonts/**/*.css")]):
        for fund in set(re.findall(r"(?:url\(|@import)\s*[\"']?((?:https?:)?//[^\"')\s]+)", datei.read_text(encoding="utf-8"))):
            fehlt(datei.name, f"lädt fremden Dienst: {fund}")


def pruefe_fristen(seiten, heute):
    """Meldet Angaben wie „bis 31.12.2026“, sobald sie ablaufen."""
    gemeldet = set()
    for name, (_, s) in seiten.items():
        for tag, monat, jahr in re.findall(r"\bbis (?:zum )?(\d{1,2})\.(\d{1,2})\.(20\d\d)", s.text):
            frist = datetime.date(int(jahr), int(monat), int(tag))
            if (name, frist) in gemeldet:
                continue
            gemeldet.add((name, frist))
            if frist < heute:
                hinweis(name, f"Angabe „bis {frist:%d.%m.%Y}“ ist abgelaufen und kann raus")
            elif (frist - heute).days <= 14:
                hinweis(name, f"Angabe „bis {frist:%d.%m.%Y}“ läuft bald ab")


def pruefe_generator():
    """Bereichsseiten müssen dem Stand von index.html und products-data.js entsprechen."""
    vorher = {p: p.read_bytes() for p in ROOT.glob("*/index.html")}
    lauf = subprocess.run([sys.executable, str(ROOT / "tools/erzeuge-seiten.py")], capture_output=True, text=True)
    if lauf.returncode:
        fehlt("Generator", "erzeuge-seiten.py bricht ab: " + lauf.stderr.strip()[-200:])
    for pfad, inhalt in vorher.items():
        if pfad.read_bytes() != inhalt:
            fehlt(pfad.relative_to(ROOT).as_posix(), "veraltet, bitte tools/erzeuge-seiten.py ausführen und einchecken")
            pfad.write_bytes(inhalt)


class Still(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def pruefe_browser(seiten, url):
    from playwright.sync_api import sync_playwright

    axe = Path(os.environ["AXE_JS"]).read_text(encoding="utf-8")
    server = None
    if not url:
        server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Still, directory=str(ROOT)))
        threading.Thread(target=server.serve_forever, daemon=True).start()
        url = f"http://127.0.0.1:{server.server_port}"
    url = url.rstrip("/")
    eigener = urlsplit(url).netloc
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.environ.get("CHROME") or None)
        for breite in (1280, 375):
            for name in seiten:
                ort = f"{name} ({breite}px)"
                kontext = browser.new_context(viewport={"width": breite, "height": 850}, bypass_csp=True, reduced_motion="reduce")
                seite = kontext.new_page()
                fremd = set()
                seite.on("request", lambda r: fremd.add(urlsplit(r.url).netloc) if r.url.startswith("http") and urlsplit(r.url).netloc != eigener else None)
                seite.on("pageerror", lambda e: fehlt(ort, f"Skriptfehler: {e}"))
                antwort = seite.goto(f"{url}/{name.removesuffix('index.html')}", wait_until="load", timeout=45000)
                if not antwort or not antwort.ok:
                    fehlt(ort, f"nicht erreichbar ({antwort.status if antwort else 'keine Antwort'})")
                    kontext.close()
                    continue
                seite.wait_for_timeout(500)
                for host in sorted(fremd):
                    fehlt(ort, f"Verbindung zu fremdem Server {host}")
                for keks in kontext.cookies():
                    fehlt(ort, f"Cookie „{keks['name']}“ gesetzt")
                if seite.evaluate("document.documentElement.scrollWidth - innerWidth") > 1:
                    fehlt(ort, "Seite ist breiter als der Bildschirm")
                seite.evaluate(axe)
                ergebnis = seite.evaluate("axe.run(document, {runOnly: ['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']})")
                for v in ergebnis["violations"]:
                    fehlt(ort, f"Barriere {v['id']} ({len(v['nodes'])}×): {v['nodes'][0]['html'][:110]}")
                kontext.close()
        browser.close()
    if server:
        server.shutdown()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--browser", action="store_true")
    parser.add_argument("--url")
    args = parser.parse_args()
    seiten = alle_seiten()
    pruefe_grundlagen(seiten)
    pruefe_angaben(seiten)
    pruefe_widerruf(seiten)
    pruefe_datenschutz(seiten)
    pruefe_fristen(seiten, datetime.date.today())
    pruefe_generator()
    if args.browser:
        pruefe_browser(seiten, args.url)

    zeilen = [f"FEHLER   {f}" for f in fehler] + [f"HINWEIS  {h}" for h in hinweise]
    zeilen.append(f"{len(seiten)} Seiten geprüft: {len(fehler)} Fehler, {len(hinweise)} Hinweise")
    print("\n".join(zeilen))
    if os.environ.get("GITHUB_STEP_SUMMARY"):
        with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as f:
            f.write("```\n" + "\n".join(zeilen) + "\n```\n")
    return 1 if fehler else 0


if __name__ == "__main__":
    sys.exit(main())
