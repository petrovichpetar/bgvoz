// Keš je ograničen na ovu aplikaciju na GitHub Pages.
const prefix='bgvoz-static-';
const version=prefix+'2.0.1';
const scope=self.registration.scope;
const home=new URL('index.html',scope).href;
const files=[
  'manifest.json',
  'icon-192.png',
  'icon-512.png',
  'icon-192-maskable.png',
  'icon-512-maskable.png',
  'manrope-latin.woff2',
  'manrope-latin-ext.woff2'
].map(path=>new URL(path,scope).href);

self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(version);
    await cache.addAll([home,...files].map(url=>new Request(url,{cache:'reload'})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    const names=await caches.keys();
    await Promise.all(names.filter(name=>name.startsWith(prefix)&&name!==version).map(name=>caches.delete(name)));
    await self.clients.claim();
  })());
});

// Ako nema veze, koristi poslednji uspešno učitan red vožnje.
async function openApp(request){
  const cache=await caches.open(version);
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),5000);
  try{
    const response=await fetch(request,{cache:'no-cache',signal:controller.signal});
    if(response.ok && !response.redirected && response.headers.get('Content-Type')?.includes('text/html')){
      await cache.put(home,response.clone()).catch(()=>{});
      return response;
    }
    return await cache.match(home)||response;
  }catch(error){
    const saved=await cache.match(home);
    if(saved)return saved;
    throw error;
  }finally{
    clearTimeout(timer);
  }
}

self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET'||!request.url.startsWith(scope))return;
  const url=new URL(request.url);
  // Sve relacije i datumi posle #raspored koriste istu sačuvanu stranicu.
  url.search='';
  url.hash='';
  if(request.mode==='navigate' && (url.href===scope||url.href===home)){
    event.respondWith(openApp(request));
  }else if(files.includes(url.href)){
    event.respondWith(caches.open(version).then(async cache=>await cache.match(url.href)||fetch(request)));
  }
});
