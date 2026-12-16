"""Host lobby-only FairPlay toggle with real Chromium UI and mocked PeerJS transport."""
import asyncio,importlib.util,os
from pathlib import Path
from playwright.async_api import async_playwright,expect

ROOT=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('quiz_lobby_fixture',ROOT/'tests/categories-3_0-browser.py')
fixture=importlib.util.module_from_spec(spec)
spec.loader.exec_module(fixture)

async def main():
 async with async_playwright() as p:
  engine=os.environ.get('BRAINQUIZ_BROWSER','chromium')
  if engine not in {'chromium','firefox','webkit'}:raise ValueError('Unsupported browser')
  flags=['--no-sandbox','--no-proxy-server'] if engine=='chromium' else []
  browser=await getattr(p,engine).launch(args=flags)
  context=await browser.new_context(viewport={'width':1280,'height':900})
  page=await context.new_page();errors=[]
  page.on('pageerror',lambda err:errors.append(str(err)))
  try:
   await fixture.install(page)
   await page.locator('.bq-legacy-options>summary').click()
   await page.get_by_role('button',name='Online-Raum erstellen').click()
   await page.locator('.se-studio').wait_for(timeout=12000)
   quiz={'title':'FairPlay Lobby Test','teams':['Rot','Blau'],'questions':[{
    'id':'q-fairplay','category':'Wissen','title':'Buzzer-Test','type':'text',
    'roundMode':'buzzer','prompt':'Was ist 2+2?','answer':'Vier','points':100}]}
   await page.evaluate('(quiz)=>window.__probe.setQuiz(quiz)',quiz)
   await page.locator('[data-action="publish"]').first.click()
   await page.locator('.bq-board-scene').wait_for(timeout=12000)
   await page.locator('.top-nav [data-view="teams"]').click()
   panel=page.locator('.bq-host-fairplay')
   await expect(panel).to_be_visible(timeout=12000)
   toggle=page.locator('[data-action="toggle-fairplay-buzz"]')
   await expect(toggle).to_have_count(1)
   await expect(toggle).to_have_attribute('aria-pressed','false')
   await expect(panel.locator('.pill')).to_have_text('KLASSISCH')
   await toggle.click()
   await expect(toggle).to_have_attribute('aria-pressed','true')
   await expect(panel.locator('.pill')).to_have_text('AKTIV')
   room=await page.evaluate('window.__probe.room()')
   await page.locator('.top-nav [data-view="setup"]').click()
   await expect(page.locator('[data-action="toggle-fairplay-buzz"]')).to_have_count(0)
   await page.locator('.top-nav [data-view="teams"]').click()
   await expect(toggle).to_have_count(1)
   # Host-only backend refuses changes from any view after the quiz starts.
   await page.evaluate('(room)=>window.__probe.getGame().setState(room,{started:true})',room)
   await expect(panel).to_have_count(0)
   await expect(toggle).to_have_count(0)
   await expect(page.locator('.bq-host-lobby-page')).to_have_attribute('data-phase','playing')
   status=await page.evaluate('''async (room)=>{
    const g=window.__probe.getGame();
    try{await g.setState(room,{'settings/fairplayBuzzer':false});return 'NOT_LOCKED'}
    catch(error){return String(error.message)}
   }''',room)
   assert 'nur vor Spielbeginn' in status,status
   assert await page.evaluate('window.__probe.getGame().data.public.settings.fairplayBuzzer') is True
   assert not errors,errors
   print('PASS: host lobby-only FairPlay switch, locked after start, hidden from settings, no JS errors')
  finally:
   await context.close();await browser.close()

if __name__=='__main__':asyncio.run(main())
