// Offline-capable static shell only. Quiz data, WebRTC messages, private URLs and
// unrecognized same-origin assets MUST NOT enter the service-worker Cache Storage.
const NAME='brainquiz-shell-3.7.1-image-drop-map-distance-soundquiz-fast-cover-sfx-buzzer-reveal-rtc-audit-answer-tabs-qol-audit-phases-1to5-live-release-team-emoji-imposter-two-boards-team-turns-fullscreen-reveal-rewind-rtc-recovery-turn-probe-final-six-team-score-sfx-host-emoji-category-peerjs-default-ice-lobby-join-map-pins-timed-answers-team-review-20261119-host-only-selection-indexeddb-quiz-library-20261120-live-playtest-answer-input-team-draw-emoji-sort-projector-jokers-20261125-toolbar-quiz-oral-jokers-question-order-366-team-challenges-host-reveal-367-3.6.9-balance-base-points-elimination-v17-final12-sequential-private-v3-imposter-v14-audit-spy-peer-final-order-estimate-v2-splash40-video1-meme6-rift-world-capitals-map-reference-elimination-editor-v17-fairplay-optin-20261216-lobby-audit-20261216-third-rtthardening-tables-11';
const ASSETS=['./spielesammlung.html','./tables.mjs','./table-rules.mjs','./wuerfelbecher.html','./dice-cup.mjs','./table-sounds.mjs','./dice-physics.mjs','./cannon-0.6.2.mjs','./table-art.mjs','./table-mascots.mjs','./table-cloaks.webp','./table-camp.mjs','./table-camp.webp','./table-motion.mjs','./table-realms.mjs','./board-vale.webp','./board-frost.webp','./board-blossom.webp','./chess-engine.mjs','./tables.css','./imposter.html','./imposter.mjs','./imposter-ui.mjs','./imposter-engine.mjs','./imposter-room.mjs','./imposter-peer.mjs','./imposter-rules.mjs','./imposter.css','./imposter-assets/imposter.png','./imposter-assets/crewmate.png','./imposter-assets/detective.png','./imposter-assets/bodyguard.png','./imposter-assets/jester.png','./imposter-assets/lawyer.png','./imposter-assets/mayor.png','./imposter-assets/pacifist.png','./imposter-assets/engineer.png','./elimination-media.mjs','./elimination-ledger.mjs','./elimination-effects.mjs','./elimination-editor.html','./elimination.css','./elimination-editor.mjs','./elimination-library.mjs','./elimination.html','./elimination-app.mjs','./elimination-rules.mjs','./elimination-net.mjs','./','./index.html','./projector.html','./projector.mjs','./style.css','./pixel-theme.css','./characters.css','./actor-motion.css','./map-dagger-animation.css','./session-ui.css','./map-ui.css','./lobby-ui.css','./host-flow.css','./editor-categories.css','./editor-31.css','./board-workspace.css','./category-model.mjs','./editor-workflows.mjs','./pixel-constellation.png','./pixel-corner.png','./app.mjs','./answer-view.mjs','./score-ledger.mjs','./backup-store.mjs','./final-results.mjs','./sound-effects.mjs','./core.mjs','./joker-system.mjs','./meme-round.mjs','./team-emoji.mjs','./emoji-catalog.json','./question-flow.mjs','./question-mode.mjs','./layout.mjs','./studio-model.mjs','./studio-editor.mjs','./image-drop.mjs','./board-workspace.mjs','./answer-review.mjs','./history-model.mjs','./peer-client.mjs','./buzzer-network-health.mjs','./buzzer-fairplay.mjs','./round-rules.mjs','./lobby-model.mjs','./lobby-view.mjs','./icon.svg','./characters/rogue.webp','./characters/blades.webp','./characters/mage.webp','./characters/druid.webp','./map-tools.mjs','./map-viewport.mjs','./map-dagger-animation.mjs','./world-map.svg','./summoners-rift.webp','./dagger-pin.svg','./manifest.webmanifest'];
const SCOPE=new URL(self.registration.scope);
const ALLOWED_PATHS=new Set(ASSETS.map(path=>new URL(path,SCOPE).pathname));
self.addEventListener('install',event=>event.waitUntil(caches.open(NAME).then(cache=>cache.addAll(ASSETS.map(path=>new Request(new URL(path,SCOPE),{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('brainquiz-shell-')&&k!==NAME).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET')return;
 const url=new URL(event.request.url);
 if(url.origin!==SCOPE.origin||!ALLOWED_PATHS.has(url.pathname))return;
 // Strip query parameters (e.g. ?room=...) from the cache key for our public landing page.
 // Never cache non-whitelisted pages, quiz URLs, room API calls or network data.
 const isIndex=url.pathname===SCOPE.pathname||url.pathname===new URL('./index.html',SCOPE).pathname;
 const isProjector=url.pathname===new URL('./projector.html',SCOPE).pathname;
 const isElimination=url.pathname===new URL('./elimination.html',SCOPE).pathname;
 const isEliminationEditor=url.pathname===new URL('./elimination-editor.html',SCOPE).pathname;
 const key=isIndex?new URL('./index.html',SCOPE).href:isProjector?new URL('./projector.html',SCOPE).href:isElimination?new URL('./elimination.html',SCOPE).href:isEliminationEditor?new URL('./elimination-editor.html',SCOPE).href:new URL(url.pathname,SCOPE).href;
 event.respondWith(fetch(event.request,{cache:'no-cache'}).then(response=>{
  if(response.ok&&response.type==='basic'){
   const copy=response.clone();caches.open(NAME).then(cache=>cache.put(key,copy));
  }
  return response;
 }).catch(()=>caches.match(key)));
});
