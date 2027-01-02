// Liest Name, Preis, Daten und Fristen aus einem kopierten Booking-Text (Bestätigung oder Inserat).
function leseBooking(text,jahr){
const t=text.replace(/[\u00a0\u202f\u2009]/g,' ').replace(/[\u200b\u200e\u200f\u2060]/g,'').replace(/\r/g,''),L=t.split('\n').map(x=>x.trim()).filter(Boolean);
const M={jan:1,feb:2,'mär':3,mar:3,mrz:3,apr:4,mai:5,may:5,jun:6,jul:7,aug:8,sep:9,okt:10,oct:10,nov:11,dez:12,dec:12},p=n=>String(n).padStart(2,'0');
const mk=(y,m,d)=>{y=+(y||jahr);m=+m;d=+d;const x=new Date(Date.UTC(y,m-1,d));return y>2000&&x.getUTCMonth()===m-1&&x.getUTCDate()===d?`${y}-${p(m)}-${p(d)}`:''};
const mon='(jan|feb|mär|mar|mrz|apr|mai|may|jun|jul|aug|sep|okt|oct|nov|dez|dec)[a-zä]*\\.?';
const RX=[[/\b(\d{4})-(\d\d)-(\d\d)\b/g,m=>mk(m[1],m[2],m[3])],[/\b(\d{1,2})\.\s?(\d{1,2})\.\s?(\d{4})\b/g,m=>mk(m[3],m[2],m[1])],
 [new RegExp('\\b(\\d{1,2})\\.?\\s+'+mon+'(?![a-zä])(?:,?\\s+(\\d{4}))?','gi'),m=>mk(m[3],M[m[2].toLowerCase()],m[1])],
 [new RegExp('\\b'+mon+'\\s+(\\d{1,2})(?!\\d)(?:,?\\s+(\\d{4}))?','gi'),m=>mk(m[3],M[m[1].toLowerCase()],m[2])]];
const dates=s=>{const o=[];for(const [r,f] of RX)for(const m of s.matchAll(r)){const d=f(m);if(d&&!o.some(x=>m.index<x.e&&m.index+m[0].length>x.i))o.push({i:m.index,e:m.index+m[0].length,d})}return o.sort((a,b)=>a.i-b.i).map(x=>x.d)};
const N=s=>+(/,\d{1,2}$/.test(s)?s.replace(/\./g,'').replace(',','.'):/^\d{1,3}(\.\d{3})+$/.test(s)?s.replace(/\./g,''):s.replace(/,/g,''));
const amounts=(s,c)=>[...s.matchAll(new RegExp(`(?:${c})\\s*(\\d[\\d.,]*\\d|\\d)|(\\d[\\d.,]*\\d|\\d)\\s*(?:${c})(?![A-Za-z])`,'g'))].map(m=>N(m[1]||m[2])).filter(isFinite);
const less=d=>{const x=new Date(d+'T00:00Z');x.setUTCDate(x.getUTCDate()-1);return x.toISOString().slice(0,10)};
const r={pin:'',addr:'',tel:'',mail:'',room:'',checkin:'',checkout:'',burl:'',title:'',total:null,prices:[],from:'',to:'',pay:'',cancel:'',url:'',ref:'',zar:null,booked:false,onsite:false,many:false,food:'',refund:'',how:'',tax:null,local:null,anytime:false,sure:false};
const U=[...t.matchAll(/https?:\/\/[^\s<>"]*booking\.com\/[^\s<>"]*/gi)],own=x=>/\/\/secure\.|confirmation|myreserv|mybooking|mytrips/i.test(x[0]),u=U.find(x=>/\/hotel\//i.test(x[0]))||U.find(x=>!own(x)),bu=U.find(own),slug=u&&/\/hotel\/[a-z]{2}\/([a-z0-9-]+)/i.exec(u[0]);
if(bu)r.burl=bu[0].replace(/^http:/,'https:');
if(u){const q=k=>new RegExp('[?&;]'+k+'=(\\d{4}-\\d\\d-\\d\\d)').exec(u[0])?.[1]||'';r.from=q('checkin');r.to=q('checkout');
 r.url=(slug?u[0].split(/[?#]/)[0]:u[0]).replace(/^http:/,'https:');if(slug&&r.from&&r.to)r.url+=`?checkin=${r.from}&checkout=${r.to}`}
// Reisedaten
// Druckansicht: Tag und Monat stehen als große Kacheln in eigenen Zeilen, je nach Kopierweg unter- oder nebeneinander
const md='(jan|feb|mär|mar|mrz|apr|mai|may|jun|jul|aug|sep|okt|oct|nov|dez|dec)[a-zä]*',IN='(?:check-?in|anreise)',OUT='(?:check-?out|abreise)';
if(!r.from){const one=k=>{const m=new RegExp(k+'\\s*:?\\s*(\\d{1,2})\\.?\\s*\\n\\s*'+md+'\\b','i').exec(t);return m?mk(0,M[m[2].toLowerCase()],m[1]):''};
 const i=one(IN),o=one(OUT);if(i&&o){r.from=i;r.to=o}
 else{const h=new RegExp(IN+'\\s+'+OUT,'i').exec(t);if(h){const w=t.slice(h.index,h.index+500),ms=new RegExp('\\b'+md+'\\s+'+md+'\\b','i').exec(w),
  ds=/(?:^|\s)(\d{1,2})[ \t\n]+(\d{1,2})[ \t\n]+\d{1,2}\s*\/\s*\d{1,2}(?!\d)/.exec(w)||/(?:^|\n)\s*(\d{1,2})\s+(\d{1,2})\s*(?=\n)/.exec(w);
  if(ms&&ds){r.from=mk(0,M[ms[1].toLowerCase()],ds[1]);r.to=mk(0,M[ms[2].toLowerCase()],ds[2])}}}}
// Aus Bildern gelesen stehen beide Kacheln oft in einer Zeile: "... 18 21" und darunter "MARCH MARCH"
if(!r.from){const m=new RegExp('\\b'+md+'\\s+'+md+'\\b','i').exec(t),w=m&&t.slice(Math.max(0,m.index-400),m.index),d=w&&/(?:^|\s)(\d{1,2})\s+(\d{1,2})[ \t]*\n/.exec(w);
 if(d){const f=mk(0,M[m[1].toLowerCase()],d[1]),o=mk(0,M[m[2].toLowerCase()],d[2]);if(f&&o>f){r.from=f;r.to=o}}}
// Ist nur ein Monat lesbar, bestätigen die Kachelzahlen und die Nächte zusammen das Datum
if(!r.from){const h=new RegExp(IN+'\\s+'+OUT,'i').exec(t),w=h?t.slice(h.index,h.index+500):'',g=/(?:^|\s)(\d{1,2})[ \t]+(\d{1,2})[ \t]+\d{1,2}[ \t]*\/?[ \t]*(\d{1,2})[ \t]*(?=\n)/.exec(w),m=new RegExp('\\b'+md+'\\b','i').exec(w);
 if(g&&m){const o=mk(0,M[m[1].toLowerCase()],g[2]),x=new Date(o+'T00:00Z');if(!isNaN(x)){x.setUTCDate(x.getUTCDate()-g[3]);if(+g[3]>0&&x.getUTCDate()===+g[1]){r.from=x.toISOString().slice(0,10);r.to=o}}}}
const near=re=>{for(let i=0;i<L.length;i++)if(re.test(L[i])&&!/storn|cancel/i.test(L[i])){for(let j=i;j<i+3&&j<L.length;j++){const d=dates(L[j]);if(d.length)return d}}return[]};
const a=near(/anreise|check-?in|arrival/i),b=near(/abreise|check-?out|departure/i);
r.from||=a[0]||'';r.to||=(b.length>1&&b[0]===r.from?b[1]:b[0])||a[1]||'';
if(r.to&&r.from&&r.to<=r.from)r.to='';
const nm=/(\d+)\s*(?:Nächte|Nacht\b|nights?\b)/i.exec(t),nights=r.from&&r.to?Math.round((Date.parse(r.to)-Date.parse(r.from))/864e5):nm?+nm[1]:null;
if(r.from&&!r.to&&nights){const x=new Date(r.from+'T00:00Z');x.setUTCDate(x.getUTCDate()+nights);r.to=x.toISOString().slice(0,10)}
// Preise: jede Zeile mit Betrag bekommt Punkte, die beste gewinnt
const P=[];L.forEach((x,i)=>{const good=/gesamt|endpreis|total|summe|aktueller preis|current price|(preis|price) (für|for) \d|you'll pay|sie zahlen/i,bad=/pro nacht|per night|\/\s?nacht|steuer|gebühr|\bvat\b|mwst|\btax|fees|storn|cancel|kaution|deposit|reinigung|cleaning|ursprünglich|original|statt|spar|rabatt|discount|guthaben|kinder|frühstück|breakfast|zusatzbett|pro person/i;
 const A=amounts(x,'€|EUR').filter(n=>n>=10);if(!A.length)return;const h=amounts(L[i-1]||'','€|EUR').length?'':L[i-1]||'';
 const night=/pro nacht|per night|\/\s?nacht/i.test(x)&&!good.test(x);let s=(good.test(x)?5:good.test(h)?4:/^(price|preis)\b/i.test(x)?2:0)-(bad.test(x)?6:!good.test(x)&&bad.test(h)&&h.length<60?4:0);
 // "Ursprünglicher Preis € 450 Aktueller Preis € 372" in einer Zeile: der letzte Betrag zählt
 const cur=/(?:aktueller preis|current price)\D{0,12}([\d.,]*\d)/i.exec(x);
 if(cur)P.push({n:N(cur[1]),s:7,i});else A.forEach(n=>P.push(night&&nights?{n:Math.round(n*nights*100)/100,s:-1,i}:{n,s,i}))});
P.sort((x,y)=>y.s-x.s||x.i-y.i);r.prices=[...new Set(P.filter(x=>x.s>-4).map(x=>x.n))].slice(0,6);
r.local=Math.max(0,...amounts(t,'ZAR'))||null;
if(P.length){r.total=P[0].n;
 // "+ € 53 taxes and charges" steht beim Inserat neben dem Preis und kommt noch dazu
 for(const x of L.slice(P[0].i,P[0].i+4)){const m=/\+\s*(?:€|EUR)\s*([\d.,]*\d)[^\n]{0,20}(?:tax|steuer|gebühr|charges|fees)/i.exec(x);if(m){r.tax=N(m[1]);r.total=Math.round((r.total+r.tax)*100)/100;r.prices=[...new Set([r.total,...r.prices])].slice(0,6);break}}
 r.many=new Set(P.filter(x=>x.s===P[0].s).map(x=>x.n)).size>1}
else r.zar=Math.max(0,...amounts(t,'ZAR|\\bR'))||null;
// Fristen
let best=0;L.forEach((x,i)=>{const own=/storn|cancel/i.test(x),ctx=own||L.slice(Math.max(0,i-3),i).some(y=>/stornierungs(kosten|bedingungen|gebühr)|cancellation (cost|fee|policy)/i.test(y));if(!ctx)return;
 const d=dates(x);if(!d.length||/^(ab|from)\b/i.test(x)||/anreise|abreise|check-/i.test(x))return;
 const free=/kostenlos|free|(€|EUR|ZAR)\s*0(?![\d.,]*[1-9])|(^|\s)0([.,]00)?\s*(€|EUR)/i.test(x),s=free?3:own?2:1;if(/nicht kostenlos|non-refundable/i.test(x))return;
 if(s>best){best=s;r.cancel=/\b(vor|before)\b/i.test(x)&&!/\b(bis|until)\b|(?:vor|before) 23:59/i.test(x)?less(d[0]):d[0]}});
for(const x of L)if(!r.pay&&/zahl|abgebucht|abbuch|belastet|fällig|charged|payment|you'll pay|due/i.test(x)&&!/storn|cancel|keine vorauszahlung|no prepayment/i.test(x)){const d=dates(x);if(d.length)r.pay=d[0]}
if(/zahl\w*\s+(?:sie\s+)?(?:direkt\s+)?(?:in|bei|an) der unterkunft|bezahlen sie (?:direkt )?in der unterkunft|zahlung vor ort|pay at the property|bei der anreise bezahl/i.test(t)){r.onsite=true;r.pay||=r.from}
// Frühstück, Stornierung und Zahlungsart: die erste Angabe im Text zählt
const first=l=>l.map(([k,x])=>[k,t.search(x)]).filter(x=>x[1]>=0).sort((x,y)=>x[1]-y[1])[0]?.[0]||'';
const B='(?:breakfast|frühstück|half board|full board|halbpension|vollpension|all[- ]inclusive)';
r.food=first([['no',new RegExp(`${B}[^.\\n]{0,25}(?:not included|nicht (?:inbegriffen|inklusive|enthalten|im preis))|(?:\\bno|ohne|kein) (?:breakfast|frühstück)|room only|nur übernachtung`,'i')],
 ['extra',new RegExp(`${B}[^\\n]{0,30}(?:€|EUR|ZAR)\\s?\\d|${B}[^.\\n]{0,20}(?:optional|available|verfügbar|gegen aufpreis|zubuchbar)`,'i')],
 ['yes',new RegExp(`${B}[^.\\n]{0,30}(?<!not )(?<!nicht )(?:included|inbegriffen|inklusive|enthalten|im preis)|(?:includes|including|inkl\\.?|inklusive|mit)\\s+(?:\\S+\\s)?${B}`,'i')]]);
r.refund=first([['no',/non-?\s?refundable|not refundable|nicht (?:kostenlos )?(?:erstattbar|stornierbar|rückerstattbar)|keine (?:kostenlose stornierung|rückerstattung|erstattung)|no free cancellation/i],['free',/(?<!no )free cancel|cancel for free|(?<!keine )kostenlose stornierung|kostenlos storn|kostenfrei storn/i]])||(r.cancel?'free':'');
if(r.refund==='no')r.cancel='';
r.how=r.onsite?'site':first([['site',/no prepayment|keine vorauszahlung|pay at (?:the )?property|you'll pay when you stay/i],['ahead',/prepay|pay in advance|pay now|pay online|vorauszahlung|im voraus|jetzt bezahlen|online (?:be)?zahlen|abgebucht|will be charged/i]]);
if(r.how==='site')r.pay||=r.from;
r.anytime=/(?:prepayment|vorauszahlung)[^.]{0,60}(?:at any time|jederzeit)|(?:jederzeit|at any time)[^.]{0,60}(?:abgebucht|vorauszahlung|prepayment)/i.test(t);
if(r.anytime&&!r.pay)r.how='any';
// Fristen ohne Jahr, die nach der Anreise lägen, gehören ins Vorjahr
for(const k of ['cancel','pay'])if(r.from&&r[k]>r.to&&r.to)r[k]=(+r[k].slice(0,4)-1)+r[k].slice(4);
// Buchungsnummer und Name
r.ref=/(?:Buchungsnummer|Bestätigungsnummer|Booking number|Confirmation(?: number)?)\s*:?\s*([\d.]{8,14})/i.exec(t)?.[1].replace(/\./g,'')||'';
// Kontakt, Zimmer und Uhrzeiten für die Buchungsseite
const cap=x=>x.exec(t)?.[1].trim()||'';
r.pin=cap(/\bPIN(?:[ -]?code)?\s*:?\s*(\d{4})\b/i);
// Die Adresse läuft in Bildern über mehrere Zeilen und enthält Reste der Datumskacheln
{const m=/(?:^|\n)[^\n]{0,14}?(?:Adresse|Address)\s*:?\s*([\s\S]{8,260}?)(?=\n[^\n]{0,14}?(?:Telefon|Phone|Tel\.|GPS|E-?Mail)|$|\n\s*\n\s*\n)/i.exec(t);
 const more=m&&/\n[^\n]{0,14}?(?:Telefon|Phone|Tel\.|GPS|E-?Mail)/i.test(t.slice(m.index+m[0].length,m.index+m[0].length+24)),raw=m?(more?m[1]:m[1].split('\n')[0]):'';
 r.addr=raw.split('\n').map(x=>x.replace(new RegExp('(?:\\s+(?:'+md+'|\\d\\s*/\\s*\\d|(?:mon|tues|wednes|thurs|fri|satur|sun)day|check-?\\w*|units?|nights?|rooms?))+\\s*$','i'),'').replace(/(?:(?:\s+\d{1,2}){4}|(?:\s+\d{1,2}){2})\s*$/,'').trim()).filter(Boolean).join(' ').replace(/(South Africa|Südafrika)\b.*$/i,'$1').slice(0,160)}
r.tel=cap(/(?:Telefon(?:nummer)?|Phone(?: number)?|Tel\.?)\s*:?\s*(\+?\d[\d ()/-]{6,20}\d)/i);
r.mail=cap(/(?:E-?Mail)\s*:?\s*([\w.+-]+@[\w.-]+\.[a-z]{2,})/i);
r.room=cap(/(?:^|\n)\s*(?:Zimmertyp|Room type|Ihr Zimmer|Your room|Unterkunftstyp)\s*:?\s*\n?\s*([^\n]{4,90})/i);
if(!r.room){const g=L.findIndex(x=>/^(?:Guest name|Name des Gastes|Gast(?:name)?)\s*:/i.test(x));if(g>0)r.room=L.slice(Math.max(0,g-6),g).reverse().find(x=>x.length<70&&!/[:.]$/.test(x)&&/room|zimmer|suite|apartment|studio|cottage|chalet|bungalow|villa|tent|zelt/i.test(x))||''}
r.room=r.room.replace(/\s+[^\p{L}\d\s]{1,3}$/u,'');
{const two=/(\d\d:\d\d)\s*[-–]\s*\d\d:\d\d[^\n\d]{0,8}(?:\d\d:\d\d)\s*[-–]\s*(\d\d:\d\d)/.exec(t);if(two){r.checkin=two[1];r.checkout=two[2]}}
if(!r.checkin){const T=[...t.matchAll(/(\d\d:\d\d)\s*[-–]\s*(\d\d:\d\d)/g)];if(T.length===2&&T[0][1]>='12:00'&&T[1][2]<='14:00'){r.checkin=T[0][1];r.checkout=T[1][2]}}
if(!r.checkin){const h=new RegExp(IN,'i').exec(t),w=h?t.slice(h.index,h.index+600):'',T=[...w.matchAll(/(\d{1,2}:\d\d)(?:\s*uhr)?(?:\s*(?:[-–]|to|bis)\s*(\d{1,2}:\d\d))?/gi)].map(m=>[m[1],m[2]||m[1]].map(x=>x.padStart(5,'0')));
 if(T[0]&&!/\d\s*[ap]\.?m\b/i.test(w)){r.checkin=T[0][0];if(T[1]&&T[1][1]<='14:00')r.checkout=T[1][1]}}
r.booked=!!r.ref||/buchung (?:in .+ )?ist bestätigt|booking (?:in .+ )?is confirmed/i.test(t);
const clean=s=>s.replace(/^\W+/,'').replace(/^[„"“]|[“"”]$/g,'').trim(),key=s=>s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g,'');
const flat=t.replace(/\s+/g,' ').replace(/’/g,"'");
const pats=[/Please inform (.{3,90}?)\s+(?:in advance\s+)?of your/i,/You'll pay (?!when)(.{3,90}?) in [A-Z]{3}\b/,/Bitte teilen Sie der Unterkunft (.{3,90}?) Ihre/i,/Die Unterkunft (.{3,90}?)\s+erwartet Sie/i,/(?:confirmed at|bestätigt:)\s*(.{3,90})/i,/(.{3,90}?) is expecting you/i,/(?:Name der Unterkunft|Property name)\s*:?\s*(.{3,90})/i,/(?:^|\n)(.{3,90}?) \([^)\n]+\),[^\n]*(?:Angebote|deals)/i,/Aufenthalt in der Unterkunft (.{3,90}?)(?: bezahlen|[.\n])/i];
for(const x of pats){const m=x.exec(t)||x.exec(flat);if(m&&!/https?:/.test(m[1])){r.title=clean(m[1]);break}}
// In der Druckansicht steht der Name direkt über der Adresse, in Bildern oft mit den Spaltentiteln in einer Zeile
if(!r.title&&r.booked){const i=L.findIndex(x=>/^\W*(?:Adresse|Address)\s*:/i.test(x));if(i>0)for(const y of L.slice(Math.max(0,i-3),i).reverse()){const x=clean(y.replace(/\s*\b(?:check-?in|check-?out|anreise|abreise|units?|nights?|rooms?)\b.*$/i,''));if(x.length>2&&x.length<90&&/\p{L}{2}/u.test(x)&&!/booking\.com|confirmation|bestätigung|\bPIN\b|buchungsnummer|https?:/i.test(x)){r.title=x;break}}}
r.sure=!!r.title;
if(!r.title&&slug){const k=key(slug[1]);r.title=L.find(x=>x.length<90&&key(x).length>3&&(key(x)===k||key(x).startsWith(k)||k.startsWith(key(x))&&key(x).length>k.length*.6))||slug[1].replace(/-/g,' ').replace(/\b[a-z]/g,c=>c.toUpperCase())}
const off=/^\W*(?:adresse|address|phone|telefon|gps|important information|wichtige informationen|hotel policies|guest|gast)\b|hotel policies|\d:\d\d|^(from|until|ab|bis|total|your|ihre?|how|wie)\b|€|EUR|room|zimmer|entire|gesamte|included|booking\.com|suche|search|https?:/i;
if(!r.title&&L.length<250)r.title=L.find(x=>x.length<70&&/\S\s+\S/.test(x)&&!off.test(x)&&!/[.!?:]$/.test(x)&&/\b(\w*hotel|lodge|apartments?|guest ?house|gästehaus|villa|cottage|suites?|manor|b&b|inn|house|haus|resort|retreat|hostel|boutique|residence|camp)\b/i.test(x))||'';
if(!r.title&&L.length<40)r.title=L.find(x=>x.length>3&&x.length<90&&!off.test(x)&&!dates(x).length&&!/https?:|€|EUR|ZAR|storn|cancel|zahl|nächte|nacht\b|night|check-|anreise|abreise|booking|buchung|vielen dank|thank|hallo|guten tag|pin|bestätig|zum hauptinhalt|anmelden|registrieren|bewertung|preis|price|breakfast|frühstück|refund|included|taxes|adults|erwachsene|prepayment|review|^\W*\d/i.test(x))||'';
return r}
// Ausstattung und Hausregeln aus Inserat, Screenshot oder Bestätigung
function leseInfos(text){const t=text.replace(/[\u00a0\u202f]/g,' ').replace(/\b(?:botanisch\w*|botanical) (?:garten|gardens?)\b/gi,''),has=re=>[...t.matchAll(new RegExp(re,'gi'))].some(m=>!/(?:\bkeine?n?\b|\bno\b|\bnicht\b|\bohne\b|\bwithout\b)[^.\n]{0,14}$/i.test(t.slice(Math.max(0,m.index-24),m.index))&&!/^[^.\n]{0,45}(?:nicht (?:verfügbar|vorhanden|gestattet)|not (?:available|allowed))/i.test(t.slice(m.index+m[0].length,m.index+m[0].length+70)));
const A=[['WLAN','\\bwlan\\b|\\bwi-?fi\\b'],['Parkplatz','parkplatz|parkplätze|privatparkplatz|\\bparking\\b'],['Pool','\\bpool\\b|swimmingpool|schwimmbad'],['Klimaanlage','klimaanlage|klimatisiert|air[- ]?condition'],['Küche','\\bküche\\b|küchenzeile|kitchen(?:ette)?\\b'],['Grill','\\bgrill(?!ed)|\\bbraai|barbecue|\\bbbq\\b'],['Terrasse','terrasse|\\bterrace|\\bpatio\\b'],['Balkon','\\bbalkon|\\bbalcony'],['Garten','\\bgarten\\b|\\bgarden\\b'],['Meerblick','meerblick|sea ?view|ocean ?view'],['Waschmaschine','waschmaschine|washing machine'],['Wäscheservice','wäscheservice|laundry'],['Kaffee und Tee','kaffee- und tee|tea/coffee|coffee machine|kaffeemaschine'],['Kühlschrank','kühlschrank|refrigerator|\\bfridge'],['Flughafentransfer','flughafen(?:shuttle|transfer)|airport (?:shuttle|transfer)'],['Bar','\\bbar\\b'],['Kamin','\\bkamin\\b|fireplace'],['Safe','zimmersafe|\\bsafe\\b(?! )|safety deposit']].filter(a=>has(a[1])).map(a=>a[0]),R=[],add=(re,s)=>{const m=re.exec(t);if(m)R.push(typeof s==='function'?s(m):s)};
add(/rauchen ist nicht gestattet|rauchen verboten|smoking is not allowed|no smoking/i,'Rauchen nicht erlaubt');
add(/haustiere sind (?:\w+ )?nicht (?:gestattet|erlaubt)|pets are not allowed|no pets/i,'Keine Haustiere');if(!R.includes('Keine Haustiere'))add(/haustiere sind (?:auf anfrage )?(?:gestattet|erlaubt)|pets are allowed/i,'Haustiere erlaubt');
add(/partys?(?:\/| |,)[^.\n]{0,30}(?:nicht (?:gestattet|erlaubt))|parties[^.\n]{0,20}not allowed/i,'Keine Partys');
add(/(?:ruhezeiten|ruhezeit|quiet hours)[^\d]{0,80}(\d\d:\d\d)\D{1,20}(\d\d:\d\d)/i,m=>`Ruhezeit ${m[1]} bis ${m[2]} Uhr`);
add(/ankunftszeit[^.\n]{0,40}mit|(?:im voraus|vorab)[^.\n]{0,40}ankunftszeit|inform[^.\n]{0,60}(?:arrival time|time of arrival)/i,'Ankunftszeit vorab mitteilen');
add(/mindestalter[^.\d]{0,50}(\d\d)|minimum age[^.\d]{0,50}(\d\d)/i,m=>`Mindestalter ${m[1]||m[2]} Jahre`);
add(/kaution[^.\n]{0,30}?((?:€|EUR|ZAR)\s?[\d.,]*\d)|damage deposit[^.\n]{0,30}?((?:€|EUR|ZAR)\s?[\d.,]*\d)/i,m=>'Kaution '+(m[1]||m[2]));
add(/(?:zahlungsmethoden|payment methods|cards accepted)[^.]{0,40}\n\s*(?:barzahlung|cash only)\s*\n/i,'Vor Ort nur Barzahlung');
return{amen:A.join(', '),rules:R.join('\n')}}
if(typeof module!=='undefined'){module.exports=leseBooking;module.exports.infos=leseInfos}
