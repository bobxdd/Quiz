# BrainQuiz – Buzzer-Fairness: Technischer Audit, Risiken und Rollback
Stand: 16.12.2026 · Vorheriger vollständiger Git-Stand: `403be4aaa71af45dbbdfc1041054980fbdd4f025`.

## Wichtige Grenze
Keine browserbasierte Internetarchitektur kann zuverlässig **gleiche menschliche Reaktionsbedingungen, exakte Einweg-Laufzeit, manipulationssichere Klickzeit und 100 % Fehlerfreiheit** garantieren. RTT misst Hin- und Rückweg zusammen; unbekannte Asymmetrie, Jitter, Hardware- und Darstellungsverzögerungen bleiben. Auch ein eigener zentraler Server löst diese grundsätzliche Grenze nicht. Deshalb ist FairPlay **optional und standardmäßig aus**. Der klassische Eintreffbuzzer bleibt als unveränderter Fallback erhalten.

## Erforschte Lösungswege und Abwägungen

| Lösung | Kann helfen bei | Neue Nachteile / Risiken | Umsetzung |
|---|---|---|---|
| Klassischer WebRTC-Hostbuzzer | Niedrige direkte Transportlatenz | Erster Empfang ≠ erster Klick | Bestehender Standard |
| Buzzer vor Ton/UI versenden | Browserseitig verursachte Klickverzögerung | Ton erfolgt geringfügig nach Dispatch | Eingebaut |
| RTT-/Jitter-Messung am Host | Verbindungsdiagnose, Latency-Budget | Misst nicht Einwegzeit, Probes selbst erzeugen wenig Traffic | Eingebaut |
| Hostseitige RTT/2-Kompensation | Benachteiligung durch stabile hohe RTT | Asymmetrie, Manipulation durch Probe-Verzögerung | Optional, begrenzt |
| 170-ms-Sammelfenster | Mehrere eintreffende konkurrierende Buzzer | Jeder Gewinner wird später bekannt; extrem hohe Pingwerte nicht vollständig abgedeckt | Nur optional |
| Klare Kalibrierungsgrenzen | Keine aggressiven Schätzungen bei starkem Jitter | Nur der unkalibrierte Spieler bekommt keine Zeitgutschrift; die anderen behalten sie | Fallback je Spieler |
| Client-Klickzeitstempel | Scheinbar exakte Klickreihenfolge | Zeitstempel im Client frei manipulierbar | Ausgeschlossen |
| NTP/Clock-Sync | Annähernde gemeinsame Uhr | Uhrensynchronisation beseitigt keine Einwegasymmetrie oder Displaylatenz | Bestehende Uhrmessung unangetastet |
| Host-Server-Rewind | Rückwirkend bewertete Eingabe | Zusätzliche Delay- und Cheating-Risiken | Nicht implementiert |
| Künstliche Verzögerung schneller Spieler | Empfangslaufzeiten angleichen | Verschlechtert bewusst deren Erfahrung, weiterhin ungenaue Schätzung | Abgelehnt |
| Simultane vorab geladene Fragen | Unterschiede der Fragenanzeige reduzieren | Vorab geladener Fragetext ist im Client auslesbar; Rendering nicht exakt gleichzeitig | Später, nicht Teil dieses Netzwerkpatches |
| Verteilte verschlüsselte Fragen | Vorzeitiges Auslesen erschweren | Schlüsselzustellung hat wieder Netzwerkdelay | Nicht implementiert |
| Audio-/Videostart synchronisieren | Mediale Chancengleichheit | Audio-Start, Autoplay, Soundgeräte unterscheiden sich | Kein risikofreier Drop-in |
| Eigener zuverlässiger Buzzer-DataChannel | Trennung großer Medienpakete | Gemeinsam genutzte SCTP-Verbindung, HOL-Blocking möglich | Vorerst nicht, erst Messung |
| Unzuverlässiger schneller Kanal | Ggf. weniger Retransmission | Verlorene echte Buzzer und kompliziertes Replay | Bewusst abgelehnt |
| WebRTC getStats RTT | Zusätzliche Transparenz | Auflösung/Unterstützung unterschiedlich, ICE-RTT nicht identisch mit Buzzerpfad | Für spätere Diagnose |
| TURN Relay | Verbindet schwierige NATs | Zusätzlicher Hop, Kosten, Betrieb, höhere RTT möglich | Bestehende optionale Einstellung erhalten |
| Zentraler WebSocket-Spielserver | Unabhängig vom Host-JavaScript, einheitliche Autorität | Infrastruktur, Migration, Pinggefälle bleibt | Für diese Änderung zu riskant |
| Hybrid-WebSocket-Buzzer + P2P-Quiz | Zentraler Schiedsrichter | Doppelte Wahrheit, Zustandskonflikte, weitere Ausfälle | Bewusst abgelehnt |
| Hardware-Buzzer im selben LAN | Sehr viel weniger Internet-Unterschiede | Gerätebedarf, nicht für entfernte Spieler | Nur für Vor-Ort-Events |
| Gleichstandsfenster / erneutes Buzzern | Umgang mit Unsicherheit | Verändert Spielregeln und Host-UI | Nicht automatisch eingeführt |

## Eingebaute technische Entscheidung
1. Die Buzzer-Anfrage wird vor dem lokalen Buzzer-Sound an den Host gesendet.
2. Host sendet bei aktiver Verbindung etwa alle 4 Sekunden einen kleinen Probe-Request; Gäste antworten unmittelbar. Zeit wird **nur** mit `performance.now()` des Hosts gemessen.
3. Der Host hält maximal acht RTT-Werte der letzten 30 Sekunden, nimmt den Median und erfasst sowohl die Median-Schrittänderung als auch die volle Messwertspanne. Weniger als drei Werte, Schwankung >45 ms oder Spannweite >90 ms gelten nicht als ausreichend kalibriert.
4. FairPlay wird vom Host **ausschließlich vor dem Spielstart in der Host-Lobby** ein-/ausgeschaltet. Nach „Spiel starten“ ist die Wahl im Backend dauerhaft gesperrt. Standard: `fairplayBuzzer:false`.
5. Im optionalen Modus sammelt der Host konkurrierende gültige Buzzer ca. 170 ms. Kandidaten werden anhand ihrer **hostseitigen Empfangszeit** bewertet. Bei jedem **einzeln kalibrierten Kandidaten** wird höchstens 120 ms (= min(RTT/2,120)) geschätzte Übertragungszeit abgezogen. Nicht kalibrierte Kandidaten erhalten 0 ms Zeitgutschrift, ohne die Korrektur der anderen zu deaktivieren.
6. Bei exakt gleichen rechnerischen Ergebnissen wird deterministisch zuerst die frühere Host-Ankunft ausgewählt. Keine unglaubwürdige Mikrosendengenauigkeit.
7. Eingehende Buzzer müssen weiterhin den aktuellen Runden-/Freigabe-/Zeitregeln entsprechen. Client-Klickzeitstempel werden **nicht** akzeptiert. Weder Punktwertung noch Buzzer-Sperren werden umgeschrieben.
8. Nach Buzzer-Reset wird eine noch nicht abgeschlossene FairPlay-Sammlung verworfen. Ein Fragewechsel verwirft veraltete Sammlungen. Der klassische Modus benutzt den alten Buzzerpfad.
9. Die UI zeigt nur passive RTT-Diagnose und warnt ausdrücklich vor der Unsicherheit. Keine Adressen, Secrets oder einzelnen Signalisierungsdetails werden offengelegt.

## Noch bestehende Risiken (bewusst nicht als gelöst bezeichnen)
- **Manipulation:** Ein Client könnte Probe-Antworten absichtlich verzögern. Der Host kann die RTT selbst messen, aber nicht zwischen Netzwerklaufzeit und böswilligem Warten unterscheiden. Ein Limit reduziert nur das Ausmaß.
- **Richtungsasymmetrie:** RTT/2 muss nicht der Strecke Gast→Host entsprechen. Auch stabile Kalibrierung kann somit unfair sein.
- **Verdeckte Verzögerung:** Display-Renderzeit, Browser-Hintergrunddrosselung, Eingabegeräte und Audioausgabe sind nicht gleich.
- **Unkalibrierte Teilnehmer:** Früh nach Verbindungsaufbau oder nach Störungen wird konservativ auf die bisherige Eintreffentscheidung zurückgegriffen.
- **Buzzerdeadline:** Ein vor der Frist ausgelöster, aber erst nach der Frist beim Host ankommender Buzzer wird weiterhin abgewiesen. Eine Fristverlängerung wäre manipulierbar und benötigt eigene Spielregel.
- **Überlastung/Tabwechsel:** Bei blockierter Host-JavaScript-Ausführung kann das Sammelfenster länger dauern als 170 ms.
- **Ausfall/Reconnect:** In-Flight-Buzzer während eines Absturzes können nicht garantiert wiederhergestellt werden. Nach einem Reset bleibt die Frage offen.
- **Sehr hohe RTT:** Das Fenster und die Gutschrift sind endlich; Verbindungen mit >240 ms RTT können weiterhin deutlich schlechter sein.
- **Verbindungsstatus:** Die Diagnose wird als Näherungswert geführt; Zeitmesswerte sind keine beweissicheren Wettkampfdaten.
- **Empirische Bestätigung:** Simulierte Tests reichen nicht; reale Verbindungen mit zwei bis zehn Geräten, WLAN, Mobilfunk, CGNAT und TURN müssen geprüft werden.

## Vorhandene separate Sicherung / Rückgängig
Die vollständige vorherige **Git-Version** liegt unverändert auf:
- `backup/brainquiz-vor-buzzer-optimierung-2026-12-16`
- Commit SHA `403be4aaa71af45dbbdfc1041054980fbdd4f025`

Der neue Code befindet sich separat auf:
- Historische Entwicklung: `feature/buzzer-safe-network-diagnostics-2026-12-16`
- Aktueller Audit/Hotfix: `fix/fairplay-lobby-only-and-hardening-2026-12-16`

**Bei „mach rückgängig“:** Auf Wunsch entweder den klassischen Buzzer beim **nächsten neuen Quiz vor Spielstart in der Host-Lobby** wählen, oder die gesamten Codeänderungen per Revert zurücksetzen. Bei vollständigem Rollback die Änderungen des FairPlay-PR auf `main` durch einen neuen *Revert-Commit* rückgängig machen, anstatt blind `main` zu erzwingen und zwischenzeitliche andere Änderungen zu verlieren.

Die Sicherung enthält alle Git-getrackten Quelldateien und öffentlichen Assets. **Lokale Host-Sitzungen, private Quizdateien in Browser-localStorage/IndexedDB und externe TURN-Secrets sind kein Teil von GitHub und werden durch diese Sicherung nicht erfasst.** Für private Spieldaten zusätzlich Quiz-Export aus der Host-UI verwenden.

## Tests und Veröffentlichung
- `npm run check:syntax`
- `npm test` inklusive `tests/buzzer-fairplay.test.mjs` und zusätzlicher PeerJS-Integrationstests
- GitHub Actions Chromium/Firefox/WebKit-Browserchecks
- manuelle Mehrgeräte- und Lasttests (nicht durch Simulator ersetzbar)
- PR vor Merge prüfen; FairPlay zunächst nicht als Standard aktivieren

## Primärquellen
- RFC 5905 – NTPv4, Offset und Round-Trip-Delay: https://www.rfc-editor.org/rfc/rfc5905
- RFC 8831 – WebRTC Data Channels, Zuverlässigkeit und SCTP: https://www.rfc-editor.org/rfc/rfc8831
- RFC 8260 – SCTP Message Interleaving: https://www.rfc-editor.org/rfc/rfc8260
- W3C WebRTC Stats: https://www.w3.org/TR/webrtc-stats/
- MDN RTCPeerConnection.getStats: https://developer.mozilla.org/en-US/docs/Web/API/RTCPeerConnection/getStats
- MDN Page Visibility: https://developer.mozilla.org/en-US/docs/Web/API/Page_Visibility_API
- MDN performance.now: https://developer.mozilla.org/en-US/docs/Web/API/Performance/now
- Unity Multiplayer, Dealing with Latency: https://github.com/Unity-Technologies/com.unity.multiplayer.docs/blob/main/docs/learn/dealing-with-latency.md
- WPI 2026, Adaptive Time Delay and Fairness: https://web.cs.wpi.edu/~claypool/papers/adaptive-fdg-26/
- PeerJS FAQ: https://peerjs.com/client/faq
- Cloudflare Durable Objects WebSockets: https://developers.cloudflare.com/durable-objects/best-practices/websockets/

## Zweite Prüfung vom 16.12.2026: Gegengeprüfte Widersprüche und behobene Bugs

**Zweites vollständiges Git-Backup vor der Härtung:**
`backup/brainquiz-vor-fairplay-hardening-2026-12-16` @ `7900745bfbf747dcbe642e39422369d31207c810`.
Das erste Backup @ `403be4aaa71af45dbbdfc1041054980fbdd4f025` bleibt ebenfalls erhalten.

- **Widerspruch „fair einstellen, aber 100 % garantieren“:** Formal nicht garantierbar. RFC 5905, PeerJS/WebRTC, W3C-Stats und aktuelle Forschungen zu Netzwerksynchronisation stimmen überein, dass RTT/2 die unbekannte Einweg-Asymmetrie nicht beseitigt. Die Wahl bleibt optional; der Modus ist ein *Best-Effort*-Ausgleich.
- **Widerspruch „einmal vor dem Spiel“ versus bisherigen Moduswechsel zwischen Fragen:** Backend setzt bei erstem Spielstart eine nicht erneut aktivierbare `fairplayChoiceLocked`-Markierung, auch wenn der Spielstatus später zurückgesetzt wird. UI-Schalter wird nur in der Host-Lobby vor dem Start angezeigt, **nicht** in den allgemeinen Einstellungen oder während des Spiels.
- **Gültiger Buzzer vor Pause / Deadline:** Bisherige nachträgliche `canBuzz()`-Prüfung konnte einen rechtzeitig eingegangenen Buzzer rückwirkend ablehnen, wenn der Host während der 170-ms-Entscheidung pausierte. Die Berechtigung wird beim Empfang geprüft und vor der Auswertung nur hinsichtlich weiterhin gültiger Identität, Teamzugehörigkeit und expliziter Sperre erneut geprüft. Bei Rückkehr zum Brett oder Fragewechsel erfolgt keine nachträgliche Wertung.
- **Verspätete setTimeout-Ausführung:** Wenn der Host-Hauptthread blockierte, konnte ein Buzzer nach Ablauf der 170 ms noch in dieselbe Sammlung gelangen. Jetzt wird beim Eingang des nächsten Signals die monotone Zeit gegen die festgehaltene Fensteröffnung verglichen und die alte Sammlung sofort beendet.
- **Verdeckte RTT-Spitzen:** Ein Median aufeinanderfolgender Schwankungen allein kann einen einzelnen großen Ausreißer verdecken. Neben der bisherigen Schwelle prüft die Kalibrierung deshalb die vollständige RTT-Spannweite. Extrem sprunghafte WLAN-/Mobilfunkverbindungen fallen konservativ auf das Eintreffprinzip zurück.
- **Doppelte RTT-Quelle:** Der vorherige Client-Pingbericht wurde vom Host zwar nicht für Gewinner genutzt, aber unnötig angenommen und angezeigt. Dies war widersprüchlich zur Host-Autorität und erzeugte zusätzliche Angriffs-/CPU-Fläche. Das Live-Protokoll verwendet jetzt ausschließlich hostseitig gemessene RTT; die separate ältere reine Utility-Datei bleibt für Regression/Kompatibilität im Repository.
- **Unbekannte ICE-Route:** Über `RTCPeerConnection.getStats()` wird ausschließlich die *ausgewählte* Candidate-Pair-ID genutzt und daraus nur `direkt`, `TURN-Relay` oder `unbekannt` abgeleitet. Remote-IP, Host-IP, Adressen, ICE-URLs, private Identifikatoren oder komplette Stats werden nicht in die UI übernommen. Fehlende Browserunterstützung bleibt `unbekannt`, kein Spielfehler.
- **Stark unterschiedliche RTT:** Ausgleich bleibt **maximal 120 ms**, Fenster 170 ms. Für Teilnehmer mit deutlich über 240 ms RTT bleibt der Nachteil teilweise erhalten; die Host-Diagnose weist darauf hin. Ein höheres Limit wäre keine risikofreie Verbesserung, weil dann vermeintlich schlechte Verbindungen einen größeren Bonus erhalten.
- **Verbindungsabbruch und Reset:** Der Host verwirft ausstehende Sammlungen bei Buzzer-Reset, Raum-Reset, Transport-Neustart und Shutdown. Berechtigungen entfernter Spieler werden bei endgültiger Wertung nochmals geprüft.
- **Gäste und Spielregeln:** Die Gast-Lobby sieht den vor Spielbeginn gewählten Modus; der Buzzerscreen unterscheidet klassische Host-Ankunft und begrenzte FairPlay-Kompensation.
- **Verschiedene Verbindungen:** Die automatisierten synthetischen RTT-Profile prüfen LAN, WLAN, höhere Mobilfunk-RTT und TURN-ähnliche Relays, zusätzlich zu dynamischem Jitter, Ausreißern, Paketproblemen, fehlender Kalibrierung und 10 parallelen Gästen. Dies ist **kein echter WAN-/CGNAT-/TURN-Hardwaretest**.

### Ergänzende, separat gegengeprüfte Primär- und Forschungsliteratur
- W3C WebRTC Stats (aktuelle Spezifikation, selectedCandidatePairId): https://www.w3.org/TR/webrtc-stats/
- MDN ICE Candidate Pair/Stats: https://developer.mozilla.org/en-US/docs/Web/API/RTCIceCandidatePairStats
- MDN timer throttling und Tab Visibility: https://developer.mozilla.org/en-US/docs/Web/API/Page_Visibility_API
- RFC 5905 (NTP, RTT und Zeitabweichungen): https://www.rfc-editor.org/rfc/rfc5905
- PeerJS FAQ (Signaling, direkte WebRTC-Verbindungen, TURN): https://peerjs.com/client/faq
- WPI FDG 2026 Adaptive Time Delay (Fairness gegen zusätzliche Verzögerungen): https://web.cs.wpi.edu/~claypool/papers/adaptive-fdg-26/
- Studie zu asymmetrischer RTT und systematischem Zeitfehler: https://pmc.ncbi.nlm.nih.gov/articles/PMC9017020/
- MDN zu großen DataChannel-Nachrichten und HOL-Blocking: https://developer.mozilla.org/en-US/docs/Web/API/WebRTC_API/Using_data_channels

### Veröffentlichung und Rollback
Die `main`-Version muss nach einem grünen Pull-Request-Test durch die vorhandene GitHub-Pages-Pipeline veröffentlicht werden. Der frühere Hauptstand bleibt als unveränderter Git-Branch gespeichert; zum vollständigen Rückgängigwerden nur die betreffenden Commit(s) rückgängig machen, **nicht blind main zurücksetzen**. Browser-localStorage, IndexedDB und externe TURN-Server sind nicht Bestandteil des Git-Backups; diese gesondert sichern.

## Dritter Audit vom 16.12.2026: Netzwerk-/FairPlay-Korrekturen

**Unveränderter Git-Ausgangsstand vor dieser dritten Revision:**
`backup/brainquiz-vor-drittem-fairplay-audit-2026-12-16` @ `afe30da1b912682aab37046268938ae81b827b4a`.

**Neu entdeckte, reproduzierbar behebbare Probleme:**
- **Kritisch: globale Sabotage durch fehlende RTT-Messung:** Im ersten FairPlay-Algorithmus schaltete `sorted.some(e=>!calibratedLatency(e.latency))` die RTT-Kompensation für **alle** aus, sobald **eine einzige Person** nicht ausreichend kalibriert war. Ein Spieler mit niedrigem Ping konnte das mittels Verzögerung/Unterdrückung eigener RTT-Antworten absichtlich auslösen. Neuer Algorithmus bewertet pro Kandidat separat und gibt unkalibrierten Kandidaten **0 ms** statt alle Spieler auf die Host-Eingangsreihenfolge zurückzuwerfen. Einschränkung: Unkalibrierte Personen mit tatsächlich hohem Ping sind weiterhin benachteiligt.
- **Mittel: zufällige UID beeinflusste Zeitgleichstand:** Die alte Sortierung benutzte bei identischer hostseitiger Zeit als Tie-Breaker `uid.localeCompare` – alphabetische Spieler-IDs sind ein unnötiger Vorteil. Nun bleibt die tatsächliche Empfangs-Reihenfolge über die nach ES2019 garantierte stabile `Array.sort` erhalten. Bei physikalisch ununterscheidbar knappen Klicks kann trotzdem keine gerechte eindeutige Rangfolge bewiesen werden.
- **Zusatz: veraltete RTT-Probeprofile:** Wenn ein Gast absichtlich keine Probeantworten mehr schickt, konnten bereits gesammelte Werte noch bis zu 30 Sekunden gültig bleiben. Jetzt muss die letzte erfolgreiche Host-RTT-Probe höchstens 12 Sekunden alt sein. Bei Paketverlust kann dadurch eine echte Hoch-Ping-Verbindung zeitweise ohne Gutschrift bleiben; das ist ein bewusster Sicherheit-Kompromiss.
- **Mittel: Probe-Timer-Leck bei Transport-Neustart:** PeerJS kann `close`-Callbacks bei erzwungenem Restart auslassen. Nun löscht `restartHostTransport` RTT-Intervalle und Initialtimer explizit und verwirft die ausstehende Messung.
- **Kritisch: Host-Phase nach Abbau eines verspäteten Batches:** Die Prüfung auf ein offenes Sammelfenster darf nach dessen sofortiger Beendigung nicht versehentlich einen nun verbindlich ermittelten Buzzer überspringen. Auch direktes `setState({phase:'finished',current:null})` bricht jetzt bei einem offenen, nicht bewerteten Buzzer ausdrücklich ab. Regressionstest mit überfälligem Timer und direktem Spielabschluss hinzugefügt.
- **Mittel: Host-UI konnte bei gedrosseltem Timeout blockieren:** Ein 170-ms-`setTimeout` kann im Hintergrund-Tab länger warten als vorgesehen. `_assertFairBuzzSettled` beendet bei neuer Host-Aktion einen überfälligen Batch sofort auf Basis der **monotonen** Host-Uhr, damit der Host nicht auf einen gedrosselten Timer angewiesen ist. Dies kann einen bereits eingegangenen Buzzer nicht beschleunigt beim Host empfangen lassen.
- **Diagnose: unabhängige WebRTC-Kandidatenpaar-RTT:** Der Host kann zusätzlich `RTCIceCandidatePairStats.currentRoundTripTime` der **tatsächlich ausgewählten Verbindung** auslesen. Das Ergebnis wird getrennt von den application-level Pings angezeigt und niemals zur Buzzerwertung benutzt, weil ICE-Messungen optional, zeitlich versetzt und nicht identisch mit tatsächlichen Klickpaket-Laufzeiten sein können.
- **CI/Deployment: fehlende Asset-Checks:** Die bisherige Pages-Pipeline verglich `peer-client.mjs`, aber nicht die zwei neu hinzugekommenen FairPlay-Module und Lobby-Module mit GitHub Pages. Diese gehören nun zu den bytegenauen Live-Checks. Browserregeln des Host-Lobby-Schalters werden zusätzlich in Firefox und WebKit geprüft.

**Risiken, die ausdrücklich bleiben:**
- RTT/2 kann die Richtung und damit echte Klickzeit nicht exakt rekonstruieren.
- Manipulierbare Clients können Probe-Antworten künstlich verzögern. Maximalgutschrift und konservatives Fallback sind nur Schadensbegrenzung, keine mathematische Manipulationssicherheit.
- Sender-/Host-CPU, Browser-Visibility, mobile Energiesparfunktionen, ICE-Neuwahl, Paketverlust und NAT/TURN können Messungen und Signale verzögern.
- Realistische WAN-, Mobilfunk-, WLAN- und TURN-Messungen mit mehreren physisch unabhängigen Geräten sind nicht identisch mit Mock-/synthetischen Tests. Nicht als vollständig abgeschlossen behaupten.
- Bei unkalibriertem Gast ohne verlässliche RTT gilt 0 ms Gutschrift. Dies ist absichtlich konservativ und **kein fairer vollständiger Ausgleich**.
- Die 170-ms-Entscheidungsverzögerung betrifft alle FairPlay-Buzzer, nicht den klassischen Modus.

**Zusätzliche Primärquellen (gegengeprüft):**
- W3C WebRTC Stats Candidate Pair/Transport: https://www.w3.org/TR/2026/CRD-webrtc-stats-20261210/
- MDN `getStats()`: https://developer.mozilla.org/en-US/docs/Web/API/RTCPeerConnection/getStats
- MDN `RTCIceCandidatePairStats.currentRoundTripTime`: https://developer.mozilla.org/en-US/docs/Web/API/RTCIceCandidatePairStats/currentRoundTripTime
- RFC 8831 zu DataChannel/SCTP-Head-of-Line-Blocking: https://www.rfc-editor.org/rfc/rfc8831
- RFC 8260 zu SCTP Message Interleaving: https://www.rfc-editor.org/rfc/rfc8260
- MDN zur Drosselung von `setTimeout` im Hintergrund: https://developer.mozilla.org/en-US/docs/Web/API/Window/setTimeout
- MDN zu stabiler JS-Sortierung: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/sort
