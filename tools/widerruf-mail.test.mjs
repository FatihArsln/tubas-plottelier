// Aufruf: npm test. Prüft die automatische Eingangsbestätigung gegen einen kleinen Test-Mailserver.
import test from "node:test";
import assert from "node:assert/strict";
import net from "node:net";
import { baueBestaetigung, istWiderruf, sendeBestaetigung } from "../netlify/lib/widerruf-mail.mjs";

const widerruf = {
  "form-name": "widerruf",
  name: "Erika Müller",
  email: "erika@example.org",
  vertrag: "Tasse, bestellt am 3. Dezember 2026",
  erhalten_am: "10. Dezember 2026",
  nachricht: ""
};
const zeit = new Date("2026-12-23T16:14:05Z");
const env = { SMTP_USER: "u", SMTP_PASS: "p", MAIL_FROM: "info@plottelier.de" };

function testServer() {
  const post = { empfaenger: [], inhalt: "" };
  const server = net.createServer((s) => {
    let daten = false, puffer = "";
    s.write("220 test\r\n");
    s.on("data", (d) => {
      puffer += d;
      let i;
      while ((i = puffer.indexOf("\r\n")) >= 0) {
        const z = puffer.slice(0, i);
        puffer = puffer.slice(i + 2);
        if (daten) {
          if (z === ".") { daten = false; s.write("250 ok\r\n"); } else post.inhalt += z + "\n";
        } else if (/^EHLO/.test(z)) s.write("250-test\r\n250 AUTH PLAIN\r\n");
        else if (/^AUTH/.test(z)) s.write("235 ok\r\n");
        else if (/^RCPT TO:<(.*?)>/.test(z)) { post.empfaenger.push(RegExp.$1); s.write("250 ok\r\n"); }
        else if (z === "DATA") { daten = true; s.write("354 los\r\n"); }
        else if (z === "QUIT") { s.end("221 bye\r\n"); }
        else s.write("250 ok\r\n");
      }
    });
    s.on("error", () => {});
  });
  return new Promise((ok) => server.listen(0, "127.0.0.1", () => ok({ server, post, port: server.address().port })));
}

test("nur das Widerrufsformular löst eine Bestätigung aus", () => {
  assert.equal(istWiderruf(widerruf), true);
  const { "form-name": _, ...ohneNamen } = widerruf;
  assert.equal(istWiderruf(ohneNamen), true);
  assert.equal(istWiderruf({ name: "A", email: "a@example.org", message: "Hallo", wish: "" }), false);
});

test("Mail enthält Inhalt des Widerrufs sowie Datum und Uhrzeit (deutsche Zeit)", () => {
  const mail = baueBestaetigung(widerruf, zeit);
  for (const teil of ["Erika Müller", "erika@example.org", widerruf.vertrag, "10. Dezember 2026", "23. Dezember 2026", "17:14:05", "Hiermit widerrufe ich den oben genannten Vertrag."]) {
    assert.ok(mail.text.includes(teil), teil);
  }
  assert.ok(!mail.text.includes("Nachricht:"));
});

test("ungültige oder mehrere Empfänger werden abgelehnt", () => {
  for (const email of ["", "kein-at", "a@example.org, b@example.org", "a@example.org\r\nBcc: b@example.org"]) {
    assert.throws(() => baueBestaetigung({ ...widerruf, email }, zeit), /E-Mail/);
  }
});

test("ohne Zugangsdaten wird nichts verschickt", async () => {
  assert.equal(await sendeBestaetigung(widerruf, zeit, {}), "nicht-eingerichtet");
});

test("verschickt an den Kunden, Kopie an Plottelier", async () => {
  const { server, post, port } = await testServer();
  try {
    const r = await sendeBestaetigung(widerruf, zeit, { ...env, SMTP_HOST: "127.0.0.1", SMTP_PORT: String(port) }, { ignoreTLS: true, requireTLS: false });
    assert.equal(r, "gesendet");
    assert.deepEqual(post.empfaenger, ["erika@example.org", "info@plottelier.de"]);
    assert.match(post.inhalt, /^From: Plottelier <info@plottelier\.de>$/m);
    assert.doesNotMatch(post.inhalt, /^Bcc:/mi);
  } finally { server.close(); }
});
