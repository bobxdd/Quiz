# League Imposter – aktueller Betrieb (V14)

## Spielen
https://bobxdd.github.io/Quiz/imposter.html – Host erstellt Lobby, Spieler treten mit Namen und Code/Einladungslink bei. Kein eigener Spielserver, kein Riot-API-Zugang. PeerJS-Signalisierung und je nach Netzwerk TURN bleiben nötig. Host-Browser geöffnet lassen. Rollen werden über gefilterte Ansichten verteilt; der vertrauenswürdige Host kann technisch interne Daten sehen. Kein Versprechen kryptografischer Blindheit.

## Regeln
10 Spieler (Host optional mitspielend), standardmäßig 3 Partien. 1 oder 2 Imposter **pro Team**, identischer gemeinsam ausgeloster Spezialrollenmix. Private Rollenkarte mit Beschreibung, Zielperson, eigenem Theme. Host wählt Siegerteam, keine KDA. Teamdiskussion, eine geheime Stimme pro Spieler im eigenen Team, keine Stichwahl; bei Gleichstand kein eindeutiger Abgewählter. Kapitäne decken nacheinander auf und bestätigen Sonderaufgaben nach gemeinsamer Diskussion, öffentliche Ja/Nein-Meinungen optional. Punkte werden erst nach kompletter Auflösung gebucht. Rundenauswertung, Archiv, Gesamtrangliste und Korrekturen. Spy (Spion) ersetzt Detective für neue Lobbys; Engineer eigene optionale Ergänzung. Exakte Kiboster-Punktetabelle ist nicht verifiziert; einstellbare Hauswerte. Jester standardmäßig mit Siegbedingung für Aufgabenpunkte.

## Entwickeln und testen
Node.js 22+: `node --test tests/imposter*.test.mjs`, `python tests/imposter-browser.py`, `python tests/imposter-peer-browser.py`. Der erste Browsertest nutzt den lokalen optionalen HTTP-Adapter, der zweite die statische Webseite mit Test-Signalisierung. Echte ICE/TURN-Verbindungen über zehn Internetanschlüsse sind damit nicht nachgewiesen. Lokaler optionaler Testadapter: `node imposter-server/server.mjs`, http://localhost:8787. Private Spielstände niemals nach docs kopieren. Details und historische Entscheidungen in IMPOSTER_UI_DESIGN.md.
