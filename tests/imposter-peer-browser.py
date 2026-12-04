"""Static website path with test-only signaling; no HTTP game API."""
import functools, http.server, threading
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
ROOT=Path(__file__).resolve().parents[1]
class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(ROOT/'docs')))
threading.Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}/imposter.html?server=peer'
try:
    with sync_playwright() as pw:
        browser=pw.chromium.launch(headless=True,args=['--no-sandbox'])
        context=browser.new_context(viewport={'width':1100,'height':800})
        context.add_init_script(path=ROOT/'tests/mock-peerjs-browser.js')
        # Shared fake signaling requires one origin/storage partition. Each tab
        # nevertheless gets private storage, matching independent devices.
        context.add_init_script("Object.defineProperty(window,'localStorage',{configurable:true,get:()=>sessionStorage})")
        errors=[]; network=[]
        context.on('page',lambda p:p.on('pageerror',lambda e:errors.append(str(e))))
        context.on('request',lambda r:network.append(r.url) if '/api/' in r.url else None)
        def page():
            p=context.new_page();p.on('dialog',lambda d:d.accept());return p
        def get(p):
            return p.evaluate("JSON.parse(localStorage.getItem('brainquiz-imposter-v1'))")
        def room(h):
            return h.evaluate("JSON.parse(localStorage.getItem('brainquiz-imposter-host-v1'))")
        def button(p,label):return p.get_by_role('button',name=label,exact=True)
        host=page();host.goto(base);host.locator('input[name=name]').fill('Host')
        host.locator('input[name=rounds]').fill('1')
        host.locator('input[name=autoAdvance]').uncheck()
        host.locator('input[name=special]').fill('1')
        host.get_by_text('Rollen- und Punkteeditor',exact=True).click()
        button(host,'Alle Spezialrollen aus').click()
        host.locator('input[name=role][value=Bodyguard]').check()
        button(host,'Lobby erstellen').click()
        expect(host.get_by_role('heading',name='Crew',exact=True)).to_be_visible(timeout=15000)
        code=get(host)['code'];players=[host]
        for i in range(9):
            p=page();p.goto(base+'&code='+code);p.locator('input[name=name]').fill('P'+str(i))
            button(p,'Beitreten').click()
            expect(p.get_by_role('heading',name='Crew',exact=True)).to_be_visible(timeout=15000)
            players.append(p)
        expect(host.locator('.session-hero')).to_contain_text('10/10 Spieler',timeout=15000)
        button(host,'Zufällige Teams').click();button(host,'Geheime Rollen auslosen').click(timeout=15000)
        identities={get(p)['token']:p for p in players}
        r=room(host);by_id={x['id']:identities[x['token']] for x in r['players']}
        for id,p in by_id.items():
            expect(p.locator('.role:visible h2')).to_have_text(r['roles'][id]['role'],timeout=15000)
            expect(p.locator('html')).to_have_attribute('data-theme','private')
        # A non-host reload must reconnect with the same role.
        guest=players[1];guest_id=next(x['id'] for x in r['players'] if x['token']==get(guest)['token'])
        guest.reload();expect(guest.locator('.role:visible h2')).to_have_text(r['roles'][guest_id]['role'],timeout=15000)
        host_role=r['roles'][r['host']]['role']
        host.reload()
        expect(host.locator('.role:visible h2')).to_have_text(host_role,timeout=15000)
        expect(guest.locator('.role:visible h2')).to_have_text(r['roles'][guest_id]['role'],timeout=15000)
        host.locator('#match-result > summary').click()
        host.locator('#stats input[name=winner][value=blue]').check()
        button(host,'Ergebnis speichern').click();button(host,'Voting öffnen').click(timeout=15000)
        for p in players:
            expect(p.get_by_role('heading',name='Geheimes Voting',exact=True)).to_be_visible(timeout=15000)
            button(p,'Enthalten').click()
            expect(p.get_by_text('Stimme verbindlich abgegeben.',exact=True)).to_be_visible(timeout=15000)
        button(host,'Voting abschließen').click(timeout=15000)
        host.wait_for_function("JSON.parse(localStorage.getItem('brainquiz-imposter-host-v1')).phase==='reveal'")
        for step in range(10):
            r=room(host);id=r['revealOrder'][step];team=next(t for t in ['blue','red'] if id in r['teams'][t])
            by_id[r['captains'][team]].locator('[data-action=reveal][data-id="'+id+'"]').click(timeout=15000)
            host.wait_for_function("(n)=>JSON.parse(localStorage.getItem('brainquiz-imposter-host-v1')).reveal===n",arg=step+1)
            if r['roles'][id]['role']=='Bodyguard':
                judge=r['captains'][team] if id!=r['captains'][team] else next(x for x in r['teams'][team] if x!=id)
                by_id[judge].locator('[data-action=review-confirm-yes][data-id="'+id+'"]').click(timeout=15000)
                host.wait_for_function("(id)=>JSON.parse(localStorage.getItem('brainquiz-imposter-host-v1')).taskReviews[id]?.met===true",arg=id)
        button(host,'Rundenauswertung abschließen').click(timeout=15000)
        expect(host.locator('.round-outcome .session-end-label')).to_have_text('Session beendet',timeout=15000)
        assert len(room(host)['history'])==1 and 'stats' not in room(host)['history'][0]
        assert not network,network
        assert not errors,errors
        browser.close()
        print('PASS: static PeerJS path (mock signaling), playing host, nine guests, reconnect, single ballot and manual captain scoring')
finally:
    server.shutdown();server.server_close()
