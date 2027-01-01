"""Elimination-mode browser smoke test, with a controlled host transport.
Real Chromium UI/editor, no claim about actual TURN or WebRTC connectivity.
"""
import asyncio, functools, threading, base64
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.async_api import async_playwright, expect
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'qa-artifacts';OUT.mkdir(exist_ok=True)
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args): pass
MOCK="""
export const normalize=x=>String(x||'').toUpperCase();
export const valid=x=>x.length===8;
export const identity=()=>({id:'a'.repeat(32),secret:'b'.repeat(32)});
export async function host(join,message,presence){
 const online=new Set();
 window.__elLobby={add(id,name){join(id,name);online.add(id);presence()},
 ready(id){message(id,{t:'ready',ready:true})},sent:[],byId:{}};
 return {room:'ABCDEFGH',connected:id=>online.has(id),send:(id,s)=>{window.__elLobby.sent.push(s);window.__elLobby.byId[id]=s},remove:id=>online.delete(id),close(){}};
}
export async function join(){throw Error('Test transport: host only')}
"""
async def main():
 server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(ROOT/'docs')))
 threading.Thread(target=server.serve_forever,daemon=True).start()
 url=f'http://127.0.0.1:{server.server_port}/'
 try:
  async with async_playwright() as p:
   browser=await p.chromium.launch(args=['--no-sandbox'])
   ctx=await browser.new_context(viewport={'width':1366,'height':900},reduced_motion='reduce')
   page=await ctx.new_page();errors=[]
   page.on('pageerror',lambda e:errors.append(str(e)))
   page.on('dialog',lambda d:asyncio.create_task(d.accept()))
   await page.route('**/elimination-net.mjs',lambda route:route.fulfill(status=200,content_type='application/javascript',body=MOCK))
   await page.goto(url+'elimination.html')
   await page.evaluate("""() => localStorage.setItem('bq-elimination-library-v2',JSON.stringify({version:3,quizzes:[{id:'test-quiz',title:'Testquiz',revision:1,updatedAt:0,questions:[]}]}))""")
   await page.goto(url+'elimination-editor.html?quiz=test-quiz')
   await expect(page.locator('.el-brand')).to_contain_text('Editor v17')
   await expect(page.locator('.question-type-tab')).to_have_count(2)
   await page.locator('#prompt').fill('Welche Farbe?')
   await page.locator('#solution').fill('   ')
   await page.locator('#question-form button[type=submit].primary').click()
   assert await page.locator('#solution').evaluate('(el)=>!el.validity.valid')
   await page.locator('#solution').fill('Rot')
   encoded=await page.evaluate("""() => {let c=document.createElement('canvas');c.width=64;c.height=48;let x=c.getContext('2d');x.fillStyle='red';x.fillRect(0,0,64,48);return c.toDataURL('image/png').split(',')[1]}""")
   await page.locator('#answer-image').set_input_files({'name':'answer.png','mimeType':'image/png','buffer':base64.b64decode(encoded)})
   await expect(page.locator('.solution-upload img')).to_be_visible()
   await page.locator('#question-form button[type=submit].primary').click()
   await expect(page.locator('.question-row')).to_have_count(1)
   await page.reload()
   assert await page.locator('.question-row').evaluate('(row) => row.querySelector(".question-meta").getBoundingClientRect().bottom <= row.getBoundingClientRect().bottom + 1')
   await page.locator('.question-row').click()
   await expect(page.locator('.solution-upload img')).to_be_visible()
   for width in [1366,390]:
    await page.set_viewport_size({'width':width,'height':900})
    assert await page.evaluate('document.documentElement.scrollWidth <= innerWidth+8')
    await page.screenshot(path=str(OUT/f'elimination-editor-{width}.png'),full_page=True)
   await page.locator('[data-action=type-tab][data-kind=estimate]').click()
   await expect(page.locator('.question-row')).to_have_count(0)
   await page.locator('[data-action=new]').click()
   await expect(page.locator('#kind')).to_have_value('estimate')
   await page.locator('#prompt').fill('Wie viele Sekunden?')
   await page.locator('#solution').fill('Keine Zahl')
   await page.locator('#question-form button[type=submit].primary').click()
   await expect(page.locator('.question-row')).to_have_count(0)
   await page.locator('#solution').fill('120')
   await page.locator('#question-form button[type=submit].primary').click()
   await expect(page.locator('.question-row')).to_have_count(1)
   await expect(page.locator('.question-row')).to_contain_text('Wie viele Sekunden?')
   await page.locator('[data-action=type-tab][data-kind=normal]').click()
   await expect(page.locator('.question-row')).to_have_count(1)
   await expect(page.locator('.question-row')).to_contain_text('Welche Farbe?')
   await expect(page.locator('#kind')).to_have_value('normal')
   await page.set_viewport_size({'width':1366,'height':900})
   await page.goto(url+'elimination.html')
   await page.locator('[data-act=host]').click()
   await expect(page.locator('.lobby-slot')).to_have_count(6)
   await expect(page.locator('.pool-stats strong')).to_have_text(['1','1'])
   invite=await page.locator('#invite-url').input_value()
   assert invite.endswith('elimination.html?room=ABCDEFGH'),invite
   guest=await ctx.new_page()
   await guest.goto(invite)
   await expect(guest.locator('.direct-join')).to_be_visible()
   await expect(guest.locator('#room')).to_have_value('ABCDEFGH')
   await expect(guest.locator('.saved-elimination-list')).to_have_count(0)
   await guest.close()
   await expect(page.locator('[data-act=begin]')).to_be_disabled()
   await page.evaluate("""() => {for(let i=1;i<=3;i++){let id=String(i).repeat(32);window.__elLobby.add(id,'Spieler '+i);window.__elLobby.ready(id)}}""")
   await expect(page.locator('.lobby-slot.is-ready')).to_have_count(3)
   for width in [1366,390]:
    await page.set_viewport_size({'width':width,'height':900})
    assert await page.evaluate('document.documentElement.scrollWidth <= innerWidth+8')
    await page.screenshot(path=str(OUT/f'elimination-lobby-{width}.png'),full_page=True)
   await page.set_viewport_size({'width':1366,'height':900})
   await page.locator('#timer-seconds').fill('15')
   await page.locator('[data-act=timer-save]').click()
   await page.locator('[data-act=begin]').click()
   await page.locator('[data-act=reveal]').click()
   await expect(page.locator('#question-clock')).to_be_visible()
   await expect(page.locator('.pool-stats strong')).to_have_text(['0','1'])
   assert await page.evaluate('window.__elLobby.sent.at(-1).timerSeconds') == 15
   assert 0 < await page.evaluate('window.__elLobby.sent.at(-1).clock.remaining') <= 15000
   assert await page.evaluate("!JSON.stringify(window.__elLobby.sent.at(-1)).includes('Rot')")
   await page.locator('[data-act=correct]').click()
   await expect(page.locator('.answer-reveal-card img')).to_be_visible()
   await expect(page.locator('.answer-reveal-body h2')).to_have_text('Rot')
   await expect(page.locator('[data-act=advance]')).to_be_disabled()
   await expect(page.locator('.answer-reveal-card')).to_have_count(0,timeout=6500)
   await expect(page.locator('[data-act=advance]')).to_be_enabled()
   await page.locator('#corrections summary').click()
   await page.locator('[data-act=answer-correct]').click()
   await expect(page.locator('.public-review')).to_contain_text('Falsch')
   await page.locator('[data-act=answer-correct]').click()
   await expect(page.locator('.public-review')).to_contain_text('Richtig')
   await page.locator('[data-act=solution-replay]').click()
   await expect(page.locator('.answer-reveal-card')).to_be_visible()
   await page.locator('[data-act=back]').click()
   await expect(page.locator('.played-summary')).to_contain_text('1 ungespielt')
   await expect(page.locator('.played-summary')).to_contain_text('1 gespielt')
   await page.goto(url+'elimination-editor.html?quiz=test-quiz')
   await page.locator('[data-action=status-tab][data-status=played]').click()
   await expect(page.locator('.question-row')).to_have_count(1)
   await expect(page.locator('.question-row')).to_contain_text('Welche Farbe?')
   await expect(page.locator('[data-kind=normal].question-type-tab')).to_contain_text('0 offen · 1 gespielt')
   await expect(page.locator('[data-kind=estimate].question-type-tab')).to_contain_text('1 offen · 0 gespielt')
   await page.locator('[data-action=status-tab][data-status=unplayed]').click()
   await expect(page.locator('.question-row')).to_have_count(0)
   await page.locator('[data-action=type-tab][data-kind=estimate]').click()
   await expect(page.locator('.question-row')).to_have_count(1)
   await expect(page.locator('.question-row')).to_contain_text('Wie viele Sekunden?')
   await page.goto(url+'elimination.html')
   await page.locator('[data-act=host]').click()
   await expect(page.locator('.pool-stats strong')).to_have_text(['0','1'])
   # Full sequential final in the real host UI, observing actual per-player packets.
   await page.locator('[data-act=back]').click()
   await page.evaluate("""() => localStorage.setItem('bq-elimination-library-v2',JSON.stringify({version:3,quizzes:[{id:'final-quiz',title:'Finaltest',revision:1,updatedAt:0,questions:Array.from({length:12},(_,i)=>({id:'final-question-'+i,prompt:'Finalfrage '+i,solution:'Geheimlösung '+i,kind:'normal'}))}]}))""")
   await page.reload()
   await page.locator('[data-act=host]').click()
   await page.evaluate("""() => {for(let i=1;i<=2;i++){let id=String(i).repeat(32);window.__elLobby.add(id,'Finalist '+i);window.__elLobby.ready(id)}}""")
   await page.clock.install()
   await expect(page.locator('[data-act=begin]')).to_be_disabled()
   await expect(page.locator('.final-order-panel')).to_contain_text('Herzgleichstand')
   await expect(page.locator('[data-act=final-first]')).to_have_count(0)
   await page.locator('#tie-prompt').fill('Wahlrecht Schätzfrage')
   await page.locator('#tie-target').fill('100')
   await page.locator('[data-act=order-estimate-start]').click()
   await page.locator('[data-guess-id="'+'1'*32+'"]').fill('99')
   await page.locator('[data-guess-id="'+'2'*32+'"]').fill('120')
   await page.locator('[data-act=estimate-resolve]').click()
   await expect(page.locator('.final-order-panel')).to_contain_text('Finalist 1 gewinnt das Wahlrecht')
   await page.locator('[data-act=final-first][data-id="'+'2'*32+'"]').click()
   await expect(page.locator('.final-order-selected')).to_contain_text('1. Finalist 2')
   await page.locator('[data-act=final-first][data-id="'+'1'*32+'"]').click()
   await expect(page.locator('.final-order-selected')).to_contain_text('1. Finalist 1')
   await page.locator('[data-act=begin]').click()
   await page.locator('[data-act=reveal]').click()
   first=[]
   async def packet(player):
    return await page.evaluate("(id)=>window.__elLobby.byId[id]",str(player)*32)
   for i in range(12):
    a,b=await packet(1),await packet(2)
    assert a['current']=='1'*32 and a['question']['prompt']
    assert b['question'] is None and b['finalHidden']
    first.append(a['question']['prompt'])
    await page.locator('[data-act=correct]').click()
    await expect(page.locator('.answer-reveal-card')).to_have_count(0)
    a,b=await packet(1),await packet(2)
    assert 'solution' not in a['review'] and 'correct' not in a['review']
    assert not b['review']['prompt'] and 'reveal' not in b['review']
    assert a['players'][0]['answers']==[None]*(i+1)
    if i==11: await expect(page.locator('[data-act=advance]')).to_have_text('Zweiten Finalisten starten')
    await page.locator('[data-act=advance]').click()
   assert len(set(first))==12
   await expect(page.locator('.pool-stats strong')).to_have_text(['0','0'])
   for i in range(12):
    a,b=await packet(1),await packet(2)
    assert a['question']['prompt']==b['question']['prompt']==first[i]
    assert b['current']=='2'*32
    assert 'Geheimlösung' not in str(a) and 'Geheimlösung' not in str(b)
    await page.locator('[data-act=wrong]').click()
    await expect(page.locator('.answer-reveal-card')).to_be_visible()
    a,b=await packet(1),await packet(2)
    assert a['review']['reveal']['solution']==b['review']['reveal']['solution']
    assert a['review']['solution']=='Geheimlösung '+first[i].split()[-1]
    assert 'correct' not in a['review'] and a['result'] is None
    await expect(page.locator('.answer-reveal-header .status-wrong')).to_have_count(0)
    await expect(page.locator('[data-act=advance]')).to_be_disabled()
    await page.clock.fast_forward(4200)
    await expect(page.locator('[data-act=advance]')).to_be_enabled()
    await page.locator('[data-act=advance]').click()
   final=await packet(2)
   assert final['phase']=='finished' and final['winner']=='1'*32
   assert final['result']['scores']=={'1'*32:12,'2'*32:0}
   assert all(v is None for player in final['players'] for v in player['answers'])
   await expect(page.locator('.stage-content h2')).to_have_text('Gewinner: Finalist 1')
   # Editor v17: explicit archive, scoped selection, protected draft and sequential creation.
   await page.evaluate("""() => localStorage.setItem('bq-elimination-library-v2',JSON.stringify({version:3,quizzes:[{id:'editor-qa-quiz',title:'Editor QA',revision:1,updatedAt:0,questions:[{id:'qa-question-1',prompt:'Alpha Eins?',solution:'A'},{id:'qa-question-2',prompt:'Alpha Zwei?',solution:'B'},{id:'qa-question-3',prompt:'Beta?',solution:'C'},{id:'qa-question-4',prompt:'Schätzwert?',solution:'42',kind:'estimate'}]}]}))""")
   await page.goto(url+'elimination-editor.html?quiz=editor-qa-quiz')
   await expect(page.locator('.question-row')).to_have_count(3)
   await page.locator('#search').fill('Alpha')
   await page.locator('[data-action=select-visible]').click()
   await expect(page.locator('.editor-question-check:checked')).to_have_count(2)
   await page.locator('#search').fill('Beta')
   await expect(page.locator('.editor-question-check:checked')).to_have_count(0)
   await page.locator('#search').fill('Alpha')
   await page.locator('[data-action=select-visible]').click()
   await page.locator('[data-action=bulk-played]').click()
   await expect(page.locator('.question-row')).to_have_count(0)
   await page.locator('[data-action=status-tab][data-status=played]').click()
   await expect(page.locator('.question-row')).to_have_count(2)
   await page.locator('[data-action=clear-filters]').click()
   await page.locator('[data-action=status-tab][data-status=unplayed]').click()
   await expect(page.locator('.question-row')).to_have_count(1)
   await page.locator('[data-action=new]').click()
   await page.locator('#prompt').fill('Delta?')
   await page.locator('#solution').fill('D')
   await page.locator('[data-action=status-tab][data-status=played]').click()
   await expect(page.locator('#prompt')).to_have_value('Delta?')
   await page.locator('[name=save-next]').click()
   await expect(page.locator('#prompt')).to_have_value('')
   await expect(page.locator('.question-row')).to_have_count(2)
   await expect(page.locator('.question-row').last).to_contain_text('Delta?')
   await page.reload()
   await expect(page.locator('.question-row')).to_have_count(2)
   await page.locator('[data-action=status-tab][data-status=played]').click()
   await expect(page.locator('.question-row')).to_have_count(2)
   await page.locator('[data-action=type-tab][data-kind=estimate]').click()
   await expect(page.locator('.question-row')).to_have_count(0)
   await page.locator('[data-action=status-tab][data-status=unplayed]').click()
   await expect(page.locator('.question-row')).to_have_count(1)
   assert not errors,errors
   print('PASS elimination editor validation, image storage, responsive lobby, private answers, timed reveal and replay',flush=True)
   from table_browser import check_tables
   await check_tables(browser, url)
   await browser.close()
 finally:
  server.shutdown();server.server_close()
if __name__=='__main__':asyncio.run(main())
