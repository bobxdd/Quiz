"""Real browser crop generation, iPad projector layouts and native peer meme privacy.
Uses deterministic local signaling; does not claim to test a real external ICE/NAT connection.
"""
import asyncio,threading
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from pathlib import Path
from playwright.async_api import async_playwright,expect
DOCS=Path(__file__).resolve().parents[1]/'docs'
class Handler(SimpleHTTPRequestHandler):
 def __init__(self,*args,**kw):super().__init__(*args,directory=str(DOCS),**kw)
 def log_message(self,*args):pass

async def wait_for_meme(page,field,expected):
 await page.evaluate("""async ([field,expected])=>{
  const deadline=performance.now()+10000;
  while(window.live.guestData.public?.meme?.[field]!==expected){
   if(performance.now()>=deadline)throw Error('Meme state did not update: '+field);
   await new Promise(resolve=>setTimeout(resolve,50));
  }
 }""",[field,expected])

async def run(browser,root):
 ctx=await browser.new_context(viewport={'width':768,'height':1024},has_touch=True,is_mobile=True,device_scale_factor=2)
 await ctx.add_init_script(path=DOCS.parent/'tests/native-rtc-peer-browser.js')
 host=await ctx.new_page()
 await host.goto(root+'/projector.html')
 room='BCDEFGHJKLMNP234'
 result=await host.evaluate("""async room=>{
  const {PeerGame}=await import('/peer-client.mjs');
  const C=await import('/core.mjs');
  const canvas=document.createElement('canvas');canvas.width=1215;canvas.height=717;
  const g=canvas.getContext('2d');g.fillStyle='red';g.fillRect(0,0,607,717);g.fillStyle='blue';g.fillRect(607,0,608,717);
  const image=canvas.toDataURL('image/png');const crop=await C.splashPreview(image,{cropX:90,cropY:10,zoom:12});
  const bitmap=await C.imageFromDataURL(crop),check=document.createElement('canvas');check.width=check.height=1;
  check.getContext('2d').drawImage(bitmap,0,0,1,1);
  const color=Array.from(check.getContext('2d').getImageData(0,0,1,1).data);
  const quiz=C.normalizedQuiz({title:'Browser test',teams:['A','B'],questions:[
   {id:'meme1',type:'meme',category:'Meme',points:300,prompt:'Caption',image},
   {id:'splash1',type:'splash',category:'Splash',points:100,prompt:'Champion?',answer:'Secret',image,zoom:12,cropX:90,cropY:10}]});
  window.live=new PeerGame();await live.create(room,quiz,{published:true});await live.saveHostQuiz(room,quiz);
  return {color,width:bitmap.width,height:bitmap.height,crop,image};
 }""",room)
 assert result['color'][2]>200 and result['color'][0]<30,result['color']
 assert abs(result['width']/result['height']-1215/717)<.01
 assert result['crop']!=result['image']
 guests=[]
 for i in range(2):
  page=await ctx.new_page();await page.goto(root+'/projector.html')
  uid=await page.evaluate("""async ([room,i])=>{const {PeerGame}=await import('/peer-client.mjs');window.live=new PeerGame();await live.connect(room,'Player '+i);return live.uid;}""",[room,i])
  guests.append((page,uid))
 await host.evaluate("""async ([room,ids])=>{for(const [i,id] of ids.entries())await live.hostAssign(room,id,live.data.members[id],'t'+(i+1));await live.setState(room,{started:true});const {publicQuestion}=await import('/core.mjs');const q=live.hostQuiz.questions[0];await live.openQuestion(room,0,q,publicQuestion(q),null,0);}""",[room,[uid for _,uid in guests]])
 for page,_ in guests:await wait_for_meme(page,'eligible',True)
 await guests[0][0].evaluate("""room=>live.memeSubmit(room,1,[{text:'PRIVATE CAPTION A',x:20,y:30,size:6,color:'yellow',align:'left'}])""",room)
 await wait_for_meme(guests[1][0],'submitted',1)
 assert not await guests[1][0].evaluate("JSON.stringify(live.guestData).includes('PRIVATE CAPTION A')")
 await guests[1][0].evaluate("""room=>live.memeSubmit(room,1,[{text:'Caption B',x:70,y:50,size:5,outline:false}])""",room)
 await host.evaluate("room=>live.memeAdvance(room,1)",room)
 for page,_ in guests:await wait_for_meme(page,'phase','vote')
 for page,_ in guests:
  public=await page.evaluate("live.guestData.public.meme")
  assert len(public['gallery'])==2 and all(set(x)=={'id','captions'} for x in public['gallery'])
  assert 'results' not in public
  await page.evaluate("""room=>{const s=live.guestData.public.meme;return live.memeVote(room,1,s.gallery.find(x=>x.id!==s.ownId).id)}""",room)
 await host.evaluate("room=>live.memeAdvance(room,1)",room)
 # Both teams tied. Two tiles remain, so the final-six rule doubles the listed points.
 scores=await host.evaluate("live.data.public.scores")
 assert (scores['t1'],scores['t2'])==(300,300),scores
 # Real projector sanitization and responsive CSS with the same encoded public crop.
 token='a'*32
 viewer=await ctx.new_page();await viewer.goto(f'{root}/projector.html?room={room}#{token}')
 await expect(viewer.locator('.bq-projector-wait')).to_be_visible()
 await host.evaluate("""([room,token,crop])=>{const channel=new BroadcastChannel('brainquiz-projector-'+room+'-'+token);channel.postMessage({t:'frame',html:'<div class="bq-projector-scene"><section class="bq-session-scene bq-question-scene"><div class="glass panel bq-question-panel"><div class="bq-scene-content"><div class="stage"><img class="media bq-splash-image" src="'+crop+'" alt="Splash"><div class="bq-splash-progress">Bildstufe 1 / 40</div></div></div></div></section></div>'});setTimeout(()=>channel.close(),1000);}""",[room,token,result['crop']])
 image=viewer.get_by_alt_text('Splash')
 await expect(image).to_be_visible()
 for width,height in [(768,1024),(1024,768),(820,1180),(1180,820)]:
  await viewer.set_viewport_size({'width':width,'height':height})
  await expect(image).to_be_in_viewport(ratio=.95)
  box=await image.bounding_box()
  assert box['width']<=width+1 and box['height']<=height+1,box
  assert abs(box['width']/box['height']-1215/717)<.05,box
 await ctx.close()
 print('PASS: true anchored crop, private peer meme submissions/votes, team points, and iPad portrait/landscape projector ratios')

async def main():
 server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
 threading.Thread(target=server.serve_forever,daemon=True).start()
 try:
  async with async_playwright() as p:
   browser=await p.chromium.launch(args=['--no-sandbox','--no-proxy-server'])
   await run(browser,f'http://127.0.0.1:{server.server_port}')
   await browser.close()
 finally:server.shutdown();server.server_close()
if __name__=='__main__':asyncio.run(main())
