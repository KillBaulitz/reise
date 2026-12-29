// Reiseplaner: Oberfläche, Offline-Speicher und Abgleich mit Supabase
{
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const D={stops:[],items:[],journal:[],settings:[]},ready={},open=new Set();
let cur=null,busy=false;
const ST={idea:'Idee',fav:'Favorit',booked:'Gebucht'},KD={stay:'Unterkunft',act:'Aktivität',cost:'Sonstiges'};
const eur=n=>new Intl.NumberFormat('de-DE',{style:'currency',currency:'EUR',maximumFractionDigits:n%1?2:0}).format(n);
const pd=s=>{const m=/^(\d{4})-(\d\d)-(\d\d)$/.exec(s||'');return m?new Date(+m[1],m[2]-1,+m[3]):null};
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const add=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);
const fd=d=>d?d.toLocaleDateString('de-DE',{weekday:'short',day:'numeric',month:'numeric'}):'';
const dur=m=>Math.floor(m/60)+':'+String(m%60).padStart(2,'0')+' Std.';
const num=v=>v===''||v==null||!isFinite(v)?null:+v;
const today=()=>iso(new Date());
const trip=()=>D.settings.find(x=>x.id==='trip')||{};
const nightsAll=()=>{const a=pd(trip().start),b=pd(trip().end);return a&&b?Math.round((b-a)/864e5):null};
function stops(){let d=pd(trip().start);return [...D.stops].sort((a,b)=>a.pos-b.pos).map(s=>{const o={...s,from:d,to:null};if(d&&s.nights!=null){d=add(d,s.nights);o.to=d}else d=null;return o})}
const itemsOf=id=>D.items.filter(i=>id?i.stop===id:!D.stops.some(s=>s.id===i.stop));
function cost(i){if(i.price==null)return null;if(i.kind!=='stay')return i.price;const s=D.stops.find(s=>s.id===i.stop);return s?.nights!=null?i.price*s.nights:null}
function sums(l){const o={booked:0,fav:0};for(const i of l.filter(i=>i.kind!=='stay'))if(i.status!=='idea')o[i.status]+=cost(i)||0;
 const st=l.filter(i=>i.kind==='stay'),b=st.filter(i=>i.status==='booked');
 if(b.length)o.booked+=b.reduce((a,i)=>a+(cost(i)||0),0);else o.fav+=Math.max(0,...st.filter(i=>i.status==='fav').map(i=>cost(i)||0));return o}
const link=u=>/^https:\/\//.test(u||'')?` <a href="${esc(u)}" target="_blank" rel="noopener">Link öffnen</a>`:'';
function item(i){const c=cost(i),lim=trip().limit,p=[];
 if(i.price!=null)p.push(i.kind==='stay'?`${eur(i.price)} pro Nacht${c!=null?', gesamt '+eur(c):''}`:eur(i.price));else p.push('Preis offen');
 let h=esc(p.join(''));if(i.kind==='stay'&&lim&&i.price>lim)h+=` <span class="warn">${eur(i.price-lim)} über Limit</span>`;
 if(i.due&&i.status!=='booked')h+=` · <span class="${i.due<today()?'warn':''}">entscheiden bis ${fd(pd(i.due))}</span>`;
 return `<div class="item"><button class="t" data-a="item" data-id="${esc(i.id)}">${esc(i.title)}</button><select data-s="${esc(i.id)}" class="${esc(i.status)}" aria-label="Status von ${esc(i.title)}">${Object.entries(ST).map(([k,v])=>`<option value="${k}"${k===i.status?' selected':''}>${v}</option>`).join('')}</select><p>${h}${i.note?'<br>'+esc(i.note):''}${link(i.url)}</p></div>`}
const rank={booked:0,fav:1,idea:2};
function list(l,k){return l.filter(i=>i.kind===k).sort((a,b)=>rank[a.status]-rank[b.status]||(a.price??1e9)-(b.price??1e9)).map(item).join('')}
const V={
route(){const S=stops(),nA=nightsAll(),used=S.reduce((a,s)=>a+(s.nights||0),0),un=S.filter(s=>s.nights==null).length;
 return `<div class="row"><h2>Eure Route</h2><button data-a="stop">Stopp hinzufügen</button></div>
 <p class="soft">${nA!=null?(nA-used>0?`${nA-used} von ${nA} Nächten sind noch zu verteilen${un?`, ${un} Stopps ohne Dauer`:''}.`:nA-used<0?`<span class="warn">${used-nA} Nächte zu viel verplant.</span>`:'Alle Nächte sind verteilt.'):''} Fahrzeiten sind Richtwerte ohne Pausen.</p>`+
 (S.length?S.map((s,n)=>{const l=itemsOf(s.id),o=open.has(s.id),bk=l.some(i=>i.kind==='stay'&&i.status==='booked'),pr=S[n-1],m=sums(l);
 return `<div class="stop">${pr?`<div class="drive"><span>${s.min!=null?'ca. '+dur(s.min):'Fahrzeit offen'}${s.km!=null?' · '+s.km+' km':''}</span><a target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&travelmode=driving&origin=${encodeURIComponent(pr.name+', South Africa')}&destination=${encodeURIComponent(s.name+', South Africa')}">In Google Maps prüfen</a></div>`:''}
 <div class="place"><button class="head" data-a="toggle" data-id="${esc(s.id)}" aria-expanded="${o}"><span><b>${esc(s.name)}</b>${s.from?fd(s.from)+(s.to?' bis '+fd(s.to):''):'Datum offen'} · ${s.nights==null?'Nächte offen':s.nights+(s.nights===1?' Nacht':' Nächte')}</span><span class="r">${s.nights===0?'':bk?'Unterkunft gebucht':'<span class="warn">Unterkunft offen</span>'}<br>${m.booked+m.fav?eur(m.booked+m.fav):l.length+(l.length===1?' Eintrag':' Einträge')}<br>${o?'Schließen':'Öffnen'}</span></button>
 ${o?`<div class="body">${s.note?`<p>${esc(s.note)}</p>`:''}<h3>Unterkünfte</h3>${list(l,'stay')||'<p class="soft">Noch keine Option gesammelt.</p>'}<button class="txt" data-a="new" data-k="stay" data-id="${esc(s.id)}">Unterkunft hinzufügen</button><h3>Aktivitäten</h3>${list(l,'act')||'<p class="soft">Noch keine Idee gesammelt.</p>'}<button class="txt" data-a="new" data-k="act" data-id="${esc(s.id)}">Aktivität hinzufügen</button>${list(l,'cost')?'<h3>Sonstiges</h3>'+list(l,'cost'):''}<div><button data-a="stop" data-id="${esc(s.id)}">Stopp bearbeiten</button></div></div>`:''}</div></div>`}).join(''):'<p>Noch keine Stopps. Fügt euren ersten hinzu.</p>')},
offen(){const S=stops(),T=[],t=today(),soon=iso(add(new Date(),14));
 for(const i of D.items)if(i.status!=='booked'&&i.due)T.push({d:i.due,h:`<b>${esc(i.title)}</b><br><span class="${i.due<t?'warn':'soft'}">${i.due<t?'Überfällig seit ':'Bis '}${fd(pd(i.due))}</span>`,b:`<button data-a="item" data-id="${esc(i.id)}">Öffnen</button>`});
 T.sort((a,b)=>a.d<b.d?-1:1);const late=T.filter(x=>x.d<=soon).length;
 for(const s of S){const l=itemsOf(s.id).filter(i=>i.kind==='stay');
  if(s.nights==null)T.push({h:`<b>${esc(s.name)}</b><br><span class="soft">Anzahl Nächte festlegen</span>`,b:`<button data-a="stop" data-id="${esc(s.id)}">Festlegen</button>`});
  if(s.nights!==0&&!l.some(i=>i.status==='booked'))T.push({h:`<b>${esc(s.name)}</b><br><span class="soft">${l.length?l.length+(l.length===1?' Option':' Optionen')+', noch nichts gebucht':'Noch keine Unterkunft gesammelt'}</span>`,b:`<button data-a="goto" data-id="${esc(s.id)}">Ansehen</button>`})}
 for(const i of D.items)if(i.status==='fav'&&!i.due&&i.kind!=='stay')T.push({h:`<b>${esc(i.title)}</b><br><span class="soft">Favorit ohne Frist</span>`,b:`<button data-a="item" data-id="${esc(i.id)}">Öffnen</button>`});
 return `<h2>${T.length?T.length+(T.length===1?' Punkt ist offen':' Punkte sind offen'):'Alles entschieden'}</h2><p class="soft">${late?late+' davon in den nächsten 14 Tagen fällig oder überfällig.':'Setzt bei Einträgen eine Frist, dann stehen sie hier oben.'}</p>`+T.map(x=>`<div class="todo"><div>${x.h}</div>${x.b}</div>`).join('')},
kosten(){const S=stops(),R=[...S.map(s=>[s.name,sums(itemsOf(s.id))]),['Allgemein',sums(itemsOf())]],b=R.reduce((a,r)=>a+r[1].booked,0),f=R.reduce((a,r)=>a+r[1].fav,0),mx=Math.max(1,...R.map(r=>r[1].booked+r[1].fav)),nA=nightsAll(),lim=trip().limit,g=itemsOf();
 return `<h2>Voraussichtliche Kosten</h2><div class="big">${eur(b+f)}</div><p><b>${eur(b)}</b> gebucht, <b>${eur(f)}</b> als Favorit vorgemerkt.${lim&&nA?` Euer Limit von ${eur(lim)} pro Nacht ergibt höchstens ${eur(lim*nA)} für ${nA} Nächte.`:''}</p>
 ${R.map(([n,m])=>`<div class="bar"><div class="row"><span>${esc(n)}</span><b>${eur(m.booked+m.fav)}</b></div><i><u style="width:${m.booked/mx*100}%"></u><s style="width:${m.fav/mx*100}%"></s></i></div>`).join('')}
 <p class="soft">Blau ist gebucht, Pink ist Favorit. Ideen zählen nicht mit. Bei mehreren Unterkunftsfavoriten pro Stopp zählt der teuerste, bis eine gebucht ist.</p>
 <div class="row"><h2>Allgemein</h2><button data-a="new" data-k="cost" data-id="">Kosten hinzufügen</button></div>${['cost','act','stay'].map(k=>list(g,k)).join('')||'<p class="soft">Zum Beispiel Flüge, Mietwagen oder Versicherung.</p>'}`},
tagebuch(){const J=[...D.journal].sort((a,b)=>b.date<a.date?-1:b.date>a.date?1:(b.at||0)-(a.at||0));
 return `<div class="row"><h2>Tagebuch</h2><button class="go" data-a="entry">Eintrag schreiben</button></div><p class="soft">Text geht auch ohne Netz, Fotos brauchen Internet.</p><div class="row" style="justify-content:start"><button data-a="copy">Sicherung laden</button><button data-a="out">Abmelden</button></div>`+
 (J.length?J.map(j=>`<article class="entry"><div class="row"><h3>${fd(pd(j.date))}${D.stops.find(s=>s.id===j.stop)?', '+esc(D.stops.find(s=>s.id===j.stop).name):''}</h3><button class="txt" data-a="entry" data-id="${esc(j.id)}">Bearbeiten</button></div><p>${esc(j.text)}</p><div class="pics">${(j.photos||[]).map(p=>`<img loading="lazy" alt="Foto vom ${fd(pd(j.date))}" data-p="${esc(p)}">`).join('')}</div></article>`).join(''):'<p style="margin-top:18px">Hier landet ab dem ersten Reisetag, was ihr erlebt habt.</p>')}
};
const view=()=>V[location.hash.slice(1)]?location.hash.slice(1):'route';
function render(){document.querySelectorAll('nav a').forEach(a=>a.hash==='#'+view()?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
 if(!['stops','items','journal','settings'].every(k=>ready[k])){$('view').innerHTML='<p>Plan wird geladen …</p>';return}
 $('view').innerHTML=V[view()]();if(view()==='tagebuch')pics().catch(console.error);const S=stops(),t=trip();
 $('sum').textContent=`${t.start?fd(pd(t.start))+' bis '+fd(pd(t.end))+' '+(t.end||'').slice(0,4)+' · ':''}${S.length} Stopps · ${S.reduce((a,s)=>a+(s.km||0),0).toLocaleString('de-DE')} km`}
function say(t){$('msg').textContent=t;$('msg').hidden=!t}
const fail=()=>{const t='Nicht gespeichert. Prüft die Verbindung und ob ihr Bearbeitungsrechte habt.';say(t);const e=$('err');if(e)e.textContent=t};

// ---------- Speichern: erst aufs Handy, dann in die Datenbank ----------
const ls={get(k,d){try{return JSON.parse(localStorage.getItem('reise.'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('reise.'+k,JSON.stringify(v));return true}catch(e){console.error(e);return false}}};
let q=ls.get('q',[]),sb=null,user=null,syncing=null,again=false,online=true;
function apply(ops){for(const o of ops){const l=D[o.c],i=l.findIndex(x=>x.id===o.id);if(o.how==='del'){if(i>=0)l.splice(i,1)}else if(o.how==='up'){if(i>=0)l[i]={...l[i],...o.d}}else{const n={...o.d,id:o.id};i>=0?l[i]=n:l.push(n)}}}
async function save(ops){if(!user){fail();return false}
 const n=ops.map(([p,d,how])=>{const [c,id]=p.split('/');return{c,id,how:how||'set',d}});
 if(!ls.set('q',[...q,...n])){say('Der Speicher auf dem Handy ist voll. Nicht gespeichert.');return false}
 q.push(...n);apply(n);ls.set('D',D);say('');render();status();sync();return true}
function status(){const t=q.length?(online?'Wird übertragen …':`Offline. ${q.length===1?'1 Änderung wird':q.length+' Änderungen werden'} übertragen, sobald ihr Netz habt.`):online?'':'Offline. Ihr seht den zuletzt geladenen Stand.';$('sync').textContent=t;$('sync').hidden=!t}
function sync(){if(syncing){again=true;return syncing}
 return syncing=run().catch(e=>{console.error(e);online=false;status()}).finally(()=>{syncing=null;if(again){again=false;sync()}})}
async function run(){if(!user)return;
 while(q.length){const n=q.length,{error:e}=await sb.rpc('apply_ops',{ops:q});
  if(e){if(/^2[23]/.test(e.code||'')){q.splice(0,n);ls.set('q',q);say('Eine Änderung war ungültig und wurde verworfen.');break}return trouble(e)}
  q.splice(0,n);ls.set('q',q)}
 const all=[];for(let f=0;;f+=1000){const {data,error:e}=await sb.from('docs').select('c,id,d').order('c').order('id').range(f,f+999);if(e)return trouble(e);all.push(...data);if(data.length<1000)break}
 online=true;for(const k in D)D[k]=all.filter(r=>r.c===k).map(r=>({...r.d,id:r.id}));apply(q);ls.set('D',D);for(const k in D)ready[k]=true;render();status();if(!all.length)say('Verbunden, aber noch keine Daten. Wurde das Einrichtungsskript nach dem Anlegen der Benutzer ausgeführt?')}
function trouble(e){console.error(e);if(e.code){online=true;say(e.code==='42501'?'Kein Zugriff: Euer Benutzer ist in der Datenbank noch nicht freigeschaltet.':'Die Datenbank meldet einen Fehler ('+e.code+'). Eure Änderungen bleiben auf dem Handy gespeichert.')}else online=false;status()}
// Fotos liegen privat im Speicher und werden über befristete Links angezeigt
const urls={};
async function pics(){const now=Date.now(),need=[...new Set([...document.querySelectorAll('img[data-p]')].map(i=>i.dataset.p))].filter(p=>!(urls[p]?.t>now));
 if(need.length&&sb&&navigator.onLine){const {data}=await sb.storage.from('fotos').createSignedUrls(need,3600);for(const r of data||[])if(r.signedUrl)urls[r.path]={u:r.signedUrl,t:now+33e5}}
 document.querySelectorAll('img[data-p]').forEach(i=>{const u=urls[i.dataset.p]?.u;if(u&&i.src!==u)i.src=u})}
async function upload(blob){const p=nid()+'.jpg',{error}=await sb.storage.from('fotos').upload(p,blob,{contentType:'image/jpeg'});if(error)throw error;return p}
const nid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const F=(k,l,t,o={})=>({k,l,t,...o});
const stopOpts=()=>[['','Allgemein'],...stops().map((s,n)=>[s.id,(n+1)+'. '+s.name])];
const forms={
stop(c){const S=stops(),i=S.findIndex(s=>s.id===c.id),s=S[i]||{};const o=S.filter(x=>x.id!==c.id);
 return{t:s.id?'Stopp bearbeiten':'Neuer Stopp',v:{name:s.name,after:s.id?(S[i-1]?.id||''):(S.at(-1)?.id||''),nights:s.nights,km:s.km,h:s.min!=null?Math.floor(s.min/60):null,m:s.min!=null?s.min%60:null,note:s.note},
 f:[F('name','Ort','text',{req:1}),F('after','Kommt nach','select',{o:[['','Ganz am Anfang'],...o.map(x=>[x.id,(S.indexOf(x)+1)+'. '+x.name])]}),F('nights','Nächte (leer = offen)','number',{h:1}),F('km','Anfahrt in km','number',{h:1}),F('h','Fahrzeit Stunden','number',{h:1}),F('m','Fahrzeit Minuten','number',{h:1}),F('note','Notiz','textarea')],
 async s(v){const id=c.id||nid(),min=num(v.h)==null&&num(v.m)==null?null:(num(v.h)||0)*60+(num(v.m)||0),d={name:v.name,nights:num(v.nights),km:num(v.km),min,note:v.note},ops=[];
  const oldPrev=S[i-1]?.id||'',moved=!c.id||oldPrev!==v.after;
  if(moved){const a=o.findIndex(x=>x.id===v.after),p=o[a],n=o[a+1];d.pos=p&&n?(p.pos+n.pos)/2:p?p.pos+1:n?n.pos-1:0;
   if(c.id&&d.km===(s.km??null)&&min===(s.min??null)){d.km=null;d.min=null}
   for(const x of new Set([n?.id,c.id&&S[i+1]?.id]))if(x&&x!==id)ops.push(['stops/'+x,{km:null,min:null},'up'])}
  open.add(id);return save([['stops/'+id,d,c.id?'up':''],...ops])},
 del:()=>save([...(S[i+1]?[['stops/'+S[i+1].id,{km:null,min:null},'up']]:[]),['stops/'+c.id,null,'del']])}},
item(c){const i=D.items.find(x=>x.id===c.id)||{kind:c.k,stop:c.stop,status:c.k==='cost'?'booked':'idea'};
 return{t:c.id?'Eintrag bearbeiten':KD[c.k]+' hinzufügen',v:i,f:[F('title','Name','text',{req:1}),F('kind','Art','select',{h:1,o:Object.entries(KD)}),F('status','Status','select',{h:1,o:Object.entries(ST)}),F('stop','Stopp','select',{o:stopOpts()}),F('price','Preis in € (Unterkunft: pro Nacht)','number',{step:'0.01'}),F('due','Entscheiden bis','date'),F('url','Link','url',{ph:'https://'}),F('note','Notiz','textarea')],
 s:v=>save([['items/'+(c.id||nid()),{title:v.title,kind:v.kind,status:v.status,stop:v.stop,price:num(v.price),due:v.due,url:v.url,note:v.note},c.id?'up':'']]),del:()=>save([['items/'+c.id,null,'del']])}},
trip(){return{t:'Reisedaten',v:trip(),f:[F('start','Ankunft','date',{h:1,req:1}),F('end','Rückflug','date',{h:1,req:1}),F('limit','Limit pro Nacht in €','number')],s:v=>save([['settings/trip',{start:v.start,end:v.end,limit:num(v.limit)}]])}},
entry(c){const t=today(),now=stops().find(s=>s.from&&s.to&&iso(s.from)<=t&&t<iso(s.to)),j=D.journal.find(x=>x.id===c.id)||{date:t,stop:now?.id||''};
 return{t:c.id?'Eintrag bearbeiten':'Neuer Eintrag',v:j,f:[F('date','Tag','date',{h:1,req:1}),F('stop','Stopp','select',{h:1,o:stopOpts()}),F('text','Was ist passiert?','textarea',{rows:6}),...(true?[F('pics',j.photos?.length?'Weitere Fotos':'Fotos','file')]:[])],
 async s(v){const ph=[...(j.photos||[])];if(v.pics?.length&&!navigator.onLine){$('err').textContent='Fotos brauchen Internet. Speichert erst den Text ohne Fotos.';return false}
  try{for(const x of v.pics||[]){$('err').textContent='Foto wird hochgeladen …';ph.push(await upload(await shrink(x)))}}catch(e){console.error(e);$('err').textContent='Foto konnte nicht hochgeladen werden: '+(e.message||'unbekannter Fehler');return false}
  return save([['journal/'+(c.id||nid()),{date:v.date,stop:v.stop,text:v.text,photos:ph,at:j.at||Date.now()}]])},del:async()=>{const ok=await save([['journal/'+c.id,null,'del']]);if(ok&&j.photos?.length&&navigator.onLine)sb.storage.from('fotos').remove(j.photos).catch(console.error);return ok}}}
};
async function shrink(file){const u=URL.createObjectURL(file);try{const im=new Image();im.src=u;await im.decode();const k=Math.min(1,1600/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=im.width*k;c.height=im.height*k;c.getContext('2d').drawImage(im,0,0,c.width,c.height);return await new Promise((r,x)=>c.toBlob(b=>b?r(b):x(Error('Format nicht lesbar')),'image/jpeg',.82))}finally{URL.revokeObjectURL(u)}}
function show(c,vals){const d=forms[c.type](c);cur={c,d};const v={...d.v,...vals};$('dt').textContent=d.t;
 $('f').innerHTML=d.f.map(f=>{const id='x-'+f.k,at=`id="${id}" name="${f.k}"${f.req?' required':''}`,val=esc(v[f.k]);
 return `<label${f.h?' class="h"':''}>${f.l}${f.t==='select'?`<select ${at}>${f.o.map(([a,b])=>`<option value="${esc(a)}"${a===(v[f.k]??'')?' selected':''}>${esc(b)}</option>`).join('')}</select>`:f.t==='textarea'?`<textarea ${at} rows="${f.rows||3}">${val}</textarea>`:f.t==='file'?`<input ${at} type="file" accept="image/*" multiple>`:`<input ${at} type="${f.t}" value="${val}"${f.t==='number'?` min="0" step="${f.step||1}" inputmode="decimal"`:''}${f.ph?` placeholder="${f.ph}"`:''}>`}</label>`}).join('')+
 `<p id="err" class="warn" role="alert"></p><div class="acts"><button class="go">Speichern</button><button type="button" data-a="close">Abbrechen</button>${c.id&&d.del?'<button type="button" class="txt" data-a="del">Löschen</button>':''}</div>`;
 if(!$('dlg').open)$('dlg').showModal()}
const vals=()=>Object.fromEntries([...$('f').elements].filter(e=>e.name).map(e=>[e.name,e.type==='file'?[...e.files]:e.value.trim()]));
const close=()=>{$('dlg').close();cur=null};
$('dlg').addEventListener('close',()=>cur=null);
$('f').addEventListener('submit',async e=>{e.preventDefault();if(busy||!cur)return;busy=true;$('err').textContent='Wird gespeichert …';try{if(await cur.d.s(vals()))close()}finally{busy=false}});
document.addEventListener('click',async e=>{const b=e.target.closest('[data-a]');if(!b)return;const {a,id,k}=b.dataset;
 if(a==='toggle'){open.has(id)?open.delete(id):open.add(id);render();document.querySelector(`[data-a=toggle][data-id="${CSS.escape(id)}"]`)?.focus({preventScroll:true})}
 else if(a==='stop')show({type:'stop',id});else if(a==='item')show({type:'item',id});else if(a==='new')show({type:'item',k,stop:id});else if(a==='entry')show({type:'entry',id});
 else if(a==='goto'){open.add(id);location.hash='route';render();document.querySelector(`[data-a=toggle][data-id="${CSS.escape(id)}"]`)?.scrollIntoView({block:'center'})}
 else if(a==='close')close();
 else if(a==='del'){if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Wirklich löschen?';return}if(!busy){busy=true;try{if(await cur.d.del())close()}finally{busy=false}}}
 else if(a==='copy')copy();else if(a==='out')out(b)});
document.addEventListener('change',e=>{const id=e.target.dataset?.s;if(id)save([['items/'+id,{status:e.target.value},'up']]).then(ok=>ok||render())});
$('trip').onclick=()=>ready.settings&&show({type:'trip'});addEventListener('hashchange',()=>{render();scrollTo(0,Math.min(scrollY,$('view').offsetTop-70))});
function copy(){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(D,null,1)],{type:'application/json'}));a.download='Reise-Sicherung-'+today()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6e4)}
async function out(b){if(q.length&&!b.dataset.sure){b.dataset.sure=1;b.textContent=q.length+' Änderungen gehen verloren. Trotzdem abmelden?';return}
 await sb.auth.signOut({scope:'local'});q=[];for(const k of ['q','D'])localStorage.removeItem('reise.'+k);location.reload()}
// ---------- Start ----------
function gate(){$('login').hidden=!!user;for(const i of ['nav','trip','view'])$(i).hidden=!user}
let started=false;
function enter(u){user=u;gate();if(started)return;started=true;
 const c=ls.get('D',null);if(c){for(const k in D){D[k]=c[k]||[];ready[k]=true}}
 render();sync();let t;const soon=()=>{clearTimeout(t);t=setTimeout(sync,400)};
 sb.channel('docs').on('postgres_changes',{event:'*',schema:'public',table:'docs'},soon).subscribe();
 addEventListener('online',soon);document.addEventListener('visibilitychange',()=>document.hidden||soon());setInterval(()=>{if(q.length)sync()},3e4);
 navigator.storage?.persist?.().catch(()=>{})}
$('login').addEventListener('submit',async e=>{e.preventDefault();$('lerr').textContent='';const {data,error}=await sb.auth.signInWithPassword({email:$('mail').value.trim(),password:$('pw').value});
 if(error)$('lerr').textContent=/invalid/i.test(error.message)?'E-Mail oder Passwort stimmt nicht.':'Anmeldung nicht möglich: '+error.message;else{$('pw').value='';enter(data.user)}});
(async()=>{if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(console.error);
 const c=window.CONFIG||{};if(!/^https:/.test(c.url||'')||/^HIER/.test(c.key||'HIER')){say('Fast fertig: Tragt in der Datei config.js noch Project URL und Publishable Key ein.');return}
 if(/^sb_secret_/.test(c.key)){say('Achtung: In config.js steht ein geheimer Schlüssel. Sofort in Supabase löschen und den Publishable Key eintragen.');return}
 sb=supabase.createClient(c.url,c.key);
 // Ohne Netz kann die Sitzung nicht erneuert werden. Dann zeigen wir den gespeicherten Stand.
 const kept=ls.get('user',null);sb.auth.onAuthStateChange((ev,s)=>{if(s?.user)ls.set('user',{id:s.user.id});if(ev==='SIGNED_OUT'){ls.set('user',null);user=null;gate()}});
 if(!navigator.onLine&&kept)return enter(kept);
 const {data}=await sb.auth.getSession();if(data.session)enter(data.session.user);else if(kept&&ls.get('D',null)&&!navigator.onLine)enter(kept);else gate()})();
}
