# WG 169 – Dartzähler

Offline-fähige Web-App (PWA) zum Darts-Zählen: X01 (301/501/701), Cricket, Around the Clock (auf Wunsch zählt Double 2 und Triple 3 Felder, Bull abschaltbar), Shanghai, Elimination, Highscore, Killer, Split Score, Bossfight (alle gemeinsam gegen einen Boss) und Chaos (Ereigniskarten ändern die Regeln). Die Spielart Karriere führt einen Spieler gegen 18 Bots durch sechs Ligen. Benutzerprofile mit Statistik, Checkout-Vorschläge, Punkteerkennung per Handykamera (Bilddifferenz, mit Kalibrierung und manueller Korrektur) und Anzeige auf einem zweiten Gerät im WLAN (WebRTC, Kopplung per QR-Code, ohne Server).

## Installieren
1. Die GitHub-Pages-Adresse am Handy in Chrome (Android) bzw. Safari (iPhone) öffnen.
2. Menü → „Zum Startbildschirm hinzufügen“ / „App installieren“.
3. Einmal online öffnen, danach läuft alles offline. Alle Daten bleiben im Browser auf dem Gerät.

## Bibliotheken
- [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) (MIT)
- [jsQR](https://github.com/cozmo/jsQR) (Apache-2.0)
- Caller-Stimme (Englisch und Deutsch): computererzeugt mit [Qwen3-TTS](https://github.com/QwenLM/Qwen3-TTS) (Apache-2.0), keine Nachahmung einer echten Person
- Schriften Barlow / Barlow Condensed (SIL Open Font License)

## Aufbau
Die App braucht keinen Bauschritt. `index.html` lädt die Dateien aus `js/` der Reihe nach, sie teilen sich einen gemeinsamen Namensraum. Die Reihenfolge ist wichtig.

| Datei | Inhalt |
|---|---|
| `js/basis.js` | Speicher, Scheibe, Checkout-Wege, Bots, Spieler |
| `js/spiel.js` | Spiel-Engine mit allen Regeln |
| `js/boss.js` | Bossfight |
| `js/chaos.js`, `js/karriere.js` | Chaos-Karten und Karriere |
| `js/fernseher.js` | Fernseher-Anzeige: Spielbild, Szenen und Pausenbild |
| `js/wach.js` | Fernseher wach halten: stummes Video aus `video/`, wenn `wakeLock` fehlt (http) |
| `js/bilderkennung.js`, `js/kamera.js` | Scheibe und Darts erkennen, Kamera am Gerät |
| `fit()` in `js/anzeige.js` | Handy: wählt die Dichte (`data-d`), damit alles ohne Scrollen passt |
| `js/lauf.js` | Laufendes Spiel sichern und fortsetzen |
| `js/abzeichen.js`, `js/statistik.js` | Abzeichen und Statistik |
| `js/pi.js` | Verbindung zum Raspberry Pi samt Passwort und Gerätefreigabe, ohne Pi ohne Wirkung |
| übrige | Anzeige, Eingabe, Turnier, Effekte, Geräteabgleich |

Der App-Code ist für Web und Raspberry Pi derselbe: `bash pi-paket.sh <Ordner dart-pi>` kopiert ihn hinüber.

## Ändern und testen
- Neue Version: `node test/version.js 52`. Neue Dateien in `js/` auch in `sw.js` eintragen.
- `node --test test/app.test.js` prüft Regeln, laufendes Spiel, Abzeichen und Offline-Betrieb.
- `node test/vergleich.js <alter Stand>` vergleicht alle 11 Modi mit einem früheren Stand.
