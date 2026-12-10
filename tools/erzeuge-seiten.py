#!/usr/bin/env python3
"""Erzeugt aus index.html je eine eigene Seite pro Bereich (taschen/, kleidung-gestalten/ usw.).

Aufruf im Projektordner:  python3 tools/erzeuge-seiten.py
Nach Änderungen an index.html oder den Bereichstexten einmal ausführen und die Ergebnisse mit einchecken.
"""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = "https://plottelier.de"

AREAS = {
    "taschen": ("Jutetaschen mit Namen und Motiv", "Jutetaschen und Beutel mit Namen, Initiale oder Motiv – als Geschenk, für die Kita oder für dich. Selbst gestalten, Entwurf vorab, Versand deutschlandweit."),
    "kleidung-gestalten": ("Kleidung selbst gestalten: Shirts, Hoodies, Jacken, Kappen", "T-Shirt, Langarm, Polo, Hoodie, Softshell, Fleece und Kappen mit deinem Text. Vorschau in vielen Farben, Entwurf vorab."),
    "baby-kind": ("Baby & Kind: Bodys, Shirts und Lätzchen mit Namen", "Babybody, Baby-Shirts, Lätzchen, Anglerhut, Kinderkappe, Kinder-Shirts und Kinder-Polo mit Namen selbst gestalten. Vorschau in vielen Farben, Entwurf vorab."),
    "textilien": ("Vorlagen von Kunden: Bodys, Caps, Schürzen", "Echte Kundenaufträge als Vorlage: Bodys, Babyshirts, Caps, Schürzen und Hüte mit Namen oder Motiv, von Hand geplottet in Bielefeld."),
    "geschenke": ("Personalisierte Geschenke: Tassen, Flaschen und mehr", "Tassen, Flaschen, Küchenschürzen und Kästchen, persönlich beschriftet für Geburt, Geburtstag, Lehrer oder einfach so."),
    "events": ("Hochzeit und Verlobung: Spiegel, Tablett, Tassen", "Für Verlobung, Hochzeit und Feier: Spiegel-Beschriftung, Tablett, Band und Verlobungstasse mit euren Namen und eurem Datum."),
    "aufkleber": ("Aufkleber nach Maß für Auto und Wand", "Aufkleber zum Selbstanbringen, nach Maß für Auto und Wand, dazu Motive für Waschmaschine und Trockner. Entwurf vorab."),
}

CATEGORY_SECTION = """      <section id="kategorie" class="category-view" hidden>
        <a class="back-link" id="backToOverview" href="/">Alle Bereiche</a>
        <h1 id="categoryTitle"></h1>
        <p class="lede" id="categoryLead"></p>
        <div class="category-offer" id="categoryOffer" hidden></div>
        <p class="grid-tax-note">Alle Preise sind Endpreise, keine USt. gem. § 19 UStG, <a href="/#versand">zzgl. Versand</a>.</p>
        <div class="products-grid" id="productsGrid"></div>
      </section>

"""


def section(html, section_id):
    start = html.index('      <section id="%s"' % section_id)
    end = html.index("      </section>", start) + len("      </section>\n")
    return html[start:end]


def main():
    home = (ROOT / "index.html").read_text(encoding="utf-8")
    head_end = home.index("<main")
    head = home[:head_end]
    tail = home[home.index("    </main>"):]
    steps = section(home, "bestellung")
    contact = section(home, "anfrage")

    for slug, (title, description) in AREAS.items():
        page_title = title + " | Plottelier"
        url = "%s/%s/" % (SITE, slug)
        page_head = head
        page_head = re.sub(r"<title>.*?</title>", "<title>%s</title>" % page_title, page_head, flags=re.S)
        page_head = re.sub(r'(<meta name="description" content=")[^"]*', r"\g<1>" + description, page_head)
        page_head = re.sub(r'(<meta property="og:title" content=")[^"]*', r"\g<1>" + page_title, page_head)
        page_head = re.sub(r'(<meta property="og:description" content=")[^"]*', r"\g<1>" + description, page_head)
        page_head = re.sub(r'(<meta name="twitter:title" content=")[^"]*', r"\g<1>" + page_title, page_head)
        page_head = re.sub(r'(<meta name="twitter:description" content=")[^"]*', r"\g<1>" + description, page_head)
        page_head = page_head.replace('<link rel="canonical" href="https://plottelier.de/" />', '<link rel="canonical" href="%s" />' % url)
        page_head = page_head.replace('<meta property="og:url" content="https://plottelier.de/" />', '<meta property="og:url" content="%s" />' % url)
        page_head = page_head.replace('<meta charset="UTF-8" />', '<meta charset="UTF-8" />\n    <base href="/" />', 1)
        # Die FAQ-Daten gehören nur auf die Startseite.
        page_head = re.sub(r',\s*\{\s*"@type": "FAQPage".*?\]\s*\}\s*(?=\]\s*\})', "", page_head, flags=re.S)
        page_head = page_head.replace('<body class="shop-home">', '<body class="shop-home" data-category="%s">' % slug)
        # Verweise auf Bereiche der Startseite zeigen auf die Startseite.
        local = {"inhalt", "anfrage", "bestellung", "kategorie"}
        page_head = re.sub(r'href="#([a-z-]+)"', lambda m: m.group(0) if m.group(1) in local else 'href="/#%s"' % m.group(1), page_head)
        body = '    <main id="inhalt">\n' + CATEGORY_SECTION + steps + "\n" + contact + "    </main>" + tail[len("    </main>"):]
        body = re.sub(r'href="#([a-z-]+)"', lambda m: m.group(0) if m.group(1) in local else 'href="/#%s"' % m.group(1), body)
        out = ROOT / slug
        out.mkdir(exist_ok=True)
        (out / "index.html").write_text(page_head + body, encoding="utf-8")
        print("geschrieben:", slug + "/index.html")


LEGACY = {"shirts-gestalten": "kleidung-gestalten"}


def legacy_pages():
    for old, new in LEGACY.items():
        out = ROOT / old
        out.mkdir(exist_ok=True)
        (out / "index.html").write_text(
            '<!DOCTYPE html><html lang="de"><head><meta charset="UTF-8" />'
            '<title>Weiterleitung | Plottelier</title>'
            '<meta name="robots" content="noindex" />'
            '<link rel="canonical" href="%s/%s/" />'
            '<meta http-equiv="refresh" content="0; url=/%s/" /></head>'
            '<body><p><a href="/%s/">Weiter zur neuen Seite</a></p></body></html>' % (SITE, new, new, new),
            encoding="utf-8")
        print("Weiterleitung:", old)


if __name__ == "__main__":
    main()
    legacy_pages()
