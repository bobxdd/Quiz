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
| Klare Kalibrierungsgrenzen | Keine aggressiven Schätzungen bei starkem Jitter | Unkalibrierter Spieler bleibt im klassischen Modus | Fallback eingebaut |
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
3. Der Host hält maximal acht RTT-Werte der letzten 30 Sekunden, nimmt den Median und erfasst die Median-Schrittänderung. Weniger als drei Werte oder zu starke Schwankungen (>45 ms) gelten nicht als ausreichend kalibriert.
4. FairPlay wird vom Host **zwischen Fragen** ein-/ausgeschaltet. Standard: `fairplayBuzzer:false`.
5. Im optionalen Modus sammelt der Host konkurrierende gültige Buzzer ca. 170 ms. Kandidaten werden anhand ihrer **hostseitigen Empfangszeit** bewertet. Sofern **alle Kandidaten** kalibriert sind, wird je Kandidat höchstens 120 ms (= min(RTT/2,120)) geschätzte Übertragungszeit abgezogen. Sonst gewinnt das früheste hostseitig eintreffende Signal.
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
- `feature/buzzer-safe-network-diagnostics-2026-12-16`

**Bei „mach rückgängig“:** Zuerst klären, ob nur der FairPlay-Schalter deaktiviert werden soll (ohne Codeänderung), oder die gesamten Dateien zurückgesetzt werden sollen. Bei vollständigem Rollback die Änderungen des FairPlay-PR auf `main` durch einen neuen *Revert-Commit* rückgängig machen, anstatt blind `main` zu erzwingen und zwischenzeitliche andere Änderungen zu verlieren.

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
