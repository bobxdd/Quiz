"""Actual browser smoke/E2E: ten independent player contexts, host, reconnect, role privacy and scoring."""
import json, os, socket, subprocess, tempfile, time
from urllib.request import urlopen, Request
from playwright.sync_api import sync_playwright, expect
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
with socket.socket() as s:
    s.bind(("127.0.0.1",0)); port=s.getsockname()[1]
base=f"http://127.0.0.1:{port}"
with tempfile.TemporaryDirectory() as data:
    proc=subprocess.Popen(["node","imposter-server/server.mjs"],cwd=ROOT,env={**os.environ,"PORT":str(port),"IMPOSTER_DATA":os.path.join(data,"rooms.json")},stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    try:
        for _ in range(100):
            try:
                with urlopen(base+"/api/health",timeout=1) as r:
                    if r.status==200: break
            except Exception: time.sleep(.05)
        else: raise AssertionError("Server not ready")
        with sync_playwright() as pw:
            browser=pw.chromium.launch(headless=True,args=["--no-sandbox"])
            def page():
                context=browser.new_context(viewport={"width":1000,"height":780})
                p=context.new_page(); p.on("dialog",lambda d:d.accept())
                return p
            def snapshot(p):
                saved=p.evaluate("JSON.parse(localStorage.getItem('brainquiz-imposter-v1'))")
                with urlopen(Request(base+"/api/"+saved["code"]+"/view",headers={"Authorization":"Bearer "+saved["token"]}),timeout=5) as r:
                    return json.load(r)
            def wait_state(p,predicate,timeout=10):
                end=time.monotonic()+timeout
                while time.monotonic()<end:
                    v=snapshot(p)
                    if predicate(v): return v
                    time.sleep(.1)
                raise AssertionError("Expected state not reached: "+str(p.locator("#status").inner_text()))
            h=page();h.goto(base);h.locator('input[name="name"]').fill("Host")
            h.locator('input[name="playing"]').uncheck()
            expect(h.locator('input[name="moderator"]')).to_be_enabled()
            h.locator('input[name="rounds"]').fill("1")
            h.locator('input[name="autoAdvance"]').uncheck()
            h.get_by_role("button",name="Lobby erstellen",exact=True).click()
            expect(h.get_by_role("heading",name="Crew",exact=True)).to_be_visible(timeout=10000)
            code=snapshot(h)["code"]
            h.get_by_role('button',name='Alle Spezialrollen aus',exact=True).click()
            h.get_by_role('button',name='Lobby-Einstellungen speichern',exact=True).click()
            expect(h.locator('.pool-count')).to_have_text('0 / 8 Spezialrollen aktiviert')
            assert snapshot(h)['settings']['enabled']==[]
            h.get_by_role('button',name='Alle Spezialrollen an',exact=True).click()
            h.get_by_role('button',name='Lobby-Einstellungen speichern',exact=True).click()
            expect(h.locator('.pool-count')).to_have_text('8 / 8 Spezialrollen aktiviert')
            assert len(snapshot(h)['settings']['enabled'])==8
            players=[]
            for i in range(10):
                p=page();p.goto(base+"/?code="+code)
                p.locator('input[name="name"]').fill("P"+str(i))
                p.get_by_role("button",name="Beitreten",exact=True).click()
                expect(p.get_by_role("heading",name="Crew",exact=True)).to_be_visible(timeout=10000)
                players.append(p)
            expect(h.locator(".session-hero")).to_contain_text("10/10 Spieler",timeout=15000)
            h.get_by_role("button",name="Zufällige Teams",exact=True).click()
            h.get_by_role("button",name="Geheime Rollen auslosen",exact=True).click(timeout=10000)
            expect(players[0].get_by_role("heading",name="Deine geheime Rolle",exact=True)).to_be_visible(timeout=10000)
            initial=[snapshot(p) for p in players]
            assert sum(v["own"]["role"]=="Imposter" for v in initial)==2
            assert snapshot(h)["own"] is None
            assert h.locator('html').get_attribute('data-theme')=='neutral'
            imp=players[next(i for i,v in enumerate(initial) if v['own']['role']=='Imposter')]
            expect(imp.locator('html')).to_have_attribute('data-theme','private')
            imp.get_by_role('button',name='Streamer: AUS',exact=True).click()
            expect(imp.locator('html')).to_have_attribute('data-theme','neutral')
            assert imp.locator('.role').count()==0
            assert code not in imp.locator('.session-hero').inner_text()
            imp.reload();expect(imp.locator('html')).to_have_attribute('data-streamer','on')
            imp.get_by_role('button',name='Streamer: AN',exact=True).click()
            expect(imp.locator('html')).to_have_attribute('data-theme','private')
            imp.get_by_role('tab',name='Einstellungen').click()
            expect(imp.get_by_role('tabpanel',name='Einstellungen')).to_be_visible()
            imp.get_by_role('tab',name='Einstellungen').press('Home')
            expect(imp.get_by_role('tab',name='Einsatz')).to_have_attribute('aria-selected','true')
            imp.set_viewport_size({'width':390,'height':844})
            assert imp.evaluate('document.documentElement.scrollWidth <= innerWidth')
            imp.set_viewport_size({'width':1000,'height':780})
            assert h.locator(".role").count()==0
            assert sorted(v["own"]["role"] for v in initial if v["team"]=="blue")==sorted(v["own"]["role"] for v in initial if v["team"]=="red")
            for p in players:
                expect(p.locator(".private-brief:visible .brief-steps")).to_be_visible(timeout=10000)
                expect(p.locator("html")).to_have_attribute("data-theme","private")
            for i,p in enumerate(players):
                expect(p.locator(".role:visible h2")).to_have_text(initial[i]["own"]["role"],ignore_case=True,timeout=10000)
                assert snapshot(p)["revealed"]==[]
            players[0].reload();expect(players[0].locator(".role:visible h2")).to_have_text(initial[0]["own"]["role"],ignore_case=True,timeout=10000)
            players[0].get_by_role("button",name="Zur Startseite",exact=True).click()
            players[0].get_by_role("button",name="Wiederverbinden",exact=True).click()
            expect(players[0].locator(".role:visible h2")).to_have_text(initial[0]["own"]["role"],ignore_case=True,timeout=10000)
            players[0].get_by_role("button",name="Rolle verstanden",exact=True).click()
            wait_state(players[0],lambda s:s["roleAcknowledged"])
            assert snapshot(h)["settings"]["scoreVersion"]==2
            for i,v in enumerate(initial):
                if v["own"]["role"] in ["Crewmate","Imposter","Spy","Mayor"]:
                    assert players[i].locator(".role:visible .role-objective").count()==1
                    assert "SONDERAUFGABE" not in players[i].locator(".role:visible .role-objective").inner_text()
            h.locator("#match-result > summary").click()
            assert h.locator("#stats input[type=number]").count()==0
            h.locator("#stats input[name=winner][value=blue]").check()
            h.get_by_role("button",name="Ergebnis speichern",exact=True).click()
            h.get_by_role("button",name="Voting öffnen",exact=True).click(timeout=10000)
            for i,p in enumerate(players):
                v=initial[i]
                expect(p.get_by_role("heading",name="Geheimes Voting",exact=True)).to_be_visible(timeout=10000)
                if v["own"]["role"]=="Imposter":
                    p.get_by_role("button",name="Enthalten",exact=True).click()
                else:
                    idx=next(j for j,x in enumerate(initial) if x["team"]==v["team"] and x["own"]["role"]=="Imposter")
                    p.locator('.candidate').filter(has_text='P'+str(idx)).click()
                    p.get_by_role('button',name='Stimme verbindlich abgeben',exact=True).click()
                try:
                    expect(p.get_by_text("Stimme verbindlich abgegeben.",exact=True)).to_be_visible(timeout=10000)
                except AssertionError:
                    print("Voting debug", i, snapshot(p).get("phase"), snapshot(p).get("hasVoted"), p.locator("#status").inner_text())
                    raise
            for _ in range(50):
                if len(snapshot(h)['voted'])==10: break
                time.sleep(.1)
            h.get_by_role("button",name="Voting abschließen",exact=True).click()
            wait_state(h,lambda s:s["phase"]=="reveal")
            assert snapshot(h)["revealed"]==[]
            assert snapshot(h)["history"]==[]
            by_id={v["me"]:p for p,v in zip(players,initial)}
            for step in range(10):
                review=snapshot(h)["review"]
                cap=by_id[review["next"]["captain"]]
                cap.locator('[data-action="reveal"][data-id="'+review["next"]["id"]+'"]').click(timeout=15000)
                current=wait_state(h,lambda s:len(s["revealed"])==step+1)
                task=current["review"]["active"]
                if task["taskApplicable"]:
                    voter=next(p for v,p in zip(initial,players) if v["team"]==task["team"] and v["me"]!=task["id"])
                    voter.locator('[data-action="review-yes"][data-id="'+task["id"]+'"]').click(timeout=15000)
                    wait_state(h,lambda s:s["review"]["active"]["id"]==task["id"] and s["review"]["active"]["yes"]==1)
                    judge=by_id[task["judge"]]
                    assert "automatic" not in task and "evidence" not in task
                    label="Als erfüllt bestätigen"
                    judge.locator('[data-action="review-confirm-yes"][data-id="'+task["id"]+'"]').click(timeout=15000)
                    wait_state(h,lambda s:s["review"]["pending"] is None)
            h.get_by_role("button",name="Rundenauswertung abschließen",exact=True).click(timeout=15000)
            expect(h.locator(".round-outcome .session-end-label")).to_have_text("Session beendet",timeout=10000)
            assert snapshot(h)["phase"]=="finished"
            expect(h.locator(".report-body .vote-bar")).to_have_count(10)
            h.get_by_role("button",name="Rollen ansehen",exact=True).click()
            expect(h.locator(".report-body .outcome-player")).to_have_count(10)
            h.get_by_role("button",name="Punkte ansehen",exact=True).click()
            expect(h.locator(".report-body .outcome-player")).to_have_count(10)
            h.get_by_role("button",name="Gesamtstand ansehen",exact=True).click()
            expect(h.locator(".report-body .session-table tbody tr")).to_have_count(10)
            h.reload()
            expect(h.locator(".round-outcome .session-end-label")).to_have_text("Session beendet",timeout=10000)
            assert len(snapshot(h)["history"])==1
            browser.close()
            print("PASS: 10 independent browsers, host, reload/reconnect, private votes, reveal and score")
    finally:
        proc.terminate();proc.wait(timeout=10)
