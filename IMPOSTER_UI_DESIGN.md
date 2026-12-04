# League Imposter – HUD V3 / Research and implementation

## Research decisions
- Innersloth official rules and anonymous voting: https://www.innersloth.com/games/among-us/ and https://www.innersloth.com/a-match-made-in-update-16-0-0-emergency-meeting-40/ — separated discussion, ballot and reveal. No role or vote identity in candidate cards. Select first, then confirm. No gameplay scoring changes.
- Innersloth streamer mode: https://www.innersloth.com/bug-bashing-bonanza-update/amp/ — hide lobby code, and extend to private role color, role card, moderator panel and ballot selection. This is a local visual guard, NOT authorization or a substitute for a spectator account. Browser URL and devtools remain outside its guarantee.
- Blood on the Clocktower: https://wiki.bloodontheclocktower.com/Rules_Explanation and https://bloodontheclocktower.com/pages/online-terms-of-use — private and moderator/public information separated. Discord discussion stays external.
- Xbox XAG 114/112/102: https://learn.microsoft.com/en-us/xbox/accessibility/xbox-accessibility-guidelines/114 , https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/112 , https://learn.microsoft.com/en-us/xbox/accessibility/xbox-accessibility-guidelines/102 — contextual phase HUD, predictable menus, labeled teams and statuses, readable text, focus.
- W3C APG tabs https://www.w3.org/WAI/ARIA/apg/patterns/tabs/ — tablist, selected state, tabpanel, arrow/home/end keys; mobile wraps instead of forcing horizontal scroll.
- WCAG https://www.w3.org/TR/wcag/ — focus, contrast and controls. High contrast preference included; no claim of formal WCAG conformance without audit.
- MDN https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Cascading_variables/Using_custom_properties and https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/box-shadow — design tokens, layered edges, physical pressed state; no WebGL required.
- MDN https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/image-rendering — native 64x64 sprites shown at 128/192px with pixelated scaling; no blur on sprite cards.
- MDN https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-motion — OS preference plus local motion toggle.
- OWASP https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html — frontend themes never grant privileges; server remains authoritative.

## Implemented
Private role-dependent full HUD tokens for ten built-in roles and validated custom colors, neutral lobby/public views, persistent role-theme/streamer/motion/contrast preferences, phase-based default view, seven contextual menu areas, responsive desktop/mobile workspace, tactile buttons, status indicators, candidate cards with separate confirmation, reveal panels, sprite archive. Existing game rules unchanged. The nine original sprites remain; Hater/custom placeholder unchanged. New menu and theme module, unit tests and expanded browser tests. No new backend hosting or release.

## Remaining
Formal visual/accessibility audit, full browser test result for this commit, exact original Kiboster Spokesman rules, additional original Hater art, production hosting. Themes use selected semantic colors matching earlier design, not an automatic recoloring of existing assets. UI shadows are CSS 2.5D, not 3D meshes.

Follow-up: shared HUD phase timer and connection status, per-round scoreboard, leader strip, focus/disclosure retention on polling, explicit abstention confirmation, diagnostic browser test output. Browser automation disables phase auto-advance to avoid timing-dependent test failures; game default remains unchanged.

## Matte contrast / scoring update
All role palettes and neutral HUD reduced to matte dark surfaces with restrained accents; readable neutral headings, explicit team/status labels, no large neon glow. Native sprites unchanged. Independent configurable win, loss, task, and voting awards; default Imposter 0/2/3/0, other built-in roles 2/0/2/1. Before each draft, the host may set the special-role pool, individually or together. Base roles stay mandatory. Playing host is always blind, takes one player slot, cannot force close voting before all eligible votes or real automatic deadline. Explicit external moderator option only when not playing.

Follow-up: points also editable in the first lobby, locked after first start; playing host cannot shorten a live voting timer. Vote-close accepts an otherwise stale revision when round/phase/attempt match, avoiding collisions with incoming ballots. External host can still explicitly close early. No claim of production deployment.

## League-first QoL (2026-12-04)
Research: Kiba 03 Nov (https://legends.army/video/kib7s6q8, 00:23:53–01:19:06 summary), Tolkin (https://legends.army/video/tolxq21j, 00:25:06–00:28:23; https://legends.army/video/tolw6hr6, 02:14:47–02:17:25), Dhalucard (https://legends.army/video/dha9b665, 01:05:19–01:10:03), Kiba Hater/Jungle update (https://legends.army/video/kibaey4u). Archived descriptions/transcript summaries, not independently viewed complete footage. Original rule graphics unavailable. Supports website draft, private roles, separate Discord teams, League Draft Pick, fairplay, weighted repeat roles, Hater target, revised Pacifist. Added optional self-assigned unique team lanes, copy roster, private nonblocking role acknowledgement, collapsed match result form, atomic KDA paste, optional Master+ jungle house-rule reminder (not automated rank validation), explicit backend notice, Escape to hide personal role. Existing role scoring unchanged; no Riot API or Discord automation. Public deployment of frontend does not provision server.
