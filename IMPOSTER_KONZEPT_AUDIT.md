# Abgleich League-Imposter-Konzept / Implementierung

Basis: ursprünglicher 864-zeiliger Konzepttext vom 4.12.2026. Dieser Audit unterscheidet implementierten Code, technische Tests und nicht vorhandene Infrastruktur. Eine vorhandene Funktion ist nicht automatisch produktionsreif.

| Konzeptbereich | Umsetzung | Einschränkung |
|---|---|---|
| Separater dritter Modus | Navigation in beiden bisherigen Modi, eigene HTML/CSS/JS-Dateien, Cache | Nur Entwicklungsbranch bis Abnahme |
| Lobby, 10 Spieler, optionaler Host | Server, Join-Code, Einladungslink, Anwesenheit, Kick, Wiederverbinden | Keine öffentliche Serverinstanz |
| Teamwahl | Captain-Auslosung, abwechselnder Draft, Undo, manuell, zufällig | Kein MMR-Balancing |
| Rollen | 1 Imposter/Team, mindestens 1 Crewmate, maximal 3 verschiedene Spezialrollen, gewichtete Verteilung über Runden | Original-Spokesman nicht verifiziert/deaktiviert |
| Spezialrollen | Crewmate, Imposter, Jester, Detective, Bodyguard, Lawyer, Mayor, Pacifist, Hater, optionaler Engineer | Mechaniken und Punkte sind unser Regelvorschlag, nicht originalverifiziert |
| Role Studio | Aktivierung, Punkte, Auslosungsgewichte, eigene Rollen mit kombinierbaren Zielen, Farben, Scan, Stimmen | Eingebaute Rollen besitzen feste Mechaniken; neue Fähigkeitstypen brauchen Code |
| Geheimhaltung | Bearer-Identität, serverseitige Zuordnung, individuelle Projektion, kein globaler Geheimzustand im Browser | Hostingbetreiber hat administrativen Zugriff, externe Sicherheitsprüfung ausstehend |
| Host | Mitspielender Blind-Host; optionaler externer Moderator; Zugriffe serverseitig getrennt | Keine Hostübertragung |
| Match | Private 5v5; manuelles KDA/Sieger-Ergebnis, Konsistenzprüfung | Keine Riot-API/Import aus Screenshot |
| Diskussion | Timer, Pause/Fortsetzen, manuelle oder automatische Phasen | Discord bleibt außerhalb |
| Votes | Teambezogen, keine Selbstwahl, Enthaltung, einmalige Stimme, Mayor/Custom-Gewicht | Kein individuelles öffentliches Stimmprotokoll |
| Gleichstand | Stichwahl für betroffene Teams, bei erneutem Gleichstand keine Abwahl | Eigener erster Vote zählt für persönlichen Bonus |
| Auflösung | Beide Teams geschlossen, schrittweise Aufdeckung, zurückgehen, Sprite-Karten | Synchronisierung per 2-s-Polling, nicht framegenau |
| Punkte | Standard 2/2/1, alle definierten Rollenbedingungen, Historie, Doppeltbuchung gesperrt, Korrekturen | Balancing gegen reale Partien noch offen |
| Sonderfälle | Reconnect, Pause, Remake ohne Punkte, Ersatz zwischen Runden, archivierte Spieler, verspätete Anfragen, Punkte-Undo/Redo, Null-Teamkills-Regel | Browserwechsel ohne gespeichertes Token nicht automatisch wiederherstellbar |
| Ranking | Individuelle Punkte, geteilte Platzierungen, Session-Historie, Rollenerfolgsquote, Punkteschnitt, JSON-Export | Keine übergreifende Langzeitstatistik über mehrere Lobbys |
| Darstellung | Dark Sci-Fi, neun originale 64×64-Sprites, Rollenfarben, Reveal, optionale Soundeffekte | Hater und eigene Rollen noch ohne individuelle Sprites |
| Zuschauer | Separater Zuschauerbeitritt, kein Vote/keine Rolle, öffentliche Reveal-Ansicht | Keine eigene Broadcast-Szene |
| Speicherung | Atomare private JSON-Datei, serverseitige Regeln, Session nach Neustart | Einzelprozess, keine Supabase-/Cloud-Instanz |
| Tests | Engine, HTTP mit Restart/10 Tokens, Playwright mit 10 Kontexten, bestehende Regression-CI | Ergebnisse jeweils anhand GitHub Actions prüfen, nicht aus Testdateien ableiten |
| V2/V3 | Komfortfunktionen teilweise umgesetzt | Screenshot-OCR, Riot-Tournament-API, Discord-Integration, Event-Management, Langzeitstatistik und professionelles Balancing nicht vollständig implementiert |

## Entscheidungen
- Node-Server statt Supabase, da kein Supabase-Projekt im verbundenen Konto verfügbar ist. Keine neue kostenpflichtige Infrastruktur angelegt.
- Timer standardmäßig automatisch, mit Opt-out; Match-Sieger und KDA werden manuell erfasst.
- Engineer: meiste Assists, optional. Bei Pacifist mit null Teamkills kein Zielbonus. Stichwahl entscheidet Abwahl, erste Wahl den persönlichen Bonus.
- Alte Quizmodi bleiben unverändert bis auf Navigation und statischen Shell-Cache.
- Keine öffentliche Veröffentlichung ohne getesteten Server und Hosting-Konfiguration.

## HUD V3
Siehe [Design und Recherche](IMPOSTER_UI_DESIGN.md): private rollenabhängige HUD-Themes, Streamer-Sichtschutz, getrennte Menüs, physische Buttons, Auswahl/Bestätigung beim Voting, responsive Darstellung und Anzeigeoptionen. Kein Wechsel der Spielregeln. Tests separat prüfen.
