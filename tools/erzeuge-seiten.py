#!/usr/bin/env python3
"""Erzeugt aus index.html je eine eigene Seite pro Bereich (taschen/, kleidung-gestalten/ usw.).

Aufruf im Projektordner:  python3 tools/erzeuge-seiten.py
Nach Änderungen an index.html oder den Bereichstexten einmal ausführen und die Ergebnisse mit einchecken.
"""
import html
import json
import re
import struct
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = "https://plottelier.de"

# Bereich-ID (wie in script.js) -> (Seitentitel, Meta-Beschreibung)
AREAS = {
    "taschen": ("Jutetaschen mit Namen aus Bielefeld", "Jutetaschen und Beutel mit Namen, Initiale oder Motiv – als Geschenk, für die Kita oder für dich. Selbst gestalten, Entwurf vorab, Versand deutschlandweit."),
    "kleidung-gestalten": ("Kleidung selbst gestalten in Bielefeld", "T-Shirt, Langarm, Polo, Hoodie, Softshell, Fleece und Kappen mit deinem Text. Vorschau in vielen Farben, Entwurf vorab, von Hand geplottet in Bielefeld."),
    "baby-kind": ("Babybody und Kindershirt mit Namen aus Bielefeld", "Babybody, Baby-Shirts, Lätzchen, Anglerhut, Kinderkappe, Kinder-Shirts und Kinder-Polo mit Namen selbst gestalten. Vorschau in vielen Farben, Entwurf vorab."),
    "textilien": ("Vorlagen von Kunden aus Bielefeld", "Echte Kundenaufträge als Vorlage: Bodys, Babyshirts, Caps, Schürzen und Hüte mit Namen oder Motiv, von Hand geplottet in Bielefeld."),
    "geschenke": ("Personalisierte Geschenke aus Bielefeld", "Küchenschürzen und Reiseorganizer mit Namen oder Spruch, für Geburtstag, als Dankeschön oder einfach so. Von Hand geplottet in Bielefeld, Entwurf vorab."),
    "events": ("Spiegel-Beschriftung für Hochzeit und Feier", "Spiegel-Beschriftung als Aufkleber für Verlobung, Hochzeit und Feier, mit euren Namen und eurem Datum. Von Hand geplottet in Bielefeld, Entwurf vorab."),
    "aufkleber": ("Aufkleber nach Maß für Auto und Wand aus Bielefeld", "Aufkleber zum Selbstanbringen, nach Maß für Auto und Wand, dazu Motive für Waschmaschine und Trockner. Entwurf vorab, von Hand geplottet in Bielefeld."),
}

# Bereich-ID -> Adresse der Seite (nur wo sie von der ID abweicht)
PATHS = {"textilien": "vorlagen"}

# Überschrift und Einleitung wie in script.js (CATEGORIES: heading oder label, blurb), damit die Seite auch ohne JavaScript vollständig ist.
LABELS = {
    "taschen": ("Jutetaschen mit Namen", "Jutetaschen und Beutel mit Namen, Initiale oder Motiv – als Geschenk, für die Kita oder für dich. Maße findest du in der Größenübersicht."),
    "kleidung-gestalten": ("Kleidung selbst gestalten", "Shirts, Polos, Hoodies, Jacken und Kappen: Du wählst Text, Schrift und Folienfarbe, vorne und hinten. Ein Logo entwerfen wir dir auf Wunsch, oder du schickst uns deins."),
    "baby-kind": ("Baby & Kind", "Bodys, Babyshirts, Lätzchen, Hüte und Kindershirts mit Namen: Du wählst Text, Schrift und Farbe und siehst sofort die Vorschau."),
    "textilien": ("Vorlagen von Kunden", "Echte Aufträge unserer Kundinnen und Kunden zum Nachmachen. Such dir eine Vorlage aus, wir passen Namen, Farben und Motiv für dich an. Der Preis richtet sich nach dem Artikel, den du dafür wählst."),
    "geschenke": ("Geschenke mit Namen", "Küchenschürzen und Reiseorganizer mit Namen oder Spruch, für Geburtstag, als Dankeschön oder einfach so. Dazu Beispiele aus früheren Arbeiten."),
    "events": ("Spiegel-Beschriftung für Hochzeit & Verlobung", "Spiegel-Beschriftung als Aufkleber für Verlobung, Hochzeit und Feier, mit euren Namen und eurem Datum. Dazu Beispiele aus früheren Arbeiten."),
    "aufkleber": ("Aufkleber nach Maß", "Aufkleber zum Selbstanbringen. Nach Maß für Auto und Wand, ein einfacher Schriftzug samt Entwurf ist inklusive. Dazu Motive für Waschmaschine und Trockner."),
}

# Eigene Preisangabe für die Einleitung, wo der Kleinstpreis allein irreführend wäre
# (9,90 € gilt nur für den Beutel). Gleich wie priceText in script.js.
PRICE_TEXTS = {"taschen": "Beutel ab 9,90 €, Jutetaschen ab 14,90 €"}

# Eigener Text je Bereich (unter den Produkten): (Überschrift, Absätze)
INTROS = {
    "taschen": ("Jutetaschen mit Namen – von Hand geplottet in Bielefeld", [
        "Eine Jutetasche mit Namen ist ein Geschenk, das jeden Tag benutzt wird: als Kita-Beutel, Einkaufstasche oder Mitbringsel zur Geburt. Bei Plottelier bekommt jede Tasche deinen Namen, eine Initiale, einen Spruch oder ein Motiv – geplottet von Hand in unserer kleinen Werkstatt in Bielefeld.",
        "Die Taschen gibt es in drei Größen: Klein (26 × 22 × 14 cm), Mittel (30 × 30 × 19 cm) und Groß (42 × 33 × 19 cm). Du kannst sie direkt hier selbst gestalten oder uns deine Idee per WhatsApp schicken. Vor der Fertigung siehst du immer einen Entwurf. Wir versenden deutschlandweit mit DHL.",
    ]),
    "kleidung-gestalten": ("Shirts, Hoodies und Jacken bedrucken lassen in Bielefeld", [
        "Ob Name auf dem Rücken, Spruch auf der Brust oder das Logo für Firma und Verein: Hier gestaltest du T-Shirt, Langarmshirt, Polo, Hoodie, Softshelljacke, Fleecejacke oder Kappe selbst – vorne und hinten, in vielen Farben.",
        "Jedes Teil wird in Bielefeld von Hand mit Flexfolie beplottet. Du siehst vorab einen Entwurf und gibst ihn frei, erst dann wird gefertigt. Ein Logo entwerfen wir dir auf Wunsch, oder du schickst uns deins. Versand deutschlandweit mit DHL.",
    ]),
    "baby-kind": ("Babykleidung und Kindershirts mit Namen", [
        "Ein Babybody mit Namen zur Geburt, ein Lätzchen für die Taufe oder ein Shirt mit Namen für den ersten Kita-Tag: Hier gestaltest du Bodys, Babyshirts, Lätzchen, Hüte, Kinderkappen und Kindershirts selbst und siehst sofort die Vorschau.",
        "Plottelier ist ein kleiner Familienbetrieb aus Bielefeld. Jedes Stück wird von Hand geplottet, du bekommst vorher einen Entwurf, und wir versenden deutschlandweit.",
    ]),
    "textilien": ("Vorlagen aus echten Kundenaufträgen", [
        "Hier zeigen wir Stücke, die wir für Kundinnen und Kunden aus Bielefeld und ganz Deutschland gefertigt haben: Bodys, Babyshirts, Caps, Schürzen und Hüte mit Namen oder Motiv.",
        "Gefällt dir eine Vorlage, passen wir Namen, Farben und Motiv für dich an. Der Preis richtet sich nach dem Artikel, den du dafür wählst. Vor der Fertigung siehst du einen Entwurf.",
    ]),
    "geschenke": ("Personalisierte Geschenke aus Bielefeld", [
        "Küchenschürzen und Reiseorganizer mit Namen oder Spruch – zum Geburtstag, als Dankeschön oder einfach so. Stücke mit dem Hinweis „Beispielarbeit“ zeigen frühere Arbeiten und sind zurzeit nicht bestellbar.",
        "Jedes Geschenk wird bei Plottelier in Bielefeld von Hand beschriftet. Du schickst uns deinen Wunsch, siehst einen Entwurf, und nach der Freigabe geht das Stück innerhalb von 3–10 Werktagen mit DHL raus.",
    ]),
    "events": ("Spiegel-Beschriftung für Verlobung und Hochzeit", [
        "Für Verlobung, Nikah, Hochzeit und Feier plotten wir die Beschriftung für euren Spiegel als Aufkleber, mit euren Namen und eurem Datum. Der Spiegel ist nicht enthalten. Stücke mit dem Hinweis „Beispielarbeit“ zeigen frühere Arbeiten und sind zurzeit nicht bestellbar.",
        "Alles wird in Bielefeld von Hand geplottet. Ihr seht vorher einen Entwurf, und nach Freigabe und Zahlung versenden wir innerhalb von 3–10 Werktagen deutschlandweit. Plant für euren Termin am besten etwas Puffer ein.",
    ]),
    "aufkleber": ("Aufkleber nach Maß für Auto, Wand und Haushalt", [
        "Schriftzüge und Motive für Auto, Wand, Waschmaschine oder Trockner – nach Maß geschnitten aus Vinylfolie zum Selbstanbringen. Ein einfacher Schriftzug samt Entwurf ist im Preis inklusive.",
        "Die Preise richten sich nach der Größe: beim Auto nach der Breite, an der Wand nach der größeren Seite. Jeder Aufkleber wird in Bielefeld geplottet und kommt mit Übertragungsfolie und Anleitung, auf Wunsch per Brief.",
    ]),
}

# Häufige Fragen je Bereich: Liste aus (Frage, Antwort). Nur Angaben, die auch sonst auf der Seite stehen.
FAQS = {
    "taschen": [
        ("Welche Größen haben die Jutetaschen?", "Klein misst 26 × 22 × 14 cm (ab 14,90 €), Mittel 30 × 30 × 19 cm (ab 19,90 €) und Groß 42 × 33 × 19 cm (ab 24,90 €). Alle Preise sind Endpreise nach § 19 UStG, zuzüglich Versand."),
        ("Kann ich die Jutetasche selbst gestalten?", "Ja. Im Gestalter wählst du Text, Schrift und Farbe und siehst sofort die Vorschau. Vor der Fertigung bekommst du einen Entwurf zur Freigabe."),
        ("Wie wasche ich eine beplottete Tasche?", "Am besten auf links und schonend. Wie heiß und wie oft, hängt vom jeweiligen Stoff ab."),
    ],
    "kleidung-gestalten": [
        ("Welche Kleidung kann ich gestalten?", "T-Shirt, Langarmshirt, Polo, College Hoodie, Heavy Hoody, Softshelljacke, Fleecejacke und Kappen – jeweils vorne und hinten, in vielen Farben."),
        ("Könnt ihr ein Logo für Firma oder Verein aufbringen?", "Ja. Ein Logo entwerfen wir dir auf Wunsch, oder du schickst uns deins. Vor der Fertigung siehst du einen Entwurf."),
        ("Wie wasche ich bedruckte Kleidung?", "Am besten auf links und schonend. Wie heiß und wie oft, hängt vom jeweiligen Stoff ab."),
    ],
    "baby-kind": [
        ("Was kann ich für Baby und Kind gestalten?", "Bodys, Babyshirts, Lätzchen, Anglerhut, Kinderkappe, Kinder-Shirts und Kinder-Polo – mit Namen, Text, Schrift und Farbe deiner Wahl."),
        ("Sehe ich vorher, wie es aussieht?", "Ja. Im Gestalter siehst du sofort eine Vorschau, und vor der Fertigung bekommst du einen Entwurf zur Freigabe."),
        ("Wie wasche ich Babykleidung mit Namen?", "Am besten auf links und schonend. Wie heiß und wie oft, hängt vom jeweiligen Stoff ab."),
    ],
    "textilien": [
        ("Was sind Vorlagen von Kunden?", "Echte Aufträge, die wir gefertigt haben. Du kannst sie nachbestellen; wir passen Namen, Farben und Motiv für dich an."),
        ("Was kostet eine Vorlage?", "Der Preis richtet sich nach dem Artikel, den du dafür wählst, zum Beispiel Body, Shirt oder Kappe. Du bekommst vor der Fertigung einen Entwurf und ein verbindliches Angebot."),
    ],
    "geschenke": [
        ("Ist beschriftetes Geschirr spülmaschinenfest?", "Nein. Vinyl-Plot ist nicht spülmaschinenfest. Bitte spüle beschriftetes Geschirr von Hand."),
        ("Wie schnell ist mein Geschenk da?", "Nach Freigabe des Entwurfs und Zahlungseingang geht es innerhalb von 3–10 Werktagen mit DHL raus, deutschlandweit."),
        ("Kann ich einen eigenen Spruch wählen?", "Ja. Schick uns Namen, Datum oder Spruch per WhatsApp oder E-Mail. Du siehst vorher einen Entwurf."),
    ],
    "events": [
        ("Wie früh sollten wir für die Hochzeit bestellen?", "Nach Freigabe des Entwurfs und Zahlungseingang versenden wir innerhalb von 3–10 Werktagen. Plant für euren Termin am besten etwas Puffer ein und meldet euch frühzeitig."),
        ("Könnt ihr einen Spiegel für unsere Feier beschriften?", "Ja. Wir plotten euch die Beschriftung als Aufkleber, mit euren Namen und eurem Datum. Der Spiegel ist nicht enthalten. Ihr seht vorher einen Entwurf."),
    ],
    "aufkleber": [
        ("Wie bringe ich einen Aufkleber an?", "Du bekommst den Aufkleber mit Übertragungsfolie und einer kurzen Anleitung. Die Fläche sollte sauber, trocken und möglichst glatt sein."),
        ("Wie messe ich einen Aufkleber?", "Miss die Stelle in Zentimetern, Breite und Höhe. Beim Autoaufkleber richtet sich der Preis nach der Breite, beim Wandaufkleber nach der größeren Seite."),
        ("Wie lange hält ein Aufkleber?", "Auf sauberem, trockenem und möglichst glattem Untergrund wie Glas oder lackiertem Blech hält die Folie im Alltag. Draußen kommt es auf Sonne, Wetter und Untergrund an."),
    ],
}

# Die Seitenleiste mit den Bereichen gibt es nur auf den Bereichsseiten.
# Die Startseite zeigt die Bereiche als Fotoraster und braucht sie nicht.
SIDEBAR = """      <aside class="category-sidebar">
        <p class="sidebar-label" id="sidebarLabel">Bereiche</p>
        <nav class="category-bar" id="kategorien" aria-labelledby="sidebarLabel"></nav>
        <div class="sidebar-foot">
          <a href="https://wa.me/491715222727" class="whatsapp-direct-btn sidebar-whatsapp" target="_blank" rel="noopener">
            <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><use href="#icon-whatsapp" /></svg>
            <span>Per WhatsApp anfragen</span>
          </a>
        </div>
      </aside>
"""

CATEGORY_SECTION = """      <section id="kategorie" class="category-view">
        <a class="back-link" id="backToOverview" href="/">Alle Bereiche</a>
        <h1 id="categoryTitle">{label}</h1>
        <p class="lede" id="categoryLead">{lead}</p>
        <div class="category-offer" id="categoryOffer" hidden></div>
        <p class="grid-tax-note">Alle Preise sind Endpreise, keine USt. gem. § 19 UStG, <a href="/#versand">zzgl. Versand</a>, ab 50 € versandkostenfrei.</p>
{widerruf}        <h2 class="visually-hidden">Produkte</h2>
        <div class="products-grid" id="productsGrid">
{cards}
        </div>
{info}
      </section>

"""


def load_products():
    out = subprocess.run(["node", str(ROOT / "tools" / "produkte-json.js")], check=True, capture_output=True, text=True).stdout
    return json.loads(out)


def products_in(products, area):
    rank = lambda p: 0 if p.get("designerLead") else (1 if p.get("isSizeGuide") else 2)
    items = [p for p in products if p.get("category") == area and not p.get("hidden")]
    return sorted(items, key=lambda p: (rank(p), p.get("shirtOrder") or 0, p["id"]))


def is_beispielarbeit(p):
    # Beispielarbeit gilt nur, solange kein Herstellername eingetragen ist.
    # Mit hersteller.name kommen Preis, Auswahl, Gestalter und Offer ohne weitere Änderung zurück.
    if not p.get("beispielarbeit"):
        return False
    maker = p.get("hersteller") or {}
    name = maker.get("name")
    return not (isinstance(name, str) and name.strip())


def price_text(p):
    if p.get("isSizeGuide") or p.get("price") == 0:
        return ""
    if is_beispielarbeit(p):
        return "Beispielarbeit"
    if not isinstance(p.get("price"), (int, float)):
        return p.get("priceNote") or "Preis auf Anfrage"
    text = ("ab " if p.get("priceFrom") else "") + ("%.2f" % p["price"]).replace(".", ",") + " €"
    return text + (" " + p["priceNote"] if p.get("priceNote") else "")


def first_image(p):
    images = p.get("images") or ([p["image"]] if p.get("image") else [])
    first = images[0] if images else None
    return first if isinstance(first, str) and first.startswith("img/") else None


def jpeg_size(path):
    """Breite und Höhe aus dem JPEG-Kopf lesen (ohne Zusatzpaket)."""
    data = (ROOT / path).read_bytes()
    pos = 2
    while pos + 9 < len(data) and data[pos] == 0xFF:
        marker, length = data[pos + 1], struct.unpack(">H", data[pos + 2:pos + 4])[0]
        if 0xC0 <= marker <= 0xCF and marker not in (0xC4, 0xC8, 0xCC):
            height, width = struct.unpack(">HH", data[pos + 5:pos + 9])
            return width, height
        pos += 2 + length
    raise ValueError("Bildgröße nicht lesbar: %s" % path)


def lead_text(area, items):
    """Einleitung plus Kleinstpreis und Lieferzeit, gleicher Wortlaut wie leadText() in script.js."""
    prices = [p["price"] for p in items if not is_beispielarbeit(p) and isinstance(p.get("price"), (int, float)) and p["price"] > 0]
    lead = LABELS[area][1]
    if not prices:
        return lead
    price = PRICE_TEXTS.get(area) or "Ab %s €" % ("%.2f" % min(prices)).replace(".", ",")
    # Geschütztes Leerzeichen, damit das €-Zeichen nicht allein in die nächste Zeile rutscht.
    return lead + " " + price.replace(" €", "\u00a0€") + ", Versand innerhalb von 3–10 Werktagen nach Freigabe und Zahlung."


def static_cards(items):
    e = html.escape
    rows = []
    for p in items:
        img = first_image(p)
        alt = (p.get("alts") or [p["name"]])[0]
        frame = ""
        if img:
            stem = re.sub(r"\.jpe?g$", "", img, flags=re.I)
            frame = ('<div class="product-image"><picture><source type="image/webp" srcset="%s-640.webp 640w, %s-1280.webp 1280w" sizes="(max-width: 720px) 46vw, 320px" />'
                     '<img class="product-img" src="%s" alt="%s" width="%d" height="%d" loading="lazy" decoding="async" /></picture></div>') % ((stem, stem, img, e(alt)) + jpeg_size(img))
        price = price_text(p)
        info = '<h3 class="product-name">%s</h3><p class="product-description">%s</p>' % (e(p["name"]), e(p.get("description", "")))
        maker = p.get("hersteller") or {}
        if maker.get("name") and maker.get("anschrift") and maker.get("email"):
            local, _, domain = maker["email"].partition("@")
            mail = ('<a href="mailto:%s">%s@<wbr>%s</a>' % (e(maker["email"]), e(local), e(domain))) if domain else ('<a href="mailto:%s">%s</a>' % (e(maker["email"]), e(maker["email"])))
            info += ('<div class="product-manufacturer"><p class="product-manufacturer-title">Hersteller</p>'
                     '<p>%s</p><p>%s</p>%s</div>') % (e(maker["name"]), e(maker["anschrift"]), mail)
        material = (p.get("details") or {}).get("material")
        if material:
            info += '<p class="product-material">Material: %s</p>' % e(material)
        if price:
            cls = "product-price product-example" if is_beispielarbeit(p) else "product-price"
            info += '<p class="%s">%s</p>' % (cls, e(price))
        cls = "product-card size-guide-card" if p.get("isSizeGuide") else "product-card"
        rows.append('          <article class="%s">%s<div class="product-info">%s</div></article>' % (cls, frame, info))
    return "\n".join(rows)


def info_block(area):
    e = html.escape
    heading, paragraphs = INTROS[area]
    parts = ['        <div class="area-info">', '          <h2>%s</h2>' % e(heading)]
    parts += ['          <p>%s</p>' % e(t) for t in paragraphs]
    if FAQS.get(area):
        parts.append('          <h2>Häufige Fragen</h2>')
        parts.append('          <div class="faq-list area-faq">')
        for q, a in FAQS[area]:
            parts.append('            <details><summary>%s</summary><p>%s</p></details>' % (e(q), e(a)))
        parts.append('          </div>')
    parts.append('        </div>')
    return "\n".join(parts)


# Versand laut Seite: ab 50 € Warenwert kostenlos. Darunter keine feste Rate.
# OfferShippingDetails auf Produktebene hat bei Google keinen Gültigkeitszeitraum.
# Deshalb nur der Online-Preis des Pakets bis 5 kg: 7,69 € gilt bis 31.12.2026
# und ab 01.01.2027 und liegt nie unter den Päckchenpreisen. Päckchen S wird
# ab 2027 flacher und leichter; Packmaße und Gewichte der Artikel sind nicht belegt.
FREE_SHIPPING_FROM = 50.0
SHIPPING_TIERS = (
    ("DHL Paket bis 5 kg online", "bis 5 kg, bis 120 × 60 × 60 cm; Online-Preis 7,69 € bis 31.12.2026 und ab 01.01.2027", 7.69),
)

def shipping_option(name, description, rate):
    return {"@type": "OfferShippingDetails",
            "name": name,
            "description": description,
            "shippingRate": {"@type": "MonetaryAmount", "value": "%.2f" % rate, "currency": "EUR"},
            "shippingDestination": {"@type": "DefinedRegion", "addressCountry": "DE"},
            "deliveryTime": {"@type": "ShippingDeliveryTime",
                             "handlingTime": {"@type": "QuantitativeValue", "minValue": 2, "maxValue": 7, "unitCode": "DAY"},
                             "transitTime": {"@type": "QuantitativeValue", "minValue": 1, "maxValue": 3, "unitCode": "DAY"}}}

def shipping_details(price):
    if price >= FREE_SHIPPING_FROM:
        return {"@type": "OfferShippingDetails",
                "shippingRate": {"@type": "MonetaryAmount", "value": "0.00", "currency": "EUR"},
                "shippingDestination": {"@type": "DefinedRegion", "addressCountry": "DE"},
                "deliveryTime": {"@type": "ShippingDeliveryTime",
                                 "handlingTime": {"@type": "QuantitativeValue", "minValue": 2, "maxValue": 7, "unitCode": "DAY"},
                                 "transitTime": {"@type": "QuantitativeValue", "minValue": 1, "maxValue": 3, "unitCode": "DAY"}}}
    return [shipping_option(name, description, rate) for name, description, rate in SHIPPING_TIERS]


# Gestalter-Artikel haben statt Foto nur einen Mockup-Schlüssel (z. B. "shirt").
# Google-Händlereinträge brauchen ein Bild: dann das freigestellte Gestalter-Foto nehmen.
MOCKUP_FALLBACK = {"tasche": "img/jutetasche-klein.jpg",
                   "sticker": "img/aufkleber-waschmaschine.jpg",
                   # nutzen im Gestalter dieselben Fotos wie diese Artikel (designer.js)
                   "heavy": "img/kleidung/hoodie-vorne.webp",
                   "kappe-kinder": "img/kleidung/kappe-vorne.webp",
                   "kinder-shirt": "img/kleidung/shirt-vorne.webp",
                   "kinder-polo": "img/kleidung/polo-vorne.webp",
                   "baby-langarm": "img/kleidung/langarm-vorne.webp",
                   "kinder-langarm": "img/kleidung/langarm-vorne.webp"}


def schema_image(p):
    img = first_image(p)
    if img:
        return img
    key = p.get("image") if isinstance(p.get("image"), str) else (p.get("designer") or {}).get("mockup")
    if not key:
        return None
    if key in MOCKUP_FALLBACK:
        return MOCKUP_FALLBACK[key]
    candidate = "img/kleidung/%s-vorne.webp" % key
    return candidate if (ROOT / candidate).exists() else None


def structured_data(area, url, items):
    offers = []
    for p in items:
        if p.get("isSizeGuide") or p.get("template") or is_beispielarbeit(p) or not isinstance(p.get("price"), (int, float)) or p["price"] <= 0:
            continue
        price = "%.2f" % p["price"]
        product = {"@type": "Product", "name": p["name"], "description": p.get("description", ""),
                   "brand": {"@type": "Brand", "name": "Plottelier"}}
        img = schema_image(p)
        if img:
            product["image"] = "%s/%s" % (SITE, img)
        # Google-Händlereinträge: nur "Offer" (kein AggregateOffer), gültige availability,
        # Versand nach AGB. Bei "ab"-Preisen gilt der kleinste Preis. Keine Rückgabe-Angabe:
        # personalisierte Ware ist vom Widerruf ausgenommen (§ 312g Abs. 2 Nr. 1 BGB).
        product["offers"] = {"@type": "Offer", "price": price, "priceCurrency": "EUR",
                             "availability": "https://schema.org/InStock",
                             "itemCondition": "https://schema.org/NewCondition",
                             "url": url,
                             "shippingDetails": shipping_details(p["price"])}
        offers.append(product)
    graph = [{"@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": 1, "name": "Startseite", "item": SITE + "/"},
        {"@type": "ListItem", "position": 2, "name": LABELS[area][0], "item": url}]}]
    if offers:
        graph.append({"@type": "ItemList", "name": LABELS[area][0], "itemListElement": [
            {"@type": "ListItem", "position": i + 1, "item": prod} for i, prod in enumerate(offers)]})
    if FAQS.get(area):
        graph.append({"@type": "FAQPage", "mainEntity": [
            {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in FAQS[area]]})
    data = json.dumps({"@context": "https://schema.org", "@graph": graph}, ensure_ascii=False, indent=2)
    return '    <script type="application/ld+json">\n%s\n    </script>\n' % data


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

    products = load_products()
    for area, (title, description) in AREAS.items():
        slug = PATHS.get(area, area)
        page_title = title + " | Plottelier"
        url = "%s/%s/" % (SITE, slug)
        items = products_in(products, area)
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
        page_head = page_head.replace("  </head>", structured_data(area, url, items) + "  </head>", 1)
        page_head = page_head.replace('<body class="shop-home startseite">', '<body class="shop-home" data-category="%s">' % area)
        # Nur für die Startseite: eigenes Stylesheet und Namensvorschau.
        page_head = re.sub(r'    <link rel="stylesheet" href="fonts/gestalter/fonts\.css" />\n    <link rel="stylesheet" href="start\.css(\?v=\d+)?" />\n', "", page_head)
        page_head = page_head.replace("      </header>\n    </div>", "      </header>\n" + SIDEBAR + "    </div>", 1)
        # Verweise auf Bereiche der Startseite zeigen auf die Startseite.
        # #versand gibt es nur dort, deshalb wird der Footer-Link zu /#versand.
        local = {"inhalt", "anfrage", "bestellung", "kategorie"}
        page_head = re.sub(r'href="#([a-z-]+)"', lambda m: m.group(0) if m.group(1) in local else 'href="/#%s"' % m.group(1), page_head)
        label, lead = LABELS[area][0], lead_text(area, items)
        # Aufkleber und Geschenke nennen den Widerruf schon an den Stücken, die immer mit Namen gefertigt werden.
        widerruf = ""
        if area not in ("aufkleber", "geschenke"):
            widerruf = (
                '        <p class="grid-widerruf-note">Bei Waren mit Namen, Texten, Daten, individuellen Motiven oder Maßen '
                'besteht kein Widerrufsrecht (§ 312g Abs. 2 Nr. 1 BGB). <a href="widerruf.html">Zur Widerrufsbelehrung</a></p>\n'
            )
        category = CATEGORY_SECTION.format(label=html.escape(label), lead=html.escape(lead), cards=static_cards(items), info=info_block(area), widerruf=widerruf)
        body = '    <main id="inhalt">\n' + category + steps + "\n" + contact + "    </main>" + tail[len("    </main>"):]
        body = re.sub(r'href="#([a-z-]+)"', lambda m: m.group(0) if m.group(1) in local else 'href="/#%s"' % m.group(1), body)
        body = re.sub(r'    <script src="start\.js(\?v=\d+)?"></script>\n', "", body)
        out = ROOT / slug
        out.mkdir(exist_ok=True)
        (out / "index.html").write_text(page_head + body, encoding="utf-8")
        print("geschrieben:", slug + "/index.html")


LEGACY = {"shirts-gestalten": "kleidung-gestalten", "textilien": "vorlagen"}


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
