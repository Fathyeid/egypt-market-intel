(function(){
var L10={ar:{ttl:'مركز استخبارات السوق المصري',pages:['نظرة عامة','السفن والشحنات','الواردات','الصادرات','استخبارات الموانئ','أخبار السوق','المناقصات','أسعار السوق المحلي','دليل الشركات','محلل الذكاء الاصطناعي','التحليلات التاريخية','التنبيهات'],
 na:'البيانات غير متاحة',need:'المصدر المطلوب للتفعيل',upd:'آخر تحديث',src:'المصدر',live:'تحديث مباشر',tot:'سفن في المنطقة',cargo:'سفن شحن/بضائع',toEg:'متجهة إلى مصر (حسب الوجهة المعلنة)',atPort:'داخل نطاق ميناء مصري',anch:'واقفة/في الانتظار داخل النطاق',moving:'تتحرك داخل نطاق الميناء',
 name:'الاسم',type:'النوع',dest:'الوجهة',eta:'ETA',sp:'السرعة (عقدة)',st:'الحالة',port:'الميناء',all:'الكل',cg:'شحن فقط',search:'بحث (اسم/IMO/MMSI)',exp:'تصدير CSV',rel:'الموثوقية',relv:'مرتفعة: موقع AIS فعلي',unk:'غير متاح من AIS',
 note:'ملاحظة: AIS المجاني يعطي موقع وهوية السفينة ووجهتها المعلنة فقط. الحمولة بالطن والمستورد والمورد والسعر غير متاحة من أي مصدر مجاني ولن تُعرض إلا عند ربط مصدر مرخص. التغطية أرضية وقد تكون جزئية.',
 nav:'سيتم تفعيله في المرحلة'},
en:{ttl:'Egypt Market Intelligence',pages:['Overview','Vessels & Cargo','Imports','Exports','Port Intelligence','Market News','Tenders','Local Prices','Companies','AI Analyst','Historical Analytics','Alerts'],
 na:'Data unavailable',need:'Source needed to enable',upd:'Last updated',src:'Source',live:'Live refresh',tot:'Vessels in area',cargo:'Cargo ships',toEg:'Heading to Egypt (declared destination)',atPort:'Inside an Egyptian port zone',anch:'Stationary / waiting in zone',moving:'Moving inside port zone',
 name:'Name',type:'Type',dest:'Destination',eta:'ETA',sp:'Speed (kn)',st:'Status',port:'Port',all:'All',cg:'Cargo only',search:'Search (name/IMO/MMSI)',exp:'Export CSV',rel:'Reliability',relv:'High: real AIS position',unk:'Not available from AIS',
 note:'Note: free AIS gives position, identity and declared destination only. Cargo tonnage, importer, supplier and prices are not in any free source and are shown only when a licensed source is connected. Coverage is terrestrial and may be partial.',
 nav:'Planned for stage'}};
var PORTS=[['Alexandria','الإسكندرية',31.19,29.87,5,['EGALY','ALEXANDRIA','ALEX']],['Dekheila','الدخيلة',31.14,29.80,4,['EGDEK','DEKHEILA']],['Damietta','دمياط',31.48,31.78,6,['EGDAM','DAMIETTA']],['Port Said','بورسعيد',31.27,32.31,6,['EGPSD','PORT SAID','PORTSAID']],['East Port Said','شرق بورسعيد',31.26,32.35,6,['EGEPS','EAST PORT','EGPSE']],['Abu Qir','أبو قير',31.32,30.07,5,['EGABK','ABU QIR','ABUKIR']],['Safaga','سفاجا',26.75,33.94,5,['EGSAF','SAFAGA']],['Suez','السويس',29.95,32.55,6,['EGSUZ','SUEZ']],['Sokhna','السخنة',29.60,32.36,7,['EGSOK','SOKHNA','AIN SOKHNA','ADABIYA']],['Adabiya','الأدبية',29.87,32.47,5,['EGADA','ADABIYA']]];
var NAV={0:'under way',1:'at anchor',2:'not under command',3:'restricted',5:'moored',6:'aground',7:'fishing',8:'sailing',15:'n/a'};
var lang=localStorage.lang||'ar',page=0,ships=JSON.parse(localStorage.emiShips||'{}'),fetched=null,map,layer;
var $=function(i){return document.getElementById(i)};
function T(k){return L10[lang][k]}
function km(a,b,c,d){var R=6371,r=Math.PI/180,x=(c-a)*r,y=(d-b)*r,h=Math.sin(x/2)*Math.sin(x/2)+Math.cos(a*r)*Math.cos(c*r)*Math.sin(y/2)*Math.sin(y/2);return 2*R*Math.asin(Math.sqrt(h))}
function portOf(s){for(var i=0;i<PORTS.length;i++){var p=PORTS[i];if(km(s.lat,s.lon,p[2],p[3])<=p[4])return p}return null}
function toEgypt(s){var d=(s.dest||'').toUpperCase();if(!d)return null;for(var i=0;i<PORTS.length;i++)if(PORTS[i][5].some(function(k){return d.indexOf(k)>=0}))return PORTS[i];return /^EG|EGYPT/.test(d)?{0:'Egypt'}:null}
function isCargo(s){return s.type>=70&&s.type<=79}
function status(s){var p=portOf(s);if(p)return (s.sog<0.5||s.nav==1||s.nav==5)?'anch':'mov';return toEgypt(s)?'enroute':'other'}
function cname(p){return lang=='ar'?p[1]:p[0]}
function NA(title,src){return '<div class="na"><h3>'+title+' — '+T('na')+'</h3><div>'+T('need')+': <b>'+src+'</b></div></div>'}
function ts(){return fetched?new Date(fetched).toLocaleString():'-'}
function all(){return Object.values(ships)}
function merge(j){j.ships.forEach(function(s){var o=ships[s.mmsi]||{};Object.keys(s).forEach(function(k){if(s[k]!==undefined&&s[k]!==''&&s[k]!==null)o[k]=s[k]});ships[s.mmsi]=o});
 var cut=Date.now()-12*3600e3;Object.keys(ships).forEach(function(k){if(ships[k].seen&&Date.parse(ships[k].seen.length>19&&!/[Z+]/.test(ships[k].seen.slice(19))?ships[k].seen.slice(0,19)+'Z':ships[k].seen)<cut)delete ships[k]});
 localStorage.emiShips=JSON.stringify(ships);fetched=j.fetched_at;$('stat').textContent=T('upd')+': '+ts()+' · '+j.source+' · '+j.count;render()}
function load(){$('stat').textContent='...';
 return fetch('/api/ships').then(function(r){return r.json()}).catch(function(){return{ok:false}}).then(function(j){
  if(j.ok&&j.count>0){return merge(j)}
  return fetch('/api/ais?secs=20').then(function(r){return r.json()}).then(function(k){
   if(!k.ok){$('stat').textContent='AIS: '+k.error;return}
   if(k.diag&&k.diag.errors&&k.diag.errors.length)$('stat').textContent='AIS error: '+k.diag.errors[0];
   merge(k);if(k.diag)$('stat').textContent+=' · msgs '+k.diag.messages}).catch(function(){$('stat').textContent='API error'})})}
function cards(a){return '<div class="cards">'+a.map(function(c){return '<div class="card '+(c[2]||'')+'"><small>'+c[0]+'</small><b>'+c[1]+'</b></div>'}).join('')+'</div>'}
function foot(){return '<div class="src">'+T('src')+': aisstream.io · '+T('upd')+': '+ts()+' · '+T('rel')+': '+T('relv')+'</div><div class="na">'+T('note')+'</div>'}
function overview(){var a=all(),c=a.filter(isCargo),e=a.filter(function(s){return toEgypt(s)}),ip=a.filter(portOf),an=ip.filter(function(s){return status(s)=='anch'});
 return cards([[T('tot'),a.length,'sea'],[T('cargo'),c.length,'sea'],[T('toEg'),e.length,'key'],[T('atPort'),ip.length,'key'],[T('anch'),an.length,'sea'],[T('moving'),ip.length-an.length,'sea']])+foot()+
 NA(lang=='ar'?'إجمالي الواردات/الصادرات والأسعار':'Import/export totals and prices','UN Comtrade (stage 2)')}
function vessels(){var q=($('q')||{}).value||'',onlyC=($('oc')||{}).checked,a=all().filter(function(s){return(!onlyC||isCargo(s))&&(!q||(s.name+' '+s.imo+' '+s.mmsi).toLowerCase().indexOf(q.toLowerCase())>=0)});
 var rows=a.slice().sort(function(x,y){return (toEgypt(y)?1:0)-(toEgypt(x)?1:0)}).slice(0,600);
 var h='<div style="margin-bottom:8px"><input id="q" placeholder="'+T('search')+'" value="'+q+'"> <label><input type="checkbox" id="oc" '+(onlyC?'checked':'')+'> '+T('cg')+'</label> <button id="csv">'+T('exp')+'</button></div><div id="map"></div>';
 h+='<div class="tw"><table><tr><th>'+T('name')+'</th><th>IMO</th><th>MMSI</th><th>'+T('type')+'</th><th>'+T('dest')+'</th><th>'+T('eta')+'</th><th>'+T('sp')+'</th><th>'+T('port')+'</th><th>'+T('st')+'</th></tr>';
 rows.forEach(function(s){var p=portOf(s),e=s.eta&&s.eta.Month?s.eta.Day+'/'+s.eta.Month+' '+s.eta.Hour+':'+('0'+s.eta.Minute).slice(-2)+' UTC':'-';h+='<tr><td>'+(s.name||'-')+'</td><td>'+(s.imo||'-')+'</td><td>'+s.mmsi+'</td><td>'+(s.type||'-')+'</td><td>'+(s.dest||'-')+'</td><td>'+e+'</td><td>'+(s.sog!=null?s.sog:'-')+'</td><td>'+(p?cname(p):'-')+'</td><td>'+(NAV[s.nav]||'-')+'</td></tr>'});
 h+='</table></div>'+foot()+NA(lang=='ar'?'الحمولة بالطن، المورد، المستورد، الوكيل الملاحي':'Cargo tonnage, supplier, importer, shipping agent','Licensed port-call / bill-of-lading data (e.g. Kpler, Vortexa, ports authority feeds)');
 setTimeout(function(){var q=$('q'),oc=$('oc');q.onchange=oc.onchange=function(){main()};$('csv').onclick=function(){csv(rows)};drawMap(rows)},0);return h}
function drawMap(rows){if(!window.L||!$('map'))return;map=L.map('map').setView([31,31],6);L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'© OpenStreetMap'}).addTo(map);
 PORTS.forEach(function(p){L.circle([p[2],p[3]],{radius:p[4]*1000,color:'#c8962b',weight:1}).bindTooltip(cname(p)).addTo(map)});
 rows.forEach(function(s){var e=toEgypt(s);L.circleMarker([s.lat,s.lon],{radius:isCargo(s)?5:3,color:e?'#c8962b':'#1769c2',fillOpacity:.8}).bindPopup('<b>'+(s.name||s.mmsi)+'</b><br>IMO '+(s.imo||'-')+'<br>'+T('dest')+': '+(s.dest||'-')+'<br>'+T('sp')+': '+s.sog+'<br>'+T('src')+': AIS '+(s.seen||'')).addTo(map)})}
function csv(rows){var c='name,imo,mmsi,type,dest,lat,lon,sog,seen\n'+rows.map(function(s){return [s.name,s.imo,s.mmsi,s.type,s.dest,s.lat,s.lon,s.sog,s.seen].map(function(v){return '"'+(v==null?'':v)+'"'}).join(',')}).join('\n');var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([c],{type:'text/csv'}));a.download='vessels.csv';a.click()}
function ports(){var h='<div class="tw"><table><tr><th>'+T('port')+'</th><th>'+T('toEg')+'</th><th>'+T('anch')+'</th><th>'+T('moving')+'</th></tr>';
 PORTS.forEach(function(p){var inz=all().filter(function(s){var x=portOf(s);return x===p}),en=all().filter(function(s){var x=toEgypt(s);return x&&x[0]===p[0]&&!portOf(s)});h+='<tr><td>'+cname(p)+'</td><td>'+en.length+'</td><td>'+inz.filter(function(s){return status(s)=='anch'}).length+'</td><td>'+inz.filter(function(s){return status(s)=='mov'}).length+'</td></tr>'});
 return h+'</table></div>'+foot()+NA(lang=='ar'?'معدلات التفريغ، مدة الانتظار، سجل الموانئ التاريخي':'Discharge rates, waiting time, port history','Always-on AIS collector (stage 2) + port authority data')}
var NEED=[null,null,['Imports','UN Comtrade (free key) + CAPMAS + customs; shipment-level CIF/importer needs licensed data','2'],['Exports','UN Comtrade + CAPMAS','2'],null,['News','Official-site / Google News RSS (GASC, Ministry of Supply, Agriculture, CAPMAS, NFSA, Customs)','3'],['Tenders','GASC / Mostakbal Misr announcements via news feeds; results only where published','3'],['Local prices','No free official feed: manual entry (indicative vs confirmed) or licensed price provider','4'],['Companies','Source-linked directory, manual seed + company sites','4'],['AI Analyst','Gemini key, answers grounded only on stored rows with cited sources','5'],['History','Comtrade/FAOSTAT/USDA + collector history','2'],['Alerts','Collector + Telegram/email delivery','5']];
var COMS=[['wheat','القمح','Wheat'],['maize','الذرة','Maize'],['soybeans','فول الصويا','Soybeans'],['soy_meal','كسب الصويا','Soy meal'],['soy_oil','زيت الصويا','Soy oil'],['barley','الشعير','Barley'],['rice','الأرز','Rice'],['sugar','السكر','Sugar'],['bran','النخالة','Bran']];
var tc='wheat',tcache={};
function tradePage(flow,hist){var key=flow+tc,d=tcache[key],h='<div style="margin-bottom:10px"><select id="tcs">'+COMS.map(function(c){return '<option value="'+c[0]+'"'+(c[0]==tc?' selected':'')+'>'+(lang=='ar'?c[1]:c[2])+'</option>'}).join('')+'</select> <button id="tcsv">'+T('exp')+'</button></div>';
 setTimeout(function(){var e=$('tcs');if(e)e.onchange=function(){tc=e.value;main()}},0);
 if(!d){fetch('/api/trade?flow='+flow+'&c='+tc).then(function(r){return r.json()}).then(function(j){tcache[key]=j;main()}).catch(function(){tcache[key]={ok:false,error:'fetch failed'};main()});return h+'<div class="src">...</div>'}
 if(!d.ok)return h+NA(L10[lang].pages[flow=='M'?2:3],'UN Comtrade ('+d.error+')');
 var yrs=Object.keys(d.total).sort().reverse(),max=Math.max.apply(null,yrs.map(function(y){return d.total[y].usd||0}))||1;
 h+='<div class="tw"><table><tr><th>'+(lang=='ar'?'السنة':'Year')+'</th><th>USD</th><th></th><th>MT</th></tr>';
 yrs.forEach(function(y,i){var t=d.total[y],pv=d.total[+y-1],ch=pv&&pv.usd?((t.usd/pv.usd-1)*100).toFixed(1)+'%':'-';h+='<tr><td>'+y+'</td><td>'+Math.round(t.usd/1e6).toLocaleString()+' M <small>('+ch+')</small></td><td style="width:40%"><div style="background:#1769c2;height:10px;width:'+(t.usd/max*100)+'%"></div></td><td>'+(t.kg?Math.round(t.kg/1000).toLocaleString():T('na'))+'</td></tr>'});
 h+='</table></div>';
 if(!hist){var ly=yrs.find(function(y){return d.byPartner[y]&&d.byPartner[y].length});if(ly){h+='<h3 style="color:var(--navy)">'+(flow=='M'?(lang=='ar'?'دول المنشأ':'Origins'):(lang=='ar'?'الدول المستوردة':'Destinations'))+' '+ly+'</h3><div class="tw"><table><tr><th>'+(lang=='ar'?'الدولة':'Country')+'</th><th>USD M</th><th>%</th></tr>';var tot=d.total[ly]?d.total[ly].usd:1;d.byPartner[ly].slice(0,15).forEach(function(p){h+='<tr><td>'+p.partnerName+'</td><td>'+Math.round(p.usd/1e6).toLocaleString()+'</td><td>'+(p.usd/tot*100).toFixed(1)+'</td></tr>'});h+='</table></div>'}}
 h+='<div class="src">'+T('src')+': '+d.source+' · '+d.reporter+' · HS '+d.hs+' · '+T('upd')+': '+new Date(d.fetched_at).toLocaleString()+(d.truncated?' · partial (500-row cap)':'')+'</div><div class="na">'+d.note+' '+(lang=='ar'?'الأوزان بالطن غير متاحة في الواجهة المجانية بدون مفتاح؛ الأسعار للطن تُحسب عند توفرها. بيانات الشحنات والمستوردين والأسعار الفعلية غير متاحة مجاناً.':'Tonnage is not returned by the keyless API; per-tonne prices are computed only when weight exists. Shipment-level importer/price data is not available free.')+'</div>';
 setTimeout(function(){var b=$('tcsv');if(b)b.onclick=function(){var c='year,partner,usd,kg\n';Object.keys(d.total).forEach(function(y){c+=y+',World,'+d.total[y].usd+','+(d.total[y].kg||'')+'\n';(d.byPartner[y]||[]).forEach(function(p){c+=y+',"'+p.partnerName+'",'+p.usd+','+(p.kg||'')+'\n'})});var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([c],{type:'text/csv'}));a.download='egypt-trade.csv';a.click()}},0);return h}
function main(){var m=$('main'),h;if(page==0)h=overview();else if(page==1)h=vessels();else if(page==4)h=ports();else if(page==2)h=tradePage('M');else if(page==3)h=tradePage('X');else if(page==10)h=tradePage('M',1);else{var n=NEED[page];h=NA(L10[lang].pages[page],n[1])+'<div class="src">'+T('nav')+' '+n[2]+'</div>'}m.innerHTML=h}
function render(){document.documentElement.lang=lang;document.documentElement.dir=lang=='ar'?'rtl':'ltr';$('ttl').textContent=T('ttl');$('lang').textContent=lang=='ar'?'EN':'AR';
 $('nav').innerHTML=L10[lang].pages.map(function(p,i){return '<a href="#'+i+'" class="'+(i==page?'on':'')+'">'+p+'</a>'}).join('');main()}
$('lang').onclick=function(){lang=lang=='ar'?'en':'ar';localStorage.lang=lang;render()};
window.onhashchange=function(){page=parseInt(location.hash.slice(1))||0;render()};page=parseInt(location.hash.slice(1))||0;
render();load();setInterval(load,60000);
})();
