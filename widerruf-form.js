// Zweistufiger Widerruf: erst Angaben, dann „Widerruf bestätigen“ (§ 356a BGB).
// Ohne JavaScript sind beide Schritte sichtbar und das Formular funktioniert trotzdem.
document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("withdrawForm");
  if (!form) return;
  const step1 = document.getElementById("withdrawStep1");
  const step2 = document.getElementById("withdrawStep2");
  const next = document.getElementById("withdrawNext");
  const back = document.getElementById("withdrawBack");
  const summary = document.getElementById("withdrawSummary");
  const fields = [
    ["wName", "Name"],
    ["wEmail", "E-Mail"],
    ["wContract", "Vertrag"],
    ["wDate", "Erhalten am"],
    ["wNote", "Nachricht"]
  ];

  next.hidden = false;
  back.hidden = false;
  step2.hidden = true;

  next.addEventListener("click", () => {
    // Fehler als Text unter dem Feld (formular-fehler.js); ohne dieses Skript die Browser-Meldung.
    if (typeof window.plottelierPruefeFelder === "function") {
      if (!window.plottelierPruefeFelder(step1)) return;
    } else {
      for (const input of step1.querySelectorAll("[required]")) {
        if (!input.checkValidity()) { input.reportValidity(); return; }
      }
    }
    summary.replaceChildren();
    fields.forEach(([id, label]) => {
      const value = document.getElementById(id).value.trim();
      if (!value) return;
      const dt = document.createElement("dt");
      dt.textContent = label;
      const dd = document.createElement("dd");
      dd.textContent = value;
      summary.append(dt, dd);
    });
    step1.hidden = true;
    step2.hidden = false;
    step2.querySelector("button[type=submit]").focus();
  });

  back.addEventListener("click", () => {
    step2.hidden = true;
    step1.hidden = false;
    document.getElementById("wName").focus();
  });
});
