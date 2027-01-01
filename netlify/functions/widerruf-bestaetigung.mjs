// Läuft automatisch, sobald Netlify Forms eine geprüfte Einsendung annimmt. Nicht über eine Adresse aufrufbar.
// Kostenschutz: höchstens eine Mail je Einsendung, feste Timeouts, keine eigenen Wiederholungen.
import { istWiderruf, sendeBestaetigung } from "../lib/widerruf-mail.mjs";

export default {
  async formSubmitted(event) {
    const daten = event.data ?? {};
    if (!istWiderruf(daten)) return;
    const env = {};
    for (const name of ["SMTP_HOST", "SMTP_PORT", "SMTP_USER", "SMTP_PASS", "MAIL_FROM"]) env[name] = Netlify.env.get(name);
    try {
      const ergebnis = await sendeBestaetigung(daten, new Date(), env);
      if (ergebnis === "gesendet") console.log("Widerruf: Eingangsbestätigung verschickt.");
      else console.error("Widerruf: Mailversand ist nicht eingerichtet. Eingangsbestätigung bitte von Hand schicken!");
    } catch (fehler) {
      // Bewusst ohne personenbezogene Daten im Protokoll.
      console.error("Widerruf: Bestätigung NICHT verschickt, bitte von Hand schicken!", fehler.code || fehler.name);
    }
  }
};
