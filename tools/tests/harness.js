// The tests' harness. serve(root,port): a static server for the game's folder. open(browser,url,{w,h,dpr,wait}): a page with
// three.js r128 handed over from a local copy (the page asks cdnjs for it; vendor/three.min.js here, or THREE_JS=/path/to/one;
// with neither, the page's own request goes out) and Google's fonts answered empty, and a list of its errors that stays live.
// The HUD's own font, Chakra Petch (vendor/fonts, SIL Open Font License, from Google's fonts repository; FONT_DIR=/dir for
// another copy, FONT_DIR=none for none), is handed over in place of Google's stylesheet, so a test that measures whether words
// fit measures them in the letters a player sees; the body's font, Barlow, is left to the system's.
const http=require('http'),fs=require('fs'),path=require('path');
const THREE=[process.env.THREE_JS,path.resolve(__dirname,'vendor/three.min.js')].find(f=>f&&fs.existsSync(f));
const FONT_CSS=(d=>!d?'':[['Medium',500],['SemiBold',600],['Bold',700]].map(([n,w])=>{const f=path.join(d,`ChakraPetch-${n}.ttf`);return fs.existsSync(f)?`@font-face{font-family:"Chakra Petch";font-weight:${w};src:url(data:font/ttf;base64,${fs.readFileSync(f).toString('base64')}) format("truetype")}`:'';}).join('\n'))(process.env.FONT_DIR==='none'?null:process.env.FONT_DIR||path.resolve(__dirname,'vendor/fonts'));
const TYPES={'.html':'text/html','.js':'application/javascript','.css':'text/css','.mp3':'audio/mpeg','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.wav':'audio/wav','.ogg':'audio/ogg','.flac':'audio/flac'};
function serve(root,port){root=path.resolve(root);return new Promise(res=>{const s=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);const f=path.join(root,u==='/'?'index.html':u);
  if(!f.startsWith(root)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return;}r.writeHead(200,{'Content-Type':TYPES[path.extname(f).toLowerCase()]||'application/octet-stream','Cache-Control':'no-store'});fs.createReadStream(f).pipe(r);});
  s.listen(port,()=>res(s));});}
async function open(b,url,o={}){
  const ctx=await b.newContext({viewport:{width:o.w||390,height:o.h||760},deviceScaleFactor:o.dpr||1});const page=await ctx.newPage();const errors=[];
  page.on('pageerror',e=>errors.push(String(e&&e.message||e)));
  page.on('console',m=>{if(m.type()==='error'){const t=m.text();if(!/Failed to load resource|net::ERR|favicon/i.test(t))errors.push(t);}});
  if(THREE)await page.route('**/three.min.js',r=>r.fulfill({path:THREE,contentType:'application/javascript'}));
  await page.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.fulfill({status:200,body:FONT_CSS,contentType:'text/css'}));
  await page.goto(url,{waitUntil:'load'});await page.waitForTimeout(o.wait??600);
  return{page,errors,ctx};}
module.exports={serve,open};
