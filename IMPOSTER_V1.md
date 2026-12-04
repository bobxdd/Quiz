# League Imposter V1 – Entwicklungsstand

Separate third mode in docs/imposter.html. Existing games retain their existing code except navigation links.

## Start
Node.js 22+; no npm dependencies. From repository root: `node imposter-server/server.mjs`, open http://localhost:8787 on the same machine. For another device or GitHub Pages deploy the server behind HTTPS and configure IMPOSTER_ORIGIN=https://bobxdd.github.io, PORT and IMPOSTER_DATA pointing to persistent private storage. Enter server URL on the Imposter landing page. GitHub Pages cannot run the server. No Supabase project was available; this implementation uses a single-process Node server, opaque random player tokens and per-request filtered views instead. Do not expose the data directory. Back up the room JSON. Do not scale multiple workers against this file store.

## Rules and limits
Ten players, optional non-playing host, 1–20 rounds. One Imposter, at least one Crewmate, up to three distinct special roles per team. Imposter frequency weighted by history; other special roles random. Match/goal/vote default 2/2/1. First vote counts for personal vote bonus; runoff decides elimination. No self-votes. No-vote or second tie means no elimination. Zero team kills means no Pacifist bonus. Engineer optional original role: most assists, ties allowed. Spokesman disabled pending definition. Match KDA manually entered. Timers auto-close discussion and voting by default; host can opt out, pause or close manually. No Riot API integration.
 
## Test
`node --test tests/imposter.test.mjs`. Real remote browser/HTTPS/persistence/10-device testing and security review still required before production. Frontend is dark sci-fi with original 64px sprites; visual polish is still iterative. No live backend provisioned. 

## Pixel assets
The original nine 64×64 PNGs are committed in `docs/imposter-assets/`. Cards automatically display them with pixelated scaling. Hater has no original sprite and uses a placeholder. The UI remains usable without them. Never put the server data directory in docs.

## Erweiterungen
Pause/Fortsetzen (mit Restzeit), Draft-/Reveal-Zurück, Enthaltung, Host-Revisionen, Aktionsprotokoll, archivierte ausgeschiedene Spieler, Zuschauer mit eingeschränkter Sicht, Präsenzanzeige, Spezialrollen-Gewichte und einstellbare Timer. Rollen bleiben nach einem Scan bekannt; ein Reveal-Zurück kann bereits gesehenes Wissen nicht löschen. Polling alle zwei Sekunden, keine framegenaue Live-Synchronisation. Zuschauer erhalten keine eigenen Rollen oder Abstimmungsrechte. Die Spielregeln bleiben nach Lobbyerstellung unverändert.

## Eigene Rollen und Historie
Bis zu 12 eigene Rollen aus bestehenden Zieltypen, Matchzielen, optionalem Scan, einfachem/doppeltem Stimmgewicht und eigener Farbe. Eine Instanz pro Team, nur aus aktivierten Rollen. Eigene Rollen können individuelle Punkte und Auslosungsgewichte erhalten. Session-Statistik und JSON-Export im Finale. Alte Runden bleiben auch bei Ersatzspielern erhalten. Die serverseitige Persistenz wird vor Veröffentlichung eines neuen Zustands atomar ersetzt. Alle Client-Aktionen tragen Runde, Versuch und Phase zum Schutz vor verspäteten Anfragen.

## Pixelgrafiken und Onlineprüfung
Neun originale 64×64-Rollen-PNGs (24 sichtbare Farben und Transparenz) sind jetzt verlustfrei als Indexed-PNGs eingecheckt. Karten, Auflösung und Galerie verwenden pixelgenaues Upscaling. Hater und eigene Rollen haben einen neutralen Platzhalter. Zusätzlich: optional sichtbarer externer Moderator (niemals bei mitspielendem Host), automatische Timer-Phasen, KDA-Konsistenzprüfung, eigene Punkte/Chancen und ein HTTP-Integrationstest mit zehn getrennten Tokens und Serverneustart. Die früheren Hinweise zur nicht integrierten Grafik sind damit überholt.

## Browser-QA
Separate Browserprüfung mit zehn unabhängigen Browserkontexten, Host, Reload, Rückkehr zur Startseite, Wiederverbinden, Voting, Reveal und Punktebuchung. Audioeffekte sind freiwillig (Web Audio, per Klick freigegeben). Eingabeformulare behalten bei Präsenzupdates ihre Werte. Keine öffentliche Online-Instanz ohne Deployment.
