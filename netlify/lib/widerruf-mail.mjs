// Eingangsbestätigung für einen Widerruf (§ 356a Abs. 4 BGB): Inhalt der Erklärung + Datum und Uhrzeit des Eingangs.
import nodemailer from "nodemailer";

const MAX_KURZ = 300;
const MAX_LANG = 5000;

const kurz = (wert) => String(wert ?? "").replace(/\s+/g, " ").trim().slice(0, MAX_KURZ);
const lang = (wert) => String(wert ?? "").trim().slice(0, MAX_LANG);

export function istWiderruf(daten) {
  if (daten["form-name"]) return daten["form-name"] === "widerruf";
  return "vertrag" in daten; // Dieses Feld gibt es nur im Widerrufsformular.
}

export function baueBestaetigung(daten, eingang) {
  const an = String(daten.email ?? "").trim();
  if (an.length > 254 || !/^[^\s@,;<>"()]+@[^\s@,;<>"()]+\.[^\s@,;<>"()]+$/.test(an)) {
    throw new Error("Keine gültige E-Mail-Adresse für die Eingangsbestätigung");
  }
  const format = (optionen) => new Intl.DateTimeFormat("de-DE", { timeZone: "Europe/Berlin", ...optionen }).format(eingang);
  const datum = format({ dateStyle: "long" });
  const uhrzeit = format({ timeStyle: "medium" });
  const angaben = [
    ["Name", kurz(daten.name)],
    ["E-Mail", an],
    ["Vertrag", lang(daten.vertrag)],
    ["Erhalten am", kurz(daten.erhalten_am)],
    ["Nachricht", lang(daten.nachricht)]
  ].filter(([, wert]) => wert);

  return {
    an,
    betreff: "Eingangsbestätigung: Dein Widerruf bei Plottelier",
    text: [
      "Hallo,",
      "",
      `dein Widerruf ist am ${datum} um ${uhrzeit} Uhr bei uns eingegangen.`,
      "",
      "Inhalt deiner Erklärung:",
      "",
      ...angaben.map(([name, wert]) => `${name}: ${wert}`),
      "Hiermit widerrufe ich den oben genannten Vertrag.",
      "",
      "Diese E-Mail bestätigt den Eingang deines Widerrufs. Wir melden uns bei dir, wie es weitergeht.",
      "Du hast keinen Widerruf abgeschickt? Dann antworte bitte kurz auf diese E-Mail.",
      "",
      "Viele Grüße",
      "Plottelier",
      "Fatih Arslan, Flensburger Straße 6, 33605 Bielefeld",
      "info@plottelier.de"
    ].join("\n")
  };
}

// env: SMTP_HOST, SMTP_PORT (465 oder 587), SMTP_USER, SMTP_PASS, MAIL_FROM
export async function sendeBestaetigung(daten, eingang, env, zusatz = {}) {
  if (!env.SMTP_HOST || !env.SMTP_USER || !env.SMTP_PASS || !env.MAIL_FROM) return "nicht-eingerichtet";
  const mail = baueBestaetigung(daten, eingang);
  const port = Number(env.SMTP_PORT || 465);
  const transport = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port,
    secure: port === 465,
    requireTLS: port !== 465,
    auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
    disableFileAccess: true,
    disableUrlAccess: true,
    ...zusatz
  });
  try {
    await transport.sendMail({
      from: { name: "Plottelier", address: env.MAIL_FROM },
      to: { name: "", address: mail.an },
      bcc: env.MAIL_FROM, // Kopie als Nachweis, dass die Bestätigung raus ist
      subject: mail.betreff,
      text: mail.text,
      headers: { "Auto-Submitted": "auto-replied" }
    });
  } finally {
    transport.close();
  }
  return "gesendet";
}
