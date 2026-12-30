// Reiseplaner: Oberfläche, Offline-Speicher und Abgleich mit Supabase
{
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const D={stops:[],items:[],journal:[],settings:[]},ready={};
let cur=null,busy=false,openStop=null,seg='stay',drag=null,undo=null;
const ST={idea:'Vorschlag',fav:'Favorit',booked:'Gebucht'},SA={idea:'Idee',fav:'Machen wir',booked:'Gebucht'},KD={stay:'Unterkunft',act:'Aktivität',cost:'Weitere Kosten'};
const eur=n=>new Intl.NumberFormat('de-DE',{style:'currency',currency:'EUR',maximumFractionDigits:n%1?2:0}).format(n);
const eur2=n=>new Intl.NumberFormat('de-DE',{style:'currency',currency:'EUR'}).format(n);
// Beträge mit Komma oder Punkt lesen: 1.234,50 und 1,234.50 und 412.5
const money=v=>{v=String(v??'').replace(/[€\s]|EUR/g,'');if(!v)return null;const c=v.lastIndexOf(','),p=v.lastIndexOf('.');if(c>=0&&p>=0)v=c>p?v.replace(/\./g,'').replace(',','.'):v.replace(/,/g,'');else if(c>=0)v=v.replace(',','.');else if(/^\d{1,3}(\.\d{3})+$/.test(v))v=v.replace(/\./g,'');return /^\d+(\.\d+)?$/.test(v)?Math.round(v*100)/100:NaN};
const FOOD={'':'Unklar',yes:'Inklusive',extra:'Kostet extra',no:'Nicht dabei'},REF={'':'Unklar',free:'Kostenlos möglich',no:'Nicht erstattbar'},HOW={'':'Unklar',site:'Vor Ort',ahead:'Im Voraus'};
const pd=s=>{const m=/^(\d{4})-(\d\d)-(\d\d)$/.exec(s||'');return m?new Date(+m[1],m[2]-1,+m[3]):null};
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const add=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);
const day=(d,o={day:'numeric',month:'short'})=>{d=typeof d==='string'?pd(d):d;return d?d.toLocaleDateString('de-DE',o):''};
const L={day:'numeric',month:'long'},fd=d=>day(d,{weekday:'short',day:'numeric',month:'short'});
const dur=m=>m<60?m+' Min.':Math.floor(m/60)+' Std.'+(m%60?' '+m%60+' Min.':'');
const num=v=>v===''||v==null||!isFinite(v)?null:+v,nn=n=>n+(n===1?' Nacht':' Nächte');
const today=()=>iso(new Date());
const trip=()=>D.settings.find(x=>x.id==='trip')||{};
const diff=(a,b)=>a&&b?Math.round((pd(b)-pd(a))/864e5):null;
const nightsAll=()=>diff(trip().start,trip().end);

// ---------- Orte: Fotos, Lage und Fahrzeiten ----------
const GEO={'kapstadt':[-33.92,18.42],'cape town':[-33.92,18.42],'swellendam':[-34.02,20.44],'plettenberg':[-34.05,23.37],'addo':[-33.5,25.75],'oudtshoorn':[-33.59,22.2],'franschhoek':[-33.91,19.12],'stellenbosch':[-33.93,18.86],'paarl':[-33.73,18.96],'hermanus':[-34.42,19.24],'gansbaai':[-34.58,19.35],'montagu':[-33.79,20.12],'robertson':[-33.8,19.88],'knysna':[-34.04,23.05],'wilderness':[-33.99,22.58],'george':[-33.96,22.46],'mossel bay':[-34.18,22.15],'witsand':[-34.4,20.84],'agulhas':[-34.83,20.0],'arniston':[-34.67,20.23],'de hoop':[-34.46,20.4],'storms river':[-33.97,23.89],'tsitsikamma':[-33.97,23.89],'jeffreys bay':[-34.05,24.92],'st francis':[-34.17,24.83],'port elizabeth':[-33.96,25.6],'gqeberha':[-33.96,25.6],'graaff':[-32.25,24.54],'prince albert':[-33.22,22.03],'barrydale':[-33.9,20.72],'tulbagh':[-33.29,19.14],'simon':[-34.19,18.43],'langebaan':[-33.09,18.03],'paternoster':[-32.81,17.89],'nature':[-33.98,23.56],'natures valley':[-33.98,23.56],'johannesburg':[-26.2,28.05],'durban':[-29.86,31.02],'east london':[-33.02,27.91]};
const TOWNS=['Addo','Barrydale','Franschhoek','Gansbaai','Gqeberha (Port Elizabeth)','Hermanus','Jeffreys Bay','Kapstadt','Knysna','Langebaan','Montagu','Mossel Bay','Oudtshoorn','Paternoster','Plettenberg Bay','Prince Albert','Robertson','Stellenbosch','Storms River','Swellendam','Tulbagh','Wilderness'];
const place=n=>{n=String(n||'').toLowerCase();const k=Object.keys(GEO).find(k=>new RegExp('(^|[^a-zäöü])'+k).test(n));return k==='cape town'?'kapstadt':k};
const PIC={kapstadt:'kapstadt',simon:'kapstadt',swellendam:'swellendam',plettenberg:'plett',addo:'addo',oudtshoorn:'oudtshoorn',franschhoek:'weinland',stellenbosch:'weinland',paarl:'weinland'};
const img=s=>(PIC[place(s.name)]||'oudtshoorn')+'.jpg';
const bg=s=>`style="background-image:url(${img(s)})"${s.photo?` data-p="${esc(s.photo)}"`:''}`;
const LEG={'kapstadt|swellendam':[220,150],'plettenberg|swellendam':[310,210],'addo|plettenberg':[300,210],'oudtshoorn|plettenberg':[150,120],'franschhoek|oudtshoorn':[350,255],'franschhoek|kapstadt':[80,75]};
// Eigene Angabe zuerst, sonst bekannte Strecke, sonst Schätzung aus der Lage (Umweg 1,35 und 75 km/h)
function leg(p,s){if(!p)return null;if(s.km!=null||s.min!=null)return{km:s.km,min:s.min};const a=place(p.name),b=place(s.name);if(!a||!b)return{};if(a===b)return{km:0,min:0};
 const k=LEG[[a,b].sort().join('|')];if(k)return{km:k[0],min:k[1]};
 const r=Math.PI/180,[x,y]=GEO[a],[u,v]=GEO[b],h=Math.sin((u-x)*r/2)**2+Math.cos(x*r)*Math.cos(u*r)*Math.sin((v-y)*r/2)**2,km=Math.max(10,Math.round(12742*Math.asin(Math.sqrt(h))*1.35/10)*10);
 return{km,min:Math.max(15,Math.round(km/75*4)*15),est:true}}
const legText=l=>l.min===0&&l.km===0?'Kein Ortswechsel':l.min==null&&l.km==null?'Fahrzeit offen':[l.min!=null?'ca. '+dur(l.min)+' Fahrt':'',l.km!=null?l.km+' km':''].filter(Boolean).join(', ')+(l.est?' (geschätzt)':'');
const gmaps=(a,b)=>`https://www.google.com/maps/dir/?api=1&travelmode=driving&origin=${encodeURIComponent(a+', South Africa')}&destination=${encodeURIComponent(b+', South Africa')}`;

function stops(){let d=pd(trip().start),p=null;return [...D.stops].sort((a,b)=>a.pos-b.pos).map(s=>{const o={...s,from:d?iso(d):'',to:''};o.leg=leg(p,s);p=s;if(d&&s.nights!=null){d=add(d,s.nights);o.to=iso(d)}else d=null;return o})}
const range=s=>s.from?(s.to?day(s.from)+' bis '+day(s.to):'ab '+day(s.from)):'Datum offen';

// ---------- Kosten ----------
const stays=id=>D.items.filter(i=>i.kind==='stay'&&i.stop===id);
const rank={booked:0,fav:1,idea:2};
const chosen=s=>{const l=stays(s.id).filter(i=>i.status!=='idea').sort((a,b)=>rank[a.status]-rank[b.status]||(cost(b,s)||0)-(cost(a,s)||0));return l[0]};
const nightsOf=(i,s)=>diff(i.from,i.to)||s?.nights||null;
function cost(i,s){if(i.kind!=='stay')return i.price??null;if(i.total!=null)return i.total;s||=D.stops.find(x=>x.id===i.stop);return i.price!=null&&s?.nights!=null?i.price*s.nights:null}
function sum(){const S=stops(),l=[];for(const s of S){const c=chosen(s);if(c)l.push({i:c,s,c:cost(c,s)})}
 for(const i of D.items)if(i.kind==='cost'||i.kind==='act'&&i.status!=='idea'&&i.price!=null)l.push({i,s:null,c:cost(i)});
 const t=l.reduce((a,x)=>a+(x.c||0),0),need=S.filter(s=>s.nights!==0),ok=need.filter(s=>chosen(s)?.status==='booked');
 return{S,l,total:t,paid:l.reduce((a,x)=>a+(x.i.paid?x.c||0:0),0),need:need.length,booked:ok.length}}
// Passt die Buchung noch zum Stopp?
function clash(i,s){if(!s)return'';if(i.from&&i.to){if(s.from&&s.to&&(i.from!==s.from||i.to!==s.to))return`Unterkunft gilt ${day(i.from)} bis ${day(i.to)}, euer Stopp ist ${range(s)}.`;const n=diff(i.from,i.to);if(!s.from&&s.nights!=null&&n!==s.nights)return`Unterkunft gilt für ${nn(n)}, geplant sind ${s.nights}.`}return''}
const clashes=()=>stops().map(s=>({s,i:chosen(s)})).filter(x=>x.i&&clash(x.i,x.s));

// ---------- Ansichten ----------
const burger=()=>`<button class="round" data-a="menu" aria-label="Menü öffnen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>`;
const hero=(p,t,s,c='')=>`<div class="hero ${c}" style="background-image:url(${p}.jpg)">${burger()}<h1>${t}</h1>${s?`<p>${s}</p>`:''}</div>`;
const LAND='M385.0 -5.0L385.0 89.0L382.5 90.1L382.0 90.1L381.7 90.4L381.4 91.3L381.1 91.5L380.2 91.7L376.3 93.7L374.6 94.1L372.8 94.2L369.3 93.7L368.1 93.7L367.3 94.1L366.5 94.2L365.6 93.8L364.0 92.9L358.3 91.8L352.6 91.4L348.9 92.0L345.4 93.1L342.2 94.7L340.9 95.7L339.8 97.1L339.0 98.7L338.3 101.6L338.3 102.8L338.4 103.4L339.2 103.7L339.5 104.1L339.6 104.5L340.9 105.4L341.6 106.7L342.1 107.1L341.9 107.5L341.9 107.6L341.8 107.8L340.4 107.4L339.5 107.7L338.6 108.2L337.5 108.5L336.2 108.4L334.0 107.6L332.8 107.4L330.7 107.7L329.6 107.7L328.4 107.0L327.0 106.8L325.5 105.7L324.0 105.1L320.4 104.1L316.6 104.0L312.8 104.5L310.3 105.3L309.3 105.8L308.7 106.6L309.3 108.7L308.8 109.7L308.0 110.6L307.6 110.9L305.6 112.7L305.3 113.5L305.5 114.1L305.9 114.4L306.2 114.7L306.4 115.0L306.2 115.5L305.6 116.1L305.3 116.4L305.0 116.4L304.4 115.7L303.6 115.4L300.8 115.3L298.3 114.7L297.4 114.5L294.7 115.0L293.9 115.0L290.3 114.0L288.4 113.1L286.9 111.7L286.2 111.5L281.0 110.8L280.2 110.4L279.6 110.0L276.9 108.8L269.5 108.1L268.5 107.9L266.7 107.3L262.2 106.8L254.7 105.1L252.7 105.1L245.9 106.7L245.0 107.1L244.2 107.6L243.5 108.3L243.2 109.4L243.5 110.4L244.1 111.1L245.1 111.3L245.1 111.6L230.6 110.3L230.3 109.9L230.1 108.5L230.0 108.1L228.7 108.0L228.1 107.8L227.8 107.4L228.0 108.2L228.3 108.5L228.7 108.6L229.0 109.0L229.5 109.7L229.5 110.1L229.2 110.4L229.0 110.2L228.4 109.9L227.2 109.8L226.6 110.0L226.3 110.2L225.9 110.3L225.2 110.3L221.8 109.2L220.5 108.3L219.9 108.1L219.5 107.9L219.2 107.1L219.0 106.6L219.0 106.3L219.3 106.1L219.9 106.1L219.3 105.5L218.4 105.2L216.4 105.1L216.9 105.7L217.5 106.5L218.1 107.1L218.9 107.4L218.1 107.7L217.0 107.5L212.3 105.8L211.4 105.7L210.4 105.7L209.4 105.9L208.8 106.3L206.6 108.0L204.9 108.9L203.1 109.3L199.1 108.9L197.3 109.0L193.6 109.8L192.9 110.3L192.1 110.8L190.9 112.1L190.3 113.2L190.6 114.0L191.2 114.6L192.0 115.0L191.4 115.5L190.5 115.8L185.0 116.7L183.5 117.3L182.4 118.5L182.3 119.3L182.4 121.0L182.1 121.5L181.2 123.1L181.0 123.2L178.5 124.7L176.8 125.3L175.0 125.7L173.1 125.8L168.7 124.8L167.1 123.9L166.2 123.6L165.2 123.8L163.4 124.6L162.0 124.8L161.7 125.1L161.6 125.4L161.3 125.8L161.0 126.0L158.3 127.2L156.4 127.5L154.6 127.3L147.6 124.8L145.9 124.4L141.8 124.0L139.9 124.2L138.2 125.1L138.5 125.1L136.1 125.8L135.3 126.1L136.4 126.4L137.4 127.1L137.9 128.2L137.6 129.2L136.8 129.5L129.4 128.2L123.5 129.0L121.6 129.8L120.1 131.0L117.8 134.1L117.1 134.8L116.3 135.2L115.7 135.2L115.4 135.6L115.1 136.0L114.8 136.5L114.3 136.7L113.0 137.2L112.4 137.7L111.6 138.4L110.9 139.3L110.7 140.1L110.2 140.0L109.2 140.3L107.5 141.0L104.3 143.3L103.1 144.9L103.7 146.2L103.7 146.5L103.1 146.7L101.9 147.4L101.3 147.5L100.5 147.4L99.9 147.2L99.3 146.9L96.7 144.9L96.1 144.3L95.4 143.9L88.5 144.1L87.9 144.3L87.3 145.0L86.7 145.1L86.2 145.1L85.9 144.7L85.8 144.4L85.5 144.1L83.4 142.8L80.2 139.6L78.0 138.4L77.3 137.9L76.7 137.0L75.9 136.4L74.8 136.4L73.9 136.6L73.0 137.2L72.7 137.0L72.4 136.9L72.0 137.0L71.7 137.2L71.8 136.7L74.2 133.3L74.5 132.7L74.2 131.3L73.6 129.7L72.7 128.2L72.0 127.1L71.4 126.7L70.7 126.5L67.9 127.1L65.3 127.0L64.7 126.8L64.1 126.3L63.3 124.8L62.7 124.4L62.7 124.1L63.8 123.8L64.2 123.1L64.5 122.0L65.0 120.9L64.2 121.3L63.3 123.0L62.8 123.4L59.7 123.1L59.0 123.2L57.8 123.6L53.7 124.3L52.8 124.9L52.7 125.4L52.2 125.4L51.8 125.4L51.4 125.1L51.0 124.5L51.0 124.0L51.4 123.4L51.1 121.7L51.1 121.3L51.1 120.7L51.4 120.5L51.6 120.3L51.9 119.9L52.4 118.9L52.2 118.2L51.6 116.4L51.6 115.4L51.9 115.0L52.5 114.5L53.1 113.7L51.3 110.9L50.7 110.6L48.1 109.9L44.2 109.6L40.4 109.7L39.8 110.0L39.3 110.3L37.8 110.9L37.0 111.5L36.7 111.8L36.3 112.3L35.6 113.0L35.5 113.3L35.5 114.0L35.5 114.5L35.8 114.8L36.1 115.0L36.3 115.4L36.9 117.5L37.0 117.9L37.0 118.4L36.6 121.8L36.7 122.8L37.5 123.4L36.7 123.6L35.6 123.1L34.7 122.1L34.0 121.3L33.1 119.3L32.9 118.7L32.9 118.4L33.1 117.7L33.2 117.3L33.1 117.1L32.9 117.0L32.8 116.9L32.6 116.7L32.2 115.5L31.9 114.9L30.6 114.5L30.2 114.0L30.2 113.3L30.2 112.6L30.6 112.2L30.9 112.1L31.2 111.9L31.4 111.1L31.4 110.4L31.5 109.8L31.7 109.3L32.0 108.8L31.4 108.9L31.1 109.0L30.8 109.2L30.2 108.2L30.2 107.5L30.5 106.8L31.1 106.1L31.7 105.1L32.2 103.4L32.6 102.2L34.0 101.1L35.6 101.2L36.9 101.0L37.5 99.1L37.3 98.2L36.6 96.9L36.3 96.2L36.3 95.2L35.0 90.7L34.0 88.5L33.8 87.6L33.4 87.3L31.4 84.9L30.8 84.5L30.3 84.2L30.2 83.7L30.2 81.7L30.2 80.6L29.9 79.7L28.8 78.0L27.6 76.7L23.0 73.5L23.5 72.7L23.2 71.6L22.1 69.7L21.7 68.4L20.6 66.9L20.5 66.4L20.0 65.7L18.2 63.9L17.4 63.5L16.5 63.1L15.9 62.3L15.4 61.4L15.0 60.7L16.1 60.1L16.7 60.0L17.1 60.2L17.4 60.8L17.7 61.3L18.0 61.8L18.5 62.1L18.3 62.7L18.6 63.1L19.7 64.0L20.5 65.2L21.1 65.7L21.7 65.9L22.3 65.5L22.1 65.0L21.2 64.0L20.9 63.6L20.9 62.8L20.8 62.4L20.6 62.3L20.2 62.3L19.9 62.1L18.9 61.1L18.6 60.7L18.5 60.2L18.6 58.0L18.5 57.2L17.9 56.3L16.8 55.8L15.6 55.7L14.4 55.9L14.7 56.7L15.0 57.0L14.5 57.0L14.1 57.3L13.2 58.0L12.7 57.4L12.6 56.9L12.4 56.5L12.4 56.0L12.3 55.6L12.0 55.2L11.8 54.6L12.1 53.8L11.8 53.5L11.3 52.0L11.0 50.8L11.0 50.5L11.2 50.1L11.6 49.5L11.8 48.9L11.6 48.3L10.6 47.0L10.4 46.8L10.3 46.6L10.3 46.2L10.4 46.1L10.7 46.2L11.0 46.2L11.2 46.0L11.3 45.9L12.0 45.3L12.3 45.1L12.6 45.1L12.6 44.9L12.7 44.6L12.7 44.3L12.9 43.9L12.7 42.3L12.9 41.7L13.5 41.3L14.5 40.8L15.4 40.6L16.2 40.7L15.7 41.0L16.4 41.8L18.5 43.7L20.3 44.5L21.8 44.1L23.3 43.0L28.4 37.8L29.4 35.8L30.0 33.9L30.9 29.8L31.1 27.9L30.9 24.3L30.6 23.5L30.2 22.4L30.5 21.6L31.4 20.2L31.5 18.2L30.0 11.6L29.6 6.2L28.8 4.0L28.5 2.9L28.7 0.7L28.5 -0.3L28.1 -1.4L27.6 -2.1L27.1 -3.0L26.8 -3.7L26.8 -4.1L26.8 -4.5L26.8 -5.0Z';
const V={
reise(){const m=sum(),t=trip(),left=diff(today(),t.start),nx=m.l.filter(x=>x.i.pay&&!x.i.paid&&x.c).sort((a,b)=>a.i.pay<b.i.pay?-1:1)[0];
 const now=m.S.find(s=>s.from&&s.to&&s.from<=today()&&today()<s.to);
 return hero('plett',left>0?(left===1?'Morgen geht es':'Noch '+left+' Tage bis')+' '+(left===1?'nach Südafrika':'Südafrika'):now?'Heute in '+esc(now.name):'Südafrika',t.start?day(t.start,L)+' bis '+day(t.end,{...L,year:'numeric'}):'','big')+
 `<a class="pay" href="#kosten" style="color:inherit;text-decoration:none"><small>Voraussichtliche Kosten</small><b>${eur(m.total)}</b><span class="bar"><i style="width:${m.need?m.booked/m.need*100:0}%"></i></span><small>${m.booked} von ${m.need} Unterkünften gebucht${nx?`. Nächste Zahlung: ${eur(nx.c)} bis ${day(nx.i.pay)}`:''}</small></a>
 <div class="pad" style="padding-top:46px"><div class="row"><h2>Eure Route</h2><a class="btn lite sm" style="display:grid;place-items:center;text-decoration:none" href="#anpassen">Anpassen</a></div><div class="stops">${m.S.map((s,i)=>{const c=chosen(s),k=stays(s.id).length,bad=c&&clash(c,s),p=c&&cost(c,s);
 return (i?`<div class="leg">${legText(s.leg)}</div>`:'')+`<button class="stop" data-a="open" data-id="${esc(s.id)}" ${bg(s)}><span class="tag ${bad?'bad':c?.status==='booked'?'ok':''}">${bad?'Datum prüfen':c?.status==='booked'?'Gebucht':c?'Favorit gewählt':k?k+(k===1?' Vorschlag':' Vorschläge'):s.nights===0?'Durchreise':'Unterkunft fehlt'}</span><span class="t"><b>${esc(s.name)}</b>${range(s)}, ${s.nights==null?'Nächte offen':nn(s.nights)}${p!=null?', '+eur(p):''}</span></button>`}).join('')}</div>${m.S.length?'':'<p>Noch keine Stopps.</p>'}<button class="btn lite wide" style="margin-top:18px" data-a="stop">Stopp hinzufügen</button></div>`},
anpassen(){const S=stops(),nA=nightsAll(),used=S.reduce((a,s)=>a+(s.nights||0),0),un=S.filter(s=>s.nights==null).length,r=nA==null?null:nA-used,bad=clashes();
 return hero('oudtshoorn','Route anpassen','Am Griff ziehen, Nächte mit Plus und Minus')+`<div class="pad">${r==null?'':`<p><b>${r===0?`Alle ${nA} Nächte sind verteilt.`:r>0?`${r} von ${nA} Nächten sind noch frei.`:`<span class="warn">${-r} ${r===-1?'Nacht':'Nächte'} zu viel, der Rückflug ist am ${day(trip().end,L)}.</span>`}</b></p>`}
 ${un&&r>=un?`<div class="note">${un} Stopps haben noch keine Nächte.<br><button class="btn sm" style="color:var(--ink)" data-a="spread">Freie Nächte verteilen</button></div>`:''}
 ${bad.length?`<div class="note"><b class="warn">Bitte prüfen</b>${bad.map(x=>`<br>${esc(x.s.name)}: ${clash(x.i,x.s)}`).join('')}</div>`:''}
 <ol id="order">${S.map((s,i)=>`<li data-id="${esc(s.id)}"><button class="grip" aria-label="${esc(s.name)} verschieben, Pfeiltasten hoch und runter"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h16M4 16h16"/></svg></button><button class="g" data-a="stop" data-id="${esc(s.id)}"><b>${esc(s.name)}</b><span class="s">${range(s)}</span>${i?`<span class="s">${legText(s.leg).replace(' Fahrt','').replace(' (geschätzt)','')}</span>`:''}</button><span class="step"><button data-a="night" data-id="${esc(s.id)}" data-n="-1" aria-label="Eine Nacht weniger in ${esc(s.name)}">−</button><span>${s.nights??'?'}<small>${s.nights===1?'Nacht':'Nächte'}</small></span><button data-a="night" data-id="${esc(s.id)}" data-n="1" aria-label="Eine Nacht mehr in ${esc(s.name)}">+</button></span></li>`).join('')}</ol>
 <button class="btn hot wide" data-a="stop">Stopp hinzufügen</button><p class="s" style="margin-top:14px">Tippt auf einen Namen, um Ort, Fahrzeit, Notiz oder Foto zu ändern oder den Stopp zu löschen. Daten, Karte und Fahrzeiten passen sich an. Preise bleiben, wie sie sind, und falsche Buchungsdaten werden markiert.</p></div>`},
karte(){const S=stops(),km=S.reduce((a,s)=>a+(s.leg?.km||0),0),mi=S.reduce((a,s)=>a+(s.leg?.min||0),0),open=S.filter(s=>s.leg&&s.leg.min==null).length;
 const P=S.map((s,i)=>{const g=GEO[place(s.name)];return g?{s,n:i+1,x:35+42.1*(g[1]-18.42),y:102-51*(g[0]+33.92)}:null}),off=S.filter((s,i)=>!P[i]||P[i].x<8||P[i].x>372||P[i].y<8||P[i].y>157);
 const Q=P.filter(p=>p&&!off.includes(p.s));let path='';for(let i=1;i<Q.length;i++){const a=Q[i-1],b=Q[i],dx=b.x-a.x,dy=b.y-a.y;path+=`M${a.x.toFixed(1)} ${a.y.toFixed(1)}Q${((a.x+b.x)/2-dy*.16).toFixed(1)} ${((a.y+b.y)/2+dx*.16).toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`}
 const G=new Map;for(const q of Q){const k=place(q.s.name);G.has(k)?G.get(k).n.push(q.n):G.set(k,{...q,n:[q.n],t:q.s.name.replace(/ Bay$/,'')})}
 const box=[],lab=[...G.values()].map(g=>{const t=g.t.slice(0,16),w=t.length*6.4+4;let b=null;for(const [dx,dy] of [[0,24],[0,-15],[0,36],[0,-28],[0,48],[0,-40],[w/2+10,4],[-w/2-10,4],[w/2+4,20]]){const x=Math.min(378-w/2,Math.max(w/2+2,g.x+dx)),y=g.y+dy,r=[x-w/2,y-11,x+w/2,y+3];if(y<12||y>162)continue;b??={x,y,r};if(!box.some(o=>r[0]<o[2]&&r[2]>o[0]&&r[1]<o[3]&&r[3]>o[1])&&![...G.values()].some(o=>o!==g&&o.x+7>r[0]&&o.x-7<r[2]&&o.y+7>r[1]&&o.y-7<r[3])){b={x,y,r};break}}box.push(b.r);return{g,t,...b}});
 return hero('weinland',km.toLocaleString('de-DE')+' km',dur(mi)+' reine Fahrzeit, geschätzt')+`<div class="pad" style="padding-top:8px"><div class="map"><svg viewBox="0 0 380 165" role="img" aria-label="Karte eurer Route"><path d="${LAND}" fill="var(--land)"/><path d="${path}" fill="none" stroke="var(--hot)" stroke-width="2.6" stroke-linecap="round"/>${lab.map(({g,t,x,y})=>`<circle cx="${g.x}" cy="${g.y}" r="5.5" fill="var(--bg)" stroke="var(--ink)" stroke-width="3"/><text x="${x}" y="${y}" text-anchor="middle">${esc(t)}</text>`).join('')}</svg></div>
 <p class="s" style="margin-top:10px">Die Linien zeigen die Reihenfolge, nicht die Straße.${off.length?` Nicht auf der Karte: ${off.map(s=>esc(s.name)).join(', ')}.`:''}${open?` ${open===1?'Eine Fahrzeit fehlt':open+' Fahrzeiten fehlen'} noch.`:''}</p><h2 style="margin-top:28px">Etappen</h2>${S.slice(1).map((s,i)=>`<a class="li" target="_blank" rel="noopener" href="${gmaps(S[i].name,s.name)}"><img src="${img(s)}" alt=""${s.photo?` data-p="${esc(s.photo)}"`:''}><span class="g"><b>${esc(S[i].name)} nach ${esc(s.name)}</b><span class="s">${s.from?day(s.from)+', ':''}${legText(s.leg)}. In Google Maps öffnen</span></span></a>`).join('')}</div>`},
kosten(){const m=sum(),lim=trip().limit,miss=m.S.filter(s=>s.nights!==0&&!chosen(s)).length;let sn=0,sc=0;for(const x of m.l)if(x.s&&x.c!=null){const n=nightsOf(x.i,x.s);if(n){sn+=n;sc+=x.c}}
 const due=m.l.filter(x=>x.c).sort((a,b)=>(a.i.pay||'9')<(b.i.pay||'9')?-1:1),extra=D.items.filter(i=>i.kind==='cost'),lost=D.items.filter(i=>i.kind!=='cost'&&!D.stops.some(s=>s.id===i.stop));
 return hero('kapstadt','Kosten','Gebuchte Unterkünfte, Favoriten und weitere Kosten')+`<div class="pad"><p class="s">Voraussichtlich gesamt</p><div class="sum">${eur(m.total)}</div><p class="s">${sn?`Unterkünfte im Schnitt ${eur(Math.round(sc/sn))} pro Nacht${lim?`, euer Limit ist ${eur(lim)}`:''}. `:''}${miss?`${miss===1?'Eine Unterkunft fehlt':miss+' Unterkünfte fehlen'} noch in der Summe.`:''}</p>
 <div class="duo"><div><small>Schon bezahlt</small><b>${eur(m.paid)}</b></div><div><small>Noch zu zahlen</small><b>${eur(m.total-m.paid)}</b></div></div>
 <h2>Zahlungen</h2>${due.map(x=>`<div class="li"><button class="g" data-a="item" data-id="${esc(x.i.id)}"><b>${esc(x.i.title)}</b><span class="s">${x.i.pay?`<span class="${!x.i.paid&&x.i.pay<today()?'warn':''}">Zahlung bis ${day(x.i.pay,L)}</span>`:'Kein Zahlungsziel'}${x.i.kind==='stay'&&x.i.status==='fav'?', noch nicht gebucht':''}</span></button><span class="amt">${eur2(x.c)}</span><button class="chk ${x.i.paid?'on':''}" data-a="paid" data-id="${esc(x.i.id)}" aria-pressed="${!!x.i.paid}">${x.i.paid?'Bezahlt':'Offen'}</button></div>`).join('')||'<p class="s" style="margin-top:8px">Sobald ihr eine Unterkunft als Favorit oder gebucht markiert, steht sie hier.</p>'}
 <h2 style="margin-top:30px">Flug, Auto und mehr</h2>${extra.map(e=>`<button class="li" data-a="item" data-id="${esc(e.id)}"><span class="g"><b>${esc(e.title)}</b></span><span class="amt">${e.price==null?'<span class="warn">Preis eintragen</span>':eur2(e.price)}</span></button>`).join('')}<button class="btn lite wide" style="margin-top:16px" data-a="new" data-k="cost">Kosten hinzufügen</button>
 ${lost.length?`<h2 style="margin-top:30px">Ohne Stopp</h2><p class="s">Ihr Stopp wurde gelöscht. Tippt darauf, um sie neu zuzuordnen.</p>${lost.map(e=>`<button class="li" data-a="item" data-id="${esc(e.id)}"><span class="g"><b>${esc(e.title)}</b><span class="s">${KD[e.kind]}</span></span></button>`).join('')}`:''}</div>`},
offen(){const T=todos();return hero('swellendam',T.length?T.length+(T.length===1?' Punkt ist offen':' Punkte sind offen'):'Alles erledigt','')+`<div class="pad" style="padding-top:8px">${T.map(x=>`<button class="li" data-a="${x.a}" data-id="${esc(x.id)}"><span class="g"><b>${esc(x.t)}</b><span class="s">${x.w?`<span class="warn">${x.h}</span>`:x.h}</span></span><span class="amt">${x.d?day(x.d):''}</span></button>`).join('')}</div>`},
tagebuch(){const J=[...D.journal].sort((a,b)=>b.date<a.date?-1:b.date>a.date?1:(b.at||0)-(a.at||0));
 return hero('addo','Euer Tagebuch','Fotos und Notizen, Tag für Tag')+`<div class="pad"><button class="btn hot wide" data-a="entry">Eintrag schreiben</button><p class="s" style="margin-top:10px">Text geht auch ohne Netz, Fotos brauchen Internet.</p>${J.map(j=>{const s=D.stops.find(s=>s.id===j.stop);return `<article class="entry"><div class="row"><h3>${fd(j.date)}${s?', '+esc(s.name):''}</h3><button class="s" style="min-height:44px" data-a="entry" data-id="${esc(j.id)}">Bearbeiten</button></div><p>${esc(j.text)}</p><div class="pics">${(j.photos||[]).map(p=>`<img loading="lazy" alt="Foto vom ${fd(j.date)}" data-p="${esc(p)}">`).join('')}</div></article>`}).join('')}</div>`}
};
function todos(){const T=[],t=today(),S=stops();
 for(const x of clashes())T.push({a:'open',id:x.s.id,t:x.s.name+': Datum prüfen',h:clash(x.i,x.s),w:1,d:''});
 for(const x of sum().l)if(x.c&&x.i.pay&&!x.i.paid)T.push({a:'item',id:x.i.id,t:x.i.title,h:eur(x.c)+' zahlen',w:x.i.pay<t,d:x.i.pay});
 for(const s of S){const c=chosen(s);if(c?.status==='fav'&&c.cancel)T.push({a:'open',id:s.id,t:c.title,h:'Nur bis dahin kostenlos stornierbar, noch nicht gebucht',d:c.cancel})}
 for(const i of D.items)if(i.due&&i.status!=='booked')T.push({a:'item',id:i.id,t:i.title,h:'Entscheiden',w:i.due<t,d:i.due});
 T.sort((a,b)=>(a.d||'0')<(b.d||'0')?-1:1);
 for(const s of S){if(s.nights==null)T.push({a:'stop',id:s.id,t:s.name,h:'Nächte festlegen'});if(s.nights!==0&&chosen(s)?.status!=='booked')T.push({a:'open',id:s.id,t:s.name,h:stays(s.id).length?'Unterkunft noch nicht gebucht':'Noch keine Unterkunft gesammelt'})}
 for(const i of D.items)if(i.kind==='cost'&&i.price==null)T.push({a:'item',id:i.id,t:i.title,h:'Preis eintragen'});return T}
const view=()=>V[location.hash.slice(1)]?location.hash.slice(1):'reise';
function render(){if(drag){drag.late=true;return}document.querySelectorAll('#tabs a').forEach(a=>a.hash==='#'+view()?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
 if(!['stops','items','journal','settings'].every(k=>ready[k])){$('view').innerHTML='<div class="pad"><p>Plan wird geladen …</p></div>';return}
 $('view').innerHTML=V[view()]();drawStop();pics().catch(console.error)}
function drawStop(){if(!openStop)return;const s=stops().find(x=>x.id===openStop);if(!s){$('stop').close();return}const lim=trip().limit,l=stays(s.id).sort((a,b)=>rank[a.status]-rank[b.status]||(cost(a,s)??1e9)-(cost(b,s)??1e9)),A=D.items.filter(i=>i.kind==='act'&&i.stop===s.id).sort((a,b)=>rank[a.status]-rank[b.status]),me='v_'+user?.id;
 $('stop').innerHTML=`<div class="hero" ${bg(s).replace('style="','style="height:300px;')}><button class="round" data-a="shut" aria-label="Schließen" style="font-size:26px">×</button><h1>${esc(s.name)}</h1><p>${range(s)}, ${s.nights==null?'Nächte offen':nn(s.nights)}</p></div><div class="pad" style="padding:0 18px calc(40px + var(--sb))">${s.note?`<p style="margin-top:16px">${esc(s.note)}</p>`:''}
 <div class="seg"><button data-a="seg" data-k="stay" aria-pressed="${seg==='stay'}">Unterkünfte</button><button data-a="seg" data-k="act" aria-pressed="${seg==='act'}">Aktivitäten</button></div>`+(seg==='stay'?
 l.map(x=>{const c=cost(x,s),n=nightsOf(x,s),pn=c!=null&&n?c/n:x.price,bad=clash(x,s),dn=diff(x.from,x.to);
 return `<article class="stay ${esc(x.status)}"><div class="row"><span class="st">${{booked:'Gebucht',fav:'Euer Favorit',idea:'Vorschlag'}[x.status]||''}</span><button class="s" style="min-height:44px;margin:-10px 0" data-a="item" data-id="${esc(x.id)}">Bearbeiten</button></div><h3>${esc(x.title)}</h3><div class="row" style="margin-top:6px"><span class="p">${c!=null?eur2(c):'Preis offen'}</span><span class="s" style="text-align:right">${pn!=null?eur(Math.round(pn))+' pro Nacht':''}${lim&&pn>lim?`<br><span class="warn">${eur(Math.round(pn-lim))} über Limit</span>`:''}</span></div>
 <p class="s" style="margin-top:6px">${[x.pay?(x.paid?'Bezahlt':'Zahlung bis '+day(x.pay)):x.paid?'Bezahlt':'Kein Zahlungsziel',x.how==='site'?'zahlbar vor Ort':x.how==='ahead'?'Zahlung im Voraus':''].filter(Boolean).join(', ')}${x.note?'<br>'+esc(x.note).replace(/&#10;|\n/g,'<br>'):''}${/^https:\/\//.test(x.url||'')?`<br><a href="${esc(x.url)}" target="_blank" rel="noopener">Inserat öffnen</a>`:''}</p><div class="chips">${[x.food&&[x.food==='yes',{yes:'Frühstück inklusive',extra:'Frühstück kostet extra',no:'Ohne Frühstück'}[x.food]],x.cancel||x.refund==='free'?[1,'Kostenlos stornierbar'+(x.cancel?' bis '+day(x.cancel):'')]:x.refund==='no'&&[0,'Nicht erstattbar']].filter(Boolean).map(([g,t])=>`<span style="border-radius:14px;padding:5px 12px;font-size:14px;font-weight:600;background:var(--card);color:var(${g?'--ok':'--soft'})">${g?'✓ ':''}${t}</span>`).join('')}</div>${bad?`<div class="note"><span class="warn">${bad}</span>${dn&&dn!==s.nights?`<br><button class="btn sm" style="color:var(--ink)" data-a="fit" data-id="${esc(x.id)}">Stopp auf ${nn(dn)} ändern</button>`:''}</div>`:''}
 <div class="acts">${x.status==='booked'?`<button class="btn lite sm" data-a="set" data-id="${esc(x.id)}" data-k="fav">Buchung aufheben</button>`:`${x.status==='fav'?'':`<button class="btn lite sm" data-a="set" data-id="${esc(x.id)}" data-k="fav">Als Favorit</button>`}<button class="btn sm" data-a="set" data-id="${esc(x.id)}" data-k="booked">Gebucht</button>`}</div></article>`}).join('')+(l.length?'':'<p style="margin-bottom:14px">Noch keine Unterkunft gesammelt.</p>')+`<button class="btn hot wide" data-a="import" data-id="${esc(s.id)}">Von Booking übernehmen</button><button class="btn lite wide" style="margin-top:10px" data-a="new" data-k="stay" data-id="${esc(s.id)}">Selbst eintragen</button>`:
 A.map(a=>{const v=Object.keys(a).filter(k=>k.startsWith('v_')&&a[k]).length;return `<div class="li"><button class="g" data-a="item" data-id="${esc(a.id)}"><b>${esc(a.title)}</b><span class="s">${[a.status!=='idea'?SA[a.status]:'',v>1?'Ihr wollt es beide':v?'Eine Stimme':'Noch keine Stimme',a.price!=null?eur(a.price):''].filter(Boolean).join(', ')}</span></button><button class="vote" data-a="vote" data-id="${esc(a.id)}" aria-pressed="${!!a[me]}">Will ich</button></div>`}).join('')+`<button class="btn hot wide" style="margin-top:18px" data-a="new" data-k="act" data-id="${esc(s.id)}">Idee hinzufügen</button>`)+`<button class="btn lite wide" style="margin-top:28px" data-a="stop" data-id="${esc(s.id)}">Stopp bearbeiten</button></div>`}
function drawMenu(){const n=todos().length;$('menu').innerHTML=`<div class="row"><h2>Menü</h2><button class="xx" data-a="unmenu" aria-label="Schließen">×</button></div>
 <h3>Planen</h3><a class="m" href="#anpassen">Route anpassen</a><button class="m" data-a="stop">Stopp hinzufügen</button><button class="m" data-a="import">Von Booking übernehmen</button><a class="m" href="#offen">Offene Punkte<small>${n||''}</small></a><button class="m" data-a="trip">Reisedaten und Limit</button>
 <h3>App</h3><button class="m" data-a="copy">Sicherung laden</button><button class="m" data-a="credits">Bildnachweise</button><button class="m" data-a="out">Abmelden</button>`}
function say(t){$('msg').textContent=t;$('msg').hidden=!t}
let tt;function toast(t,back){undo=back||null;const e=$('toast');e.innerHTML=`<span>${esc(t)}</span>${back?'<button data-a="undo">Rückgängig</button>':''}`;try{if(e.matches(':popover-open'))e.hidePopover();e.showPopover()}catch{}clearTimeout(tt);tt=setTimeout(()=>{try{e.hidePopover()}catch{}},back?7000:3000)}
const fail=()=>{const t='Nicht gespeichert. Bitte neu anmelden.';say(t);const e=$('err');if(e)e.textContent=t};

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
async function pics(){const now=Date.now(),E=()=>[...document.querySelectorAll('[data-p]')],need=[...new Set(E().map(i=>i.dataset.p))].filter(p=>!(urls[p]?.t>now));
 const put=()=>E().forEach(i=>{const u=urls[i.dataset.p]?.u;if(!u)return;if(i.tagName==='IMG'){if(i.src!==u)i.src=u}else i.style.backgroundImage=`url("${u}")`});put();
 if(need.length&&sb&&navigator.onLine){const {data}=await sb.storage.from('fotos').createSignedUrls(need,3600);for(const r of data||[])if(r.signedUrl)urls[r.path]={u:r.signedUrl,t:now+33e5};put()}}
async function upload(blob){const p=nid()+'.jpg',{error}=await sb.storage.from('fotos').upload(p,blob,{contentType:'image/jpeg'});if(error)throw error;return p}
const nid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);

// ---------- Stopps ändern ----------
// Reihenfolge speichern. Eigene Fahrzeiten gelten nur, solange der Vorgänger gleich bleibt.
const snap=ids=>{const o=ids.map(id=>D.stops.find(s=>s.id===id)).filter(Boolean).map(({id,...d})=>['stops/'+id,{...d}]);return()=>save(o)};
function reorder(ids){const S=stops(),old=S.map(s=>s.id);if(ids.join()===old.join())return;const ops=[];
 ids.forEach((id,i)=>{const s=S.find(x=>x.id===id),d={};if(s.pos!==i)d.pos=i;if((ids[i-1]||'')!==(old[old.indexOf(id)-1]||'')&&(s.km!=null||s.min!=null)){d.km=null;d.min=null}if(Object.keys(d).length)ops.push(['stops/'+id,d,'up'])});
 const back=snap(old);save(ops);const n=clashes().length;toast(n?`Verschoben. ${n===1?'Eine Unterkunft passt':n+' Unterkünfte passen'} nicht mehr zum Datum.`:'Reihenfolge gespeichert.',back)}
function setNights(id,n,t){const back=snap([id]);save([['stops/'+id,{nights:n},'up']]);if(t)toast(t,openStop?null:back)}
function spread(){const S=stops(),o=S.filter(s=>s.nights==null),r=nightsAll()-S.reduce((a,s)=>a+(s.nights||0),0),b=Math.floor(r/o.length),x=r%o.length,back=snap(o.map(s=>s.id));save(o.map((s,i)=>['stops/'+s.id,{nights:b+(i<x?1:0)},'up']));toast('Nächte verteilt.',back)}
// Ziehen am Griff, mit Finger oder Maus. Am Bildschirmrand scrollt die Liste mit.
document.addEventListener('pointerdown',e=>{const g=e.target.closest?.('.grip');if(!g||drag||e.button)return;e.preventDefault();const ul=$('order'),el=g.closest('li'),li=[...ul.children],i=li.indexOf(el);
 drag={id:e.pointerId,ul,el,li,i,to:i,y:e.clientY,sy:scrollY,py:e.clientY,top:li.map(x=>x.offsetTop),h:li.map(x=>x.offsetHeight)};ul.classList.add('drag');el.classList.add('up');try{g.setPointerCapture(e.pointerId)}catch{}
 const tick=()=>{if(!drag)return;const v=drag.py<130?-1:drag.py>innerHeight-150?1:0;if(v){scrollBy(0,v*9);move()}requestAnimationFrame(tick)};requestAnimationFrame(tick)});
function move(){const d=drag,dy=d.py-d.y+scrollY-d.sy,min=-d.top[d.i],max=d.top.at(-1)+d.h.at(-1)-d.top[d.i]-d.h[d.i],y=Math.max(min,Math.min(max,dy)),mid=d.top[d.i]+d.h[d.i]/2+y;d.el.style.transform=`translateY(${y}px)`;
 let to=0;d.li.forEach((x,k)=>{if(k!==d.i&&d.top[k]+d.h[k]/2+(k>d.i?-1:1)*d.h[d.i]/2<mid)to++});d.to=to;
 d.li.forEach((x,k)=>{if(k!==d.i)x.style.transform=k>d.i&&k<=to?`translateY(${-d.h[d.i]}px)`:k<d.i&&k>=to?`translateY(${d.h[d.i]}px)`:''})}
document.addEventListener('pointermove',e=>{if(drag?.id===e.pointerId){drag.py=e.clientY;move()}});
const drop=ok=>e=>{const d=drag;if(d?.id!==e.pointerId)return;drag=null;const ids=d.li.map(x=>x.dataset.id);d.ul.classList.remove('drag');d.el.classList.remove('up');d.li.forEach(x=>x.style.transform='');
 if(ok&&d.to!==d.i){const cur=stops().map(s=>s.id);if([...cur].sort().join()===[...ids].sort().join()){ids.splice(d.to,0,ids.splice(d.i,1)[0]);reorder(ids)}else{render();toast('Die Route wurde gerade auf dem anderen Handy geändert. Bitte noch einmal ziehen.')}}else if(d.late)render()};
document.addEventListener('pointerup',drop(true));document.addEventListener('pointercancel',drop(false));
document.addEventListener('keydown',e=>{const g=e.target.closest?.('.grip'),v={ArrowUp:-1,ArrowDown:1}[e.key];if(!g||!v||drag)return;e.preventDefault();const ids=stops().map(s=>s.id),id=g.closest('li').dataset.id,i=ids.indexOf(id),j=i+v;if(j<0||j>=ids.length)return;ids.splice(j,0,ids.splice(i,1)[0]);reorder(ids);document.querySelector(`#order li[data-id="${CSS.escape(id)}"] .grip`)?.focus()});
document.addEventListener('contextmenu',e=>{if(e.target.closest?.('.grip'))e.preventDefault()});

// ---------- Formulare ----------
const F=(k,l,t,o={})=>({k,l,t,...o});
const stopOpts=e=>[...(e?[['',e]]:[]),...stops().map((s,n)=>[s.id,(n+1)+'. '+s.name+(s.from?' ('+range(s)+')':'')])];
// Pro Stopp gibt es höchstens eine Buchung und einen Favoriten
const demote=(id,stop,st)=>st==='idea'?[]:stays(stop).filter(y=>y.id!==id&&(y.status===st||st==='booked'&&y.status==='booked')).map(y=>['items/'+y.id,{status:'idea'},'up']);
async function photo(list){const o=[];for(const x of list||[]){$('err').textContent='Foto wird hochgeladen …';o.push(await upload(await shrink(x)))}return o}
const photoFail=e=>{console.error(e);$('err').textContent='Foto konnte nicht hochgeladen werden: '+(e.message||'unbekannter Fehler');return false};
const noNet=v=>{if(v?.length&&!navigator.onLine){$('err').textContent='Fotos brauchen Internet. Speichert erst ohne Foto.';return true}};
const forms={
stop(c){const S=stops(),i=S.findIndex(s=>s.id===c.id),s=S[i]||{},isNew=!s.id,end=S.at(-1),after=isNew?(S.length>1&&place(end.name)===place(S[0].name)?S.at(-2):end)?.id||'':'';
 const auto=i>0?leg(S[i-1],{name:s.name}):null;
 return{t:isNew?'Neuer Stopp':'Stopp bearbeiten',v:{name:s.name,after,nights:s.nights,km:s.km,h:s.min!=null?Math.floor(s.min/60):null,m:s.min!=null?s.min%60:null,note:s.note},
 f:[F('name','Ort','text',{req:1,list:TOWNS}),...(isNew?[F('after','Kommt nach','select',{o:[['','Ganz am Anfang'],...S.map((x,n)=>[x.id,(n+1)+'. '+x.name])]})]:[]),F('nights','Nächte','number',{ph:'offen'}),
  ...(i>0?[F('km','Anfahrt in km','number',{ph:auto?.km!=null?'ca. '+auto.km:'offen'}),F('h','Fahrzeit Stunden','number',{h:1,ph:auto?.min!=null?''+Math.floor(auto.min/60):'offen'}),F('m','Fahrzeit Minuten','number',{h:1,ph:auto?.min!=null?''+auto.min%60:'offen'})]:[]),F('note','Notiz','textarea'),F('pic',s.photo?'Anderes Foto':'Eigenes Foto','file',{one:1})],
 async s(v){if(noNet(v.pic))return false;const id=c.id||nid(),d={name:v.name,nights:num(v.nights),note:v.note};
  if(i>0){d.km=num(v.km);d.min=num(v.h)==null&&num(v.m)==null?null:(num(v.h)||0)*60+(num(v.m)||0)}
  if(v.pic?.length)try{d.photo=(await photo(v.pic))[0]}catch(e){return photoFail(e)}
  const ops=[],free=x=>{if(x)ops.push(['stops/'+x.id,{km:null,min:null},'up'])};
  if(isNew){const a=S.findIndex(x=>x.id===v.after);d.km=d.min=null;d.pos=a+1;S.forEach((x,n)=>{if(n>a)ops.push(['stops/'+x.id,{pos:n+1},'up']);else if(x.pos!==n)ops.push(['stops/'+x.id,{pos:n},'up'])});free(S[a+1])}
  else if(v.name!==s.name){free(S[i+1]);if(i>0&&d.km===(s.km??null)&&d.min===(s.min??null)){d.km=null;d.min=null}}
  const ok=await save([['stops/'+id,d,isNew?'':'up'],...ops]);if(ok&&isNew)toast(v.name+' ist in der Route.');return ok},
 del:async()=>{const back=snap(S.map(x=>x.id));const ok=await save([['stops/'+c.id,null,'del'],...(S[i+1]?[['stops/'+S[i+1].id,{km:null,min:null},'up']]:[])]);if(ok)toast(s.name+' ist gelöscht.',back);return ok}}},
item(c){const i=D.items.find(x=>x.id===c.id)||{kind:c.k,stop:c.stop||'',status:'idea'},k=i.kind,sel=stops().find(s=>s.id===i.stop);
 const v={...i};if(k==='stay'){v.total=cost(i)??null;if(!c.id&&sel){v.from=sel.from;v.to=sel.to}}
 const f=k==='stay'?[F('title','Unterkunft','text',{req:1}),F('stop','Stopp','select',{o:stopOpts(sel?'':'Bitte wählen'),req:1}),F('total','Gesamtpreis in €','money',{h:1,ph:'z. B. 412,50'}),F('status','Status','select',{h:1,o:Object.entries(ST)}),F('from','Anreise','date',{h:1}),F('to','Abreise','date',{h:1}),F('food','Frühstück','select',{h:1,o:Object.entries(FOOD)}),F('how','Zahlung','select',{h:1,o:Object.entries(HOW)}),F('refund','Stornierung','select',{h:1,o:Object.entries(REF)}),F('cancel','Kostenlos bis','date',{h:1}),F('pay','Zahlungsziel (falls bekannt)','date'),F('url','Link zum Inserat','url',{ph:'https://'}),F('note','Notiz','textarea')]:
  k==='act'?[F('title','Aktivität','text',{req:1}),F('stop','Stopp','select',{o:stopOpts(sel?'':'Bitte wählen'),req:1}),F('price','Preis in €','money',{h:1,ph:'z. B. 412,50'}),F('status','Status','select',{h:1,o:Object.entries(SA)}),F('pay','Zahlung bis','date'),F('url','Link','url',{ph:'https://'}),F('note','Notiz','textarea')]:
  [F('title','Wofür','text',{req:1}),F('price','Preis in €','money',{h:1,ph:'z. B. 412,50'}),F('pay','Zahlung bis','date',{h:1}),F('url','Link','url',{ph:'https://'}),F('note','Notiz','textarea')];
 if(i.due)f.push(F('due','Entscheiden bis','date'));
 return{t:c.id?KD[k]+' bearbeiten':k==='cost'?'Kosten hinzufügen':KD[k]+' eintragen',v,f,
 s:async w=>{const id=c.id||nid(),d={...w,kind:k};for(const x of ['total','price'])if(x in d){d[x]=money(d[x]);if(Number.isNaN(d[x])){$('err').textContent='Bitte den Preis als Zahl eintragen, zum Beispiel 412,50.';return false}}if(d.cancel&&!d.refund)d.refund='free';if(d.refund==='no')d.cancel='';if(k==='cost'){d.stop='';d.status=i.status}
  if(k==='stay'){if(d.from&&d.to&&d.to<=d.from){$('err').textContent='Die Abreise muss nach der Anreise liegen.';return false}
   if(d.total!=null)d.price=null;else if(i.price!=null&&cost(i)==null)delete d.total;}
  const ok=await save([...(k==='stay'?demote(id,d.stop,d.status):[]),['items/'+id,d,c.id?'up':'']]);
  if(ok&&k==='stay')toast(d.status==='booked'?'Gebucht.'+(d.total!=null?' '+eur(d.total)+' sind eingerechnet.':''):'Gespeichert.');return ok},
 del:async()=>{const {id,...o}=i,ok=await save([['items/'+c.id,null,'del']]);if(ok&&!openStop)toast('Gelöscht.',()=>save([['items/'+id,o]]));return ok}}},
trip(){return{t:'Reisedaten und Limit',v:trip(),f:[F('start','Ankunft','date',{h:1,req:1}),F('end','Rückflug','date',{h:1,req:1}),F('limit','Limit pro Nacht in €','number')],s:async v=>{if(v.end<=v.start){$('err').textContent='Der Rückflug muss nach der Ankunft liegen.';return false}return save([['settings/trip',{start:v.start,end:v.end,limit:num(v.limit)}]])}}},
entry(c){const t=today(),now=stops().find(s=>s.from&&s.to&&s.from<=t&&t<s.to),j=D.journal.find(x=>x.id===c.id)||{date:t,stop:now?.id||''};
 return{t:c.id?'Eintrag bearbeiten':'Neuer Eintrag',v:j,f:[F('date','Tag','date',{req:1}),F('stop','Stopp','select',{o:stopOpts('Ohne Stopp')}),F('text','Was habt ihr erlebt?','textarea',{rows:6}),F('pics',j.photos?.length?'Weitere Fotos':'Fotos','file')],
 async s(v){if(noNet(v.pics))return false;const ph=[...(j.photos||[])];try{ph.push(...await photo(v.pics))}catch(e){return photoFail(e)}
  return save([['journal/'+(c.id||nid()),{date:v.date,stop:v.stop,text:v.text,photos:ph,at:j.at||Date.now()}]])},del:async()=>{const ok=await save([['journal/'+c.id,null,'del']]);if(ok&&j.photos?.length&&navigator.onLine)sb.storage.from('fotos').remove(j.photos).catch(console.error);return ok}}},
import(c){return{t:'Von Booking übernehmen',v:{text:c.text||''},go:'Weiter',f:[F('text','Kopierter Text oder Link','textarea',{rows:6,req:1,ph:'Hier einfügen'})],
 pre:`<p style="margin-top:8px">Fügt die ganze Buchungsbestätigung oder den Text aus dem Inserat ein. Danach könnt ihr alles prüfen.</p>${navigator.clipboard?.readText?'<button class="btn lite wide" style="margin-top:12px" data-a="paste">Aus der Zwischenablage einfügen</button>':''}
 <details><summary>Was muss ich kopieren?</summary><p><b>Gebucht</b></p><ul><li>Bestätigung von Booking öffnen, als Mail oder PDF, alles markieren, kopieren.</li><li>Bei einem Screenshot in der Fotos-App unten rechts auf das Text-Symbol tippen und „Alles kopieren“ wählen.</li></ul><p><b>Noch ein Vorschlag</b></p><ul><li>Inserat im Browser mit euren Reisedaten öffnen und die Währung auf Euro stellen.</li><li>Zimmer auswählen und auf „Reservieren“ gehen. Auf der nächsten Seite stehen Gesamtpreis, Frühstück und Stornierung zusammen. Alles markieren und kopieren, ihr müsst dafür nichts buchen. Den Link aus der Adresszeile könnt ihr dazu einfügen.</li><li>Der Link allein liefert nur Name und Reisedaten, keinen Preis.</li></ul></details>`,
 s:async v=>{const r=leseBooking(v.text,(trip().start||today()).slice(0,4)),S=stops(),low=v.text.toLowerCase().replace(/\s+/g,' ').replace(/cape town/g,'kapstadt'),named=S.filter(s=>low.includes(s.name.toLowerCase().replace(/ bay$/,''))),
   hit=(c.id&&S.find(s=>s.id===c.id))||named.find(s=>s.from&&s.from===r.from)||S.find(s=>r.from&&s.from===r.from)||(r.from&&named.find(s=>s.from&&s.to&&s.from<=r.from&&r.from<s.to))||(named.length===1?named[0]:null);
  const own=!r.from&&hit,miss=[!r.title&&'Name',r.total==null&&'Preis'].filter(Boolean);
  const pre=`<p class="s" style="margin-top:6px">${miss.length?`<span class="warn">${miss.join(' und ')} nicht gefunden. Bitte eintragen.</span> `:'Bitte kurz prüfen. '}${r.zar?`Im Text steht der Preis in Rand (${r.zar.toLocaleString('de-DE')} ZAR). Tragt ihn in Euro ein. `:''}${own?'Im Text stehen keine Reisedaten, deshalb gelten die Daten des Stopps. ':''}${r.tax?`Steuern und Gebühren von ${eur2(r.tax)} sind schon dazugerechnet. `:''}${r.pay?r.how==='site'?'Ihr zahlt vor Ort, deshalb steht die Anreise als Zahlungsziel. ':'':r.anytime?'Die Unterkunft kann jederzeit abbuchen, ein festes Zahlungsziel gibt es nicht. ':'Kein Zahlungsziel gefunden, das Feld kann leer bleiben. '}</p>${r.prices.length>1?`<p class="${r.many?'warn':'s'}" style="margin-top:10px">${r.many?'Mehrere Preise gefunden. Welcher ist der Gesamtpreis?':'Falscher Preis? Auch im Text:'}</p><div class="chips">${r.prices.map(p=>`<button data-a="price" data-n="${p}">${eur2(p)}</button>`).join('')}</div>`:''}`;
  show({type:'item',k:'stay',stop:hit?.id||''},{title:r.title,total:r.many?null:r.total,from:r.from||hit?.from||'',to:r.to||(own?hit.to:''),pay:r.pay,cancel:r.cancel,food:r.food,refund:r.refund,how:r.how,url:r.url,status:r.booked?'booked':'idea',note:[r.ref&&'Buchungsnummer '+r.ref,r.anytime&&'Vorauszahlung kann jederzeit abgebucht werden',r.local&&r.total!=null&&r.local.toLocaleString('de-DE')+' ZAR, der Euro-Betrag hängt vom Tageskurs ab'].filter(Boolean).join('\n')},pre);return false}}}
};
async function shrink(file){const u=URL.createObjectURL(file);try{const im=new Image();im.src=u;await im.decode();const k=Math.min(1,1600/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=im.width*k;c.height=im.height*k;c.getContext('2d').drawImage(im,0,0,c.width,c.height);return await new Promise((r,x)=>c.toBlob(b=>b?r(b):x(Error('Format nicht lesbar')),'image/jpeg',.82))}finally{URL.revokeObjectURL(u)}}
function show(c,vals,pre){const d=forms[c.type](c);cur={c,d};const v={...d.v,...vals};$('dt').textContent=d.t;$('pre').innerHTML=pre||d.pre||'';
 $('f').innerHTML=d.f.map(f=>{const id='x-'+f.k,at=`id="${id}" name="${f.k}"${f.req?' required':''}${f.ph?` placeholder="${esc(f.ph)}"`:''}`,val=esc(f.t==='money'&&v[f.k]!=null&&v[f.k]!==''?(+v[f.k]).toFixed(2).replace('.',','):v[f.k]);
 return `<label${f.h?' class="h"':''}>${f.l}${f.t==='select'?`<select ${at}>${f.o.map(([a,b])=>`<option value="${esc(a)}"${a===(v[f.k]??'')?' selected':''}>${esc(b)}</option>`).join('')}</select>`:f.t==='textarea'?`<textarea ${at} rows="${f.rows||3}">${val}</textarea>`:f.t==='file'?`<input ${at} type="file" accept="image/*"${f.one?'':' multiple'}>`:`<input ${at} type="${f.t==='money'?'text" inputmode="decimal':f.t}" value="${val}"${f.list?` list="l-${f.k}" autocomplete="off"`:''}${f.t==='number'?` min="0" step="${f.step||1}" inputmode="decimal"`:''}>${f.list?`<datalist id="l-${f.k}">${f.list.map(x=>`<option value="${esc(x)}">`).join('')}</datalist>`:''}`}</label>`}).join('')+
 `<p id="err" class="warn" role="alert"></p><div class="acts" style="margin-top:4px">${c.id&&d.del?'<button type="button" class="btn lite" data-a="del">Löschen</button>':''}<button class="btn hot">${d.go||'Speichern'}</button></div>`;
 if(!$('dlg').open)$('dlg').showModal();$('dlg').scrollTop=0}
const vals=()=>Object.fromEntries([...$('f').elements].filter(e=>e.name).map(e=>[e.name,e.type==='file'?[...e.files]:e.value.trim()]));
const close=()=>{$('dlg').close();cur=null};
$('dlg').addEventListener('close',()=>cur=null);$('stop').addEventListener('close',()=>openStop=null);
for(const i of ['menu','dlg'])$(i).addEventListener('click',e=>{if(e.target===$(i)){const r=$(i).getBoundingClientRect();if(i==='menu'&&e.clientX<r.left)$(i).close()}});
$('f').addEventListener('submit',async e=>{e.preventDefault();if(busy||!cur)return;busy=true;$('err').textContent='';try{if(await cur.d.s(vals()))close()}finally{busy=false}});
document.addEventListener('click',async e=>{const b=e.target.closest('[data-a],#menu a');if(!b)return;const {a,id,k,n}=b.dataset;
 if($('menu').open&&!(a==='out'))$('menu').close();if(!a)return;
 const it=D.items.find(x=>x.id===id);
 if(a==='menu'){drawMenu();$('menu').showModal()}
 else if(a==='open'){openStop=id;seg='stay';drawStop();pics().catch(console.error);$('stop').showModal();$('stop').scrollTop=0}
 else if(a==='shut')$('stop').close();
 else if(a==='seg'){seg=k;drawStop();pics().catch(console.error)}
 else if(['stop','item','entry','import'].includes(a))show({type:a,id});else if(a==='new')show({type:'item',k,stop:id});else if(a==='trip')show({type:'trip'});
 else if(a==='night'){const s=D.stops.find(x=>x.id===id),v=(s.nights||0)+ +n;setNights(id,v<1?null:v);document.querySelector(`#order li[data-id="${CSS.escape(id)}"] [data-n="${n}"]`)?.focus({preventScroll:true})}
 else if(a==='spread')spread();
 else if(a==='fit'){const d=diff(it.from,it.to);setNights(it.stop,d,'Stopp hat jetzt '+nn(d)+'.')}
 else if(a==='set'){save([...demote(id,it.stop,k),['items/'+id,{status:k},'up']]);toast(k==='booked'?'Gebucht. Kosten sind aktualisiert.':'Als Favorit gemerkt.')}
 else if(a==='vote')save([['items/'+id,{['v_'+user.id]:!it['v_'+user.id]},'up']]);
 else if(a==='paid')save([['items/'+id,{paid:!it.paid},'up']]);
 else if(a==='price')$('x-total').value=(+n).toFixed(2).replace('.',',');
 else if(a==='paste'){try{$('x-text').value=await navigator.clipboard.readText()}catch{$('err').textContent='Kein Zugriff auf die Zwischenablage. Tippt lange ins Feld und wählt „Einsetzen“.'}}
 else if(a==='undo'){try{$('toast').hidePopover()}catch{}const u=undo;undo=null;u?.()}
 else if(a==='close')close();
 else if(a==='del'){if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Wirklich löschen?';return}if(!busy){busy=true;try{if(await cur.d.del())close()}finally{busy=false}}}
 else if(a==='credits')credits();
 else if(a==='copy')copy();else if(a==='out')out(b)});
function credits(){cur=null;$('dt').textContent='Bildnachweise';$('f').innerHTML='';$('pre').innerHTML='<p style="margin-top:10px">Fotos von <a href="https://commons.wikimedia.org" target="_blank" rel="noopener">Wikimedia Commons</a>, zugeschnitten:</p><p style="margin-top:8px">Kapstadt und Kap-Weinland © South African Tourism (<a href="https://creativecommons.org/licenses/by/2.0/" target="_blank" rel="noopener">CC BY 2.0</a>)<br>Plettenberg Bay © flowcomm (CC BY 2.0)<br>Swellendam © Xufanc (<a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noopener">CC BY-SA 3.0</a>)<br>Addo © Josep M. Gracia (<a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a>)<br>Swartberg-Pass: Andrawaag (CC0)</p>';$('dlg').showModal()}
addEventListener('hashchange',()=>{render();scrollTo(0,0)});
function copy(){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(D,null,1)],{type:'application/json'}));a.download='Reise-Sicherung-'+today()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6e4)}
async function out(b){if(q.length&&!b.dataset.sure){b.dataset.sure=1;b.textContent=q.length+' Änderungen gehen verloren. Trotzdem abmelden?';return}
 await sb.auth.signOut({scope:'local'});q=[];for(const k of ['q','D'])localStorage.removeItem('reise.'+k);location.reload()}
// ---------- Start ----------
function gate(){$('login').hidden=!!user;$('cover').hidden=!!user;for(const i of ['nav','view'])$(i).hidden=!user}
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
