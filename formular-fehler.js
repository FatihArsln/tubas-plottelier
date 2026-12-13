// Barrierefreie Fehlermeldungen für Formulare (BFSG / WCAG 3.3.1):
// Statt der kurzen Browser-Blase steht die Meldung als Text unter dem Feld,
// ist mit dem Feld verknüpft (aria-describedby) und wird vorgelesen.
// Ohne JavaScript greift weiterhin die normale Prüfung des Browsers.
(function () {
  function meldung(feld) {
    const v = feld.validity;
    const name = (feld.labels && feld.labels[0] ? feld.labels[0].textContent : "Dieses Feld").replace(/\s*\*\s*$/, "").replace(/\s*\(.*\)\s*$/, "").trim();
    if (v.valueMissing) return "Bitte fülle das Feld „" + name + "“ aus.";
    if (v.typeMismatch && feld.type === "email") return "Bitte gib eine gültige E-Mail-Adresse ein, zum Beispiel name@beispiel.de.";
    if (v.tooShort) return "Bitte gib mindestens " + feld.minLength + " Zeichen ein.";
    if (v.rangeUnderflow) return "Der Wert muss mindestens " + feld.min + " sein.";
    if (v.rangeOverflow) return "Der Wert darf höchstens " + feld.max + " sein.";
    return "Bitte prüfe deine Eingabe im Feld „" + name + "“.";
  }

  function fehlerElement(feld) {
    const id = (feld.id || feld.name) + "-fehler";
    let p = document.getElementById(id);
    if (!p) {
      p = document.createElement("p");
      p.id = id;
      p.className = "field-error";
      p.setAttribute("role", "alert");
      feld.insertAdjacentElement("afterend", p);
    }
    return p;
  }

  function setzeFehler(feld, text) {
    const p = fehlerElement(feld);
    p.textContent = text;
    p.hidden = false;
    feld.setAttribute("aria-invalid", "true");
    const ids = (feld.getAttribute("aria-describedby") || "").split(" ").filter(Boolean);
    if (ids.indexOf(p.id) < 0) ids.push(p.id);
    feld.setAttribute("aria-describedby", ids.join(" "));
  }

  function loescheFehler(feld) {
    const p = document.getElementById((feld.id || feld.name) + "-fehler");
    if (p) { p.textContent = ""; p.hidden = true; }
    feld.removeAttribute("aria-invalid");
  }

  // Prüft alle sichtbaren Pflicht- und Formatfelder in einem Bereich. Gibt true zurück, wenn alles stimmt.
  function pruefe(bereich) {
    let erstes = null;
    bereich.querySelectorAll("input, textarea, select").forEach(function (feld) {
      if (feld.type === "hidden" || feld.name === "bot-field" || feld.closest("[hidden]")) return;
      if (feld.checkValidity()) { loescheFehler(feld); return; }
      setzeFehler(feld, meldung(feld));
      if (!erstes) erstes = feld;
    });
    if (erstes) erstes.focus();
    return !erstes;
  }

  window.plottelierPruefeFelder = pruefe;

  document.addEventListener("DOMContentLoaded", function () {
    document.querySelectorAll("form[data-netlify]").forEach(function (form) {
      form.noValidate = true;
      form.addEventListener("submit", function (event) {
        if (!pruefe(form)) event.preventDefault();
      });
      form.addEventListener("input", function (event) {
        const feld = event.target;
        if (feld.getAttribute("aria-invalid") === "true" && feld.checkValidity()) loescheFehler(feld);
      });
    });
  });
})();
