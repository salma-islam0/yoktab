/* ===== app.js =====
   ده مخ الموقع: بيحفظ البيانات، بيرسم كل صفحة، وبيتعامل مع الضغطات.
   الكلام نفسه (الأذكار والحسنات) في data.js، وده بيقراه من هناك. */

(function(){
document.documentElement.dir='rtl'; document.documentElement.lang='ar';
var AR=function(n){return Number(n).toLocaleString('ar-EG')};

/* ---------- state ---------- */
var HOST_THEME=document.documentElement.getAttribute('data-theme');
var KEY='hasana-v1', mem=null;
function pad(n){return n<10?'0'+n:''+n}
function ds(d){return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())}
function dayOfYear(){var d=new Date();return Math.floor((new Date(d.getFullYear(),d.getMonth(),d.getDate())-new Date(d.getFullYear(),0,0))/864e5)}
function load(){try{var r=localStorage.getItem(KEY);if(r)return JSON.parse(r)}catch(e){}return mem}
var S=(function(){
  var s=load()||{}, t=ds(new Date()), n=new Date(), y=ds(new Date(n.getFullYear(),n.getMonth(),n.getDate()-1));
  s.total=s.total||0;
  s.set=Object.assign({hourly:false,quiet:true,sound:true,vol:1,theme:'auto'},s.set||{});
  s.tas=s.tas||{p:0,target:33,c:{}};
  s.hIdx=s.hIdx||0;
  s.cat=s.cat||'m';
  if(!s.day||s.day.date!==t){s.day={date:t,dhikr:0,deeds:[],azkar:{},deedIdx:dayOfYear()%DEEDS.length}}
  delete s.streak;
  s.hist=s.hist||{};
  if(s.day.deeds.length){var hh=s.hist[t]=s.hist[t]||{d:0,k:0};if(!hh.d)hh.d=s.day.deeds.length}
  return s;
})();
function save(){mem=S;try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
function rollDay(){var t=ds(new Date());if(S.day.date!==t){S.day={date:t,dhikr:0,deeds:[],azkar:{},deedIdx:dayOfYear()%DEEDS.length};save();return true}return false}
function hday(){var t=S.day.date;S.hist[t]=S.hist[t]||{d:0,k:0};return S.hist[t]}
function addDhikr(k){rollDay();S.day.dhikr+=k;S.total+=k;hday().k+=k}
function calc(){
  var h=S.hist, days=Object.keys(h).filter(function(k){return h[k].d>0}).sort(), set={};
  days.forEach(function(k){set[k]=1});
  var now=new Date(), t=ds(now), n=0, d=new Date(now.getFullYear(),now.getMonth(),now.getDate());
  var doneToday=!!set[t];
  if(!doneToday)d.setDate(d.getDate()-1);
  while(set[ds(d)]){n++;d.setDate(d.getDate()-1)}
  var best=0,run=0,prev=null;
  days.forEach(function(k){
    var p=k.split('-'), dt=new Date(+p[0],+p[1]-1,+p[2]);
    if(prev&&Math.round((dt-prev)/864e5)===1)run++;else run=1;
    if(run>best)best=run; prev=dt;
  });
  return {cur:n,best:best,total:days.length,deeds:days.reduce(function(a,k){return a+h[k].d},0),doneToday:doneToday,set:set};
}
var SUN='<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9L17 7M7 17l-2.1 2.1"/></svg>';
var MOON='<svg viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>';
function effTheme(){
  var t=S.set.theme;
  if(t==='dark'||t==='light')return t;
  if(HOST_THEME==='dark'||HOST_THEME==='light')return HOST_THEME;
  try{return window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}catch(e){return 'light'}
}
function applyTheme(){
  var r=document.documentElement, t=S.set.theme;
  if(t==='dark'||t==='light')r.setAttribute('data-theme',t);
  else if(HOST_THEME)r.setAttribute('data-theme',HOST_THEME);
  else r.removeAttribute('data-theme');
  var b=$('themebtn');
  if(b){var dk=effTheme()==='dark';b.innerHTML=dk?SUN:MOON;b.setAttribute('aria-label',dk?'مظهر فاتح':'مظهر داكن')}
}
function buzz(p){try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}}
function $(id){return document.getElementById(id)}

/* ---------- today ---------- */
function greet(){var h=new Date().getHours();return h<12?'صباح الخير':(h<18?'يومك سعيد':'مساء الخير')}
function suggestCat(){var h=new Date().getHours();if(h>=4&&h<12)return 'm';if(h>=15&&h<22)return 'e';if(h>=22||h<4)return 's';return null}
function catById(id){return CATS.filter(function(c){return c.id===id})[0]}
function renderToday(){
  var d=DEEDS[S.day.deedIdx], done=S.day.deeds.indexOf(S.day.deedIdx)>-1;
  var sc=suggestCat(), sug=sc?catById(sc):null;
  var hp=HOURLY[S.hIdx%HOURLY.length];
  $('s-today').innerHTML=
   '<p class="hello">'+greet()+'</p>'+
   '<div class="hero"><div class="eyebrow">حسنة النهاردة</div><h2>'+d.t+'</h2><div class="src">'+d.s+'</div>'+
   '<div class="row"><button class="btn on-hero" data-act="deedDone"'+(done?' disabled':'')+'>'+(done?'اتسجلت ✓':'عملتها')+'</button>'+
   '<button class="btn ghost" data-act="deedNext">حاجة تانية</button></div></div>'+
   (sug?'<button class="link" data-act="openCat" data-cat="'+sug.id+'"><span><b>أذكار '+sug.name+'</b><br><span class="muted">الوقت مناسب لها دلوقتي</span></span><span aria-hidden="true">‹</span></button>':'')+
   '<div class="card"><h3>ذكر الساعة</h3><div class="dhikr">'+hp+'</div><button class="btn" data-act="hourDone">قلتها</button></div>'+
   '<div class="stats">'+
    '<div class="stat"><b>'+AR(S.day.dhikr)+'</b><span>ذكر النهاردة</span></div>'+
    '<div class="stat"><b>'+AR(S.day.deeds.length)+'</b><span>أعمال خير النهاردة</span></div>'+
    '<button class="stat" data-act="tab" data-tab="streak"><b>'+AR(calc().cur)+'</b><span>يوم ورا بعض</span></button>'+
   '</div>';
}

/* ---------- azkar ---------- */
function doneCount(c){var k=0;c.items.forEach(function(it,i){if((S.day.azkar[c.id+':'+i]||0)>=it.n)k++});return k}
function cardHTML(c,i){
  var it=c.items[i], v=S.day.azkar[c.id+':'+i]||0, done=v>=it.n;
  return '<button class="zk'+(done?' done':'')+'" id="zk'+i+'" data-act="zk" data-i="'+i+'" aria-label="اضغط للعد">'+
   '<div class="txt">'+it.t+'</div>'+(it.note?'<div class="note">'+it.note+'</div>':'')+
   '<div class="meta"><div class="bar"><i style="width:'+Math.min(100,v/it.n*100)+'%"></i></div>'+
   '<span class="cnt">'+(done?'<span class="tick">تم ✓</span>':AR(v)+' / '+AR(it.n))+'</span></div></button>';
}
function renderAzkar(){
  var c=catById(S.cat)||CATS[0];
  var chips=CATS.map(function(k){
    return '<button class="chip" data-act="cat" data-cat="'+k.id+'" aria-pressed="'+(k.id===c.id)+'">'+k.name+'<small>'+AR(doneCount(k))+'/'+AR(k.items.length)+'</small></button>';
  }).join('');
  var cards=c.items.map(function(_,i){return cardHTML(c,i)}).join('');
  $('s-azkar').innerHTML='<div class="chips">'+chips+'</div><p class="muted" style="margin-bottom:12px">اضغط على الذكر عشان تعدّه</p>'+cards;
}
function tapZk(i){
  var c=catById(S.cat), it=c.items[i], k=c.id+':'+i, v=S.day.azkar[k]||0;
  if(v>=it.n)return;
  v++; S.day.azkar[k]=v; addDhikr(1); save();
  buzz(v>=it.n?[30,40,30]:8);
  var el=$('zk'+i); el.outerHTML=cardHTML(c,i); var n=$('zk'+i); if(n)n.focus({preventScroll:true});
  var chip=document.querySelector('.chip[data-cat="'+c.id+'"] small'); if(chip)chip.textContent=AR(doneCount(c))+'/'+AR(c.items.length);
}

/* ---------- tasbeeh ---------- */
var CIRC=2*Math.PI*108;
function renderTas(){
  var p=S.tas.p, cnt=S.tas.c[p]||0, tg=S.tas.target;
  var frac=tg?Math.min(cnt/tg,1):((cnt%33)/33);
  var chips=PHRASES.map(function(t,i){return '<button class="chip" data-act="tasPhrase" data-i="'+i+'" aria-pressed="'+(i===p)+'">'+t+'</button>'}).join('');
  var tgs=[33,100,0].map(function(t){return '<button class="chip" data-act="tasTarget" data-t="'+t+'" aria-pressed="'+(t===tg)+'">'+(t?AR(t):'بدون حد')+'</button>'}).join('');
  $('s-tasbeeh').innerHTML=
   '<div class="chips">'+chips+'</div>'+
   '<button class="ringbtn" data-act="tasTap" aria-label="سبّح">'+
    '<svg viewBox="0 0 248 248"><circle cx="124" cy="124" r="108" fill="none" stroke="var(--chip)" stroke-width="12"/>'+
    '<circle id="ring" cx="124" cy="124" r="108" fill="none" stroke="var(--accent)" stroke-width="12" stroke-linecap="round" stroke-dasharray="'+CIRC+'" stroke-dashoffset="'+(CIRC*(1-frac))+'"/></svg>'+
    '<span class="mid"><span class="big" id="tasn">'+AR(cnt)+'</span><span class="muted">'+(tg?'من '+AR(tg):'اضغط للتسبيح')+'</span></span></button>'+
   '<div class="tphrase" id="tasp">'+PHRASES[p]+'</div>'+
   '<div class="center muted" id="tasmsg" style="min-height:1.6em;margin-top:6px"></div>'+
   '<div class="beads" aria-hidden="true"></div>'+
   '<div class="muted" style="margin-bottom:6px">الهدف</div><div class="chips">'+tgs+'</div>'+
   '<div class="center"><button class="btn ghost" style="color:var(--muted)" data-act="tasReset">ابدأ من الأول</button></div>';
}
function tapTas(){
  var p=S.tas.p, tg=S.tas.target, c=(S.tas.c[p]||0)+1;
  S.tas.c[p]=c; addDhikr(1); save();
  var frac=tg?Math.min(c/tg,1):((c%33)/33);
  $('tasn').textContent=AR(c);
  $('ring').setAttribute('stroke-dashoffset',CIRC*(1-frac));
  if(tg&&c===tg){buzz([40,50,40,50,90]);$('tasmsg').textContent='ما شاء الله، كملت '+AR(tg)}
  else{buzz(8);if(tg&&c>tg)$('tasmsg').textContent='';}
}

/* ---------- streak ---------- */
var vm=null, MIL=[3,7,14,30,50,100,200,365], DN=['سبت','أحد','اتنين','تلات','أربع','خميس','جمعة'];
function renderStreak(){
  var c=calc(), now=new Date(), t=ds(now);
  if(!vm)vm={y:now.getFullYear(),m:now.getMonth()};
  var next=MIL.filter(function(x){return x>c.cur})[0]||(c.cur+100);
  var lo=MIL.filter(function(x){return x<=c.cur}).pop()||0;
  var pct=Math.min(100,Math.max(0,(c.cur-lo)/(next-lo)*100));
  var msg=c.doneToday?'النهاردة اتسجلت، ما شاء الله':(c.cur>0?'حسنة صغيرة النهاردة وتكمل السلسلة':'أول حسنة النهاردة هتبدأ السلسلة');
  var first=new Date(vm.y,vm.m,1), dim=new Date(vm.y,vm.m+1,0).getDate(), off=(first.getDay()+1)%7;
  var cells=DN.map(function(n){return '<div class="dn">'+n+'</div>'}).join('');
  for(var i=0;i<off;i++)cells+='<div class="d empty"></div>';
  for(var d=1;d<=dim;d++){
    var k=vm.y+'-'+pad(vm.m+1)+'-'+pad(d);
    cells+='<div class="d'+(c.set[k]?' on':'')+(k===t?' today':'')+(k>t?' future':'')+'"'+(c.set[k]?' aria-label="يوم '+AR(d)+' فيه حسنة"':'')+'>'+AR(d)+'</div>';
  }
  var title=new Intl.DateTimeFormat('ar-EG',{month:'long',year:'numeric'}).format(first);
  var isNow=(vm.y===now.getFullYear()&&vm.m===now.getMonth());
  $('s-streak').innerHTML=
   '<div class="streakhero"><div class="lbl">السلسلة الحالية</div><div class="num">'+AR(c.cur)+'</div><div class="lbl">يوم ورا بعض</div>'+
   '<div class="mile"><i style="width:'+pct+'%"></i></div><div class="lbl">الهدف الجاي: '+AR(next)+' يوم</div>'+
   '<div class="state">'+msg+'</div>'+
   (c.doneToday?'':'<button class="btn on-hero" data-act="tab" data-tab="today">حسنة النهاردة</button>')+'</div>'+
   '<div class="stats">'+
    '<div class="stat"><b>'+AR(c.best)+'</b><span>أطول سلسلة</span></div>'+
    '<div class="stat"><b>'+AR(c.total)+'</b><span>أيام فيها حسنات</span></div>'+
    '<div class="stat"><b>'+AR(c.deeds)+'</b><span>أعمال خير</span></div>'+
   '</div>'+
   '<div class="card"><div class="cal-head"><button class="iconbtn" data-act="mprev" aria-label="الشهر اللي فات">›</button><b>'+title+'</b>'+
   '<button class="iconbtn" data-act="mnext" aria-label="الشهر الجاي"'+(isNow?' disabled':'')+'>‹</button></div><div class="cal">'+cells+'</div></div>'+
   '<p class="muted center" style="margin-top:14px">اليوم بيتسجل لما تدوس «عملتها» على حسنة النهاردة.</p>';
}

/* ---------- reminder ---------- */
/* المنصة: متصفح عادي، أو تطبيق أندرويد (Capacitor)، أو تطبيق ويندوز (Electron) */
var CAP=window.Capacitor;
var NATIVE=!!(CAP&&CAP.isNativePlatform&&CAP.isNativePlatform());
var LN=null;
if(NATIVE){try{LN=(CAP.Plugins&&CAP.Plugins.LocalNotifications)||CAP.registerPlugin('LocalNotifications')}catch(e){LN=null}}
var DESK=window.hasanaDesktop||null;
var CH_SOUND='hasana-chime-v1', CH_QUIET='hasana-silent-v1';
var NSTATE='', DAUTO=null;
var timer=null, AC=null, due=0;
function unlockAudio(){
  if(!S.set.sound)return;
  try{var C=window.AudioContext||window.webkitAudioContext;if(!C)return;if(!AC)AC=new C();if(AC.state==='suspended')AC.resume()}catch(e){}
}
function chime(){
  if(!S.set.sound)return;
  unlockAudio(); if(!AC)return;
  try{
    var vol=S.set.vol===0?0.035:0.08, t0=AC.currentTime+0.03;
    var master=AC.createGain(), lp=AC.createBiquadFilter();
    lp.type='lowpass'; lp.frequency.value=2400; master.connect(lp); lp.connect(AC.destination);
    [[523.25,0],[783.99,0.32]].forEach(function(n){
      var st=t0+n[1];
      [[1,1],[2,0.15]].forEach(function(h){
        var o=AC.createOscillator(), g=AC.createGain();
        o.type='sine'; o.frequency.value=n[0]*h[0];
        g.gain.setValueAtTime(0.0001,st);
        g.gain.exponentialRampToValueAtTime(vol*h[1],st+0.05);
        g.gain.exponentialRampToValueAtTime(0.0001,st+1.7);
        o.connect(g); g.connect(master); o.start(st); o.stop(st+1.8);
      });
    });
  }catch(e){}
}
function isQuiet(h){return h>=23||h<6}
function notifState(){
  if(!('Notification' in window))return 'unsupported';
  try{return Notification.permission}catch(e){return 'unsupported'}
}
function nextTime(){
  var d=new Date(); d.setMinutes(0,0,0); d.setHours(d.getHours()+1);
  var g=0; while(S.set.quiet&&isQuiet(d.getHours())&&g<30){d.setHours(d.getHours()+1);g++}
  return d.toLocaleTimeString('ar-EG',{hour:'numeric',minute:'2-digit'});
}
function renderSet(){
  var ns=notifState(), st;
  var NOTE=NATIVE?'التذكير بيتجدول على الموبايل نفسه فبيجيلك حتى لو التطبيق مقفول. لو الموبايل فيه توفير طاقة شديد أو التطبيق اتقفل بالقوة ممكن التذكير يتأخر. الأحسن تخلّي التطبيق من غير قيود بطارية.'
    :(DESK?'لما تقفلي الشباك التطبيق بيفضل شغال جنب الساعة عشان التذكير. للخروج بجد: كليك يمين على الأيقونة ثم خروج.'
    :'التذكير بيشتغل لما الصفحة تكون مفتوحة في المتصفح. عشان التنبيهات تيجي وهي مقفولة، استخدمي تطبيق أندرويد أو ويندوز.');
  if(!S.set.hourly)st='التذكير مقفول.';
  else if(NATIVE)st=(NSTATE==='denied')?'الإشعارات مقفولة للتطبيق. افتحي إعدادات الموبايل ثم التطبيقات ثم حسنة ثم الإشعارات وشغّليها.':'التذكير شغال حتى لو التطبيق مقفول. التذكير الجاي الساعة '+nextTime()+'.';
  else if(DESK)st='التذكير شغال طول ما التطبيق مفتوح، حتى لو مصغّر جنب الساعة. التذكير الجاي الساعة '+nextTime()+'.';
  else if(ns==='granted')st='الإشعارات شغالة. التذكير الجاي الساعة '+nextTime()+'.';
  else st='التذكير هيظهر جوه الصفحة طول ما هي مفتوحة. التذكير الجاي الساعة '+nextTime()+'.';
  $('s-reminder').innerHTML=
   '<div class="card" style="margin-top:0"><h3>تذكير كل ساعة</h3><p class="muted">ذكر قصير يظهر لك على رأس كل ساعة.</p>'+
   '<div class="sw"><div><b>فعّل التذكير</b></div><button class="switch" role="switch" data-act="hourly" aria-checked="'+S.set.hourly+'" aria-label="تذكير كل ساعة"></button></div>'+
   '<div class="sw"><div><b>بلاش بالليل</b><span class="muted">من ١١ بالليل لـ ٦ الصبح</span></div><button class="switch" role="switch" data-act="quiet" aria-checked="'+S.set.quiet+'" aria-label="إيقاف التذكير بالليل"></button></div>'+
   '<div class="sw"><div><b>صوت هادي</b><span class="muted">نغمة خفيفة مع التذكير</span></div><button class="switch" role="switch" data-act="sound" aria-checked="'+S.set.sound+'" aria-label="صوت التذكير"></button></div>'+
   (DESK?'<div class="sw"><div><b>تشغيل مع الويندوز</b><span class="muted">عشان التذكير يشتغل من أول ما تفتحي الجهاز</span></div><button class="switch" role="switch" data-act="autostart" aria-checked="'+(!!DAUTO)+'" aria-label="تشغيل مع الويندوز"></button></div>':'')+
   (S.set.sound&&!NATIVE?'<div class="sw"><div><b>علو الصوت</b></div><div class="row"><button class="chip" data-act="vol" data-v="0" aria-pressed="'+(S.set.vol===0)+'">خفيف</button><button class="chip" data-act="vol" data-v="1" aria-pressed="'+(S.set.vol===1)+'">وسط</button></div></div>':'')+
   '<p style="margin-top:10px">'+st+'</p></div>'+
   '<div class="card"><h3>جرّب دلوقتي</h3><p class="muted" style="margin-bottom:10px">شوف شكل التذكير من غير ما تستنى الساعة.</p><button class="btn" data-act="test">وريني تذكير</button></div>'+
   '<div class="card"><h3>المظهر</h3><div class="chips" style="margin:8px 0 0">'+[['auto','تلقائي'],['light','فاتح'],['dark','داكن']].map(function(x){return '<button class="chip" data-act="theme" data-v="'+x[0]+'" aria-pressed="'+(S.set.theme===x[0])+'">'+x[1]+'</button>'}).join('')+'</div></div>'+
   '<div class="card"><h3>ملاحظة</h3><p class="muted">'+NOTE+'</p></div>';
}
function msToHour(){var d=new Date();return ((60-d.getMinutes())*60-d.getSeconds())*1000-d.getMilliseconds()}
/* --- أندرويد: تذكيرات محلية بتتجدول على الموبايل وبتشتغل والتطبيق مقفول --- */
var nchain=Promise.resolve();
function nchan(){return S.set.sound?CH_SOUND:CH_QUIET}
function nativeChannels(){
  return LN.createChannel({id:CH_SOUND,name:'تذكير كل ساعة (بنغمة)',description:'ذكر قصير على رأس كل ساعة',importance:3,visibility:1,sound:'chime.wav',vibration:false})
    .then(function(){return LN.createChannel({id:CH_QUIET,name:'تذكير كل ساعة (بدون صوت)',description:'ذكر قصير على رأس كل ساعة من غير صوت',importance:2,visibility:1,vibration:false})});
}
function nativeEnsure(){
  return LN.checkPermissions().then(function(r){return r.display==='granted'?r:LN.requestPermissions()}).then(function(r){
    NSTATE=r.display;
    return r.display==='granted'?nativeChannels().then(function(){return true}):false;
  });
}
function doNativeSync(){
  if(!LN)return Promise.resolve();
  return LN.getPending().then(function(p){
    var ids=(p.notifications||[]).map(function(n){return {id:n.id}});
    return ids.length?LN.cancel({notifications:ids}):null;
  }).then(function(){
    if(!S.set.hourly)return;
    return nativeEnsure().then(function(ok){
      if(!ok)return;
      var off=dayOfYear(), list=[];
      for(var h=0;h<24;h++){
        if(S.set.quiet&&isQuiet(h))continue;
        list.push({id:100+h,title:'حسنة',body:HOURLY[(h+off)%HOURLY.length],channelId:nchan(),schedule:{on:{hour:h,minute:0},allowWhileIdle:true}});
      }
      return LN.schedule({notifications:list});
    });
  }).then(function(){if(cur==='reminder')renderSet()},function(){});
}
function nativeSync(){nchain=nchain.then(doNativeSync)}
function note(msg){
  $('toastbox').innerHTML='<div class="toast" role="status"><div class="dhikr" style="font-size:1.1rem;margin:0 0 10px">'+msg+'</div><div class="row"><button class="btn on-hero" data-act="toastClose">تمام</button></div></div>';
}
function nativeTest(){
  if(!LN)return;
  nativeEnsure().then(function(ok){
    if(!ok){renderSet();note('الإشعارات مقفولة للتطبيق من إعدادات الموبايل.');return}
    return LN.schedule({notifications:[{id:999,title:'حسنة',body:HOURLY[S.hIdx%HOURLY.length],channelId:nchan(),schedule:{at:new Date(Date.now()+4000),allowWhileIdle:true}}]})
      .then(function(){note('هيجيلك تنبيه كمان ثواني. لو ما ظهرش، اتأكدي إن إشعارات التطبيق مفتوحة.')});
  }).catch(function(){});
}
function schedule(){
  clearTimeout(timer); timer=null;
  if(NATIVE){nativeSync();return}
  if(!S.set.hourly)return;
  var ms=msToHour()+400; due=Date.now()+ms;
  timer=setTimeout(function(){
    /* لو الجهاز كان نايم والتايمر اتأخر أكتر من ربع ساعة، نتخطى التذكير ده */
    if(Date.now()-due<15*60*1000)fire(false);
    schedule();
  },ms);
}
function fire(force){
  if(!force&&S.set.quiet&&isQuiet(new Date().getHours()))return;
  var txt=HOURLY[S.hIdx%HOURLY.length];
  showToast(txt);
  buzz([60,60,60]);chime();
  if(DESK){
    if(!document.hasFocus()){try{DESK.notify('حسنة',txt)}catch(e){}}
  }else if(document.hidden&&notifState()==='granted'){
    try{new Notification('حسنة',{body:txt,lang:'ar',dir:'rtl',silent:S.set.sound?!!(AC&&AC.state==='running'):true})}catch(e){}
  }
}
function showToast(txt){
  $('toastbox').innerHTML='<div class="toast" role="status"><div class="eyebrow">دقّت الساعة، ذكّر نفسك</div><div class="dhikr">'+txt+'</div>'+
   '<div class="row"><button class="btn on-hero" data-act="toastDone">قلتها</button><button class="btn ghost" data-act="toastClose">بعدين</button></div></div>';
}
function toggleHourly(){
  S.set.hourly=!S.set.hourly; save();
  if(!NATIVE&&!DESK&&S.set.hourly&&notifState()==='default'){
    try{var r=Notification.requestPermission(function(){renderSet()});if(r&&r.then)r.then(function(){renderSet()},function(){})}catch(e){}
  }
  schedule(); renderSet();
}

/* ---------- welcome ---------- */
function welcome(){
  var d=DEEDS[S.day.deedIdx];
  $('overlay').innerHTML='<div class="sheetbg"><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="wt">'+
   '<h2 id="wt">'+greet()+'، ابدأ بحسنة</h2><p class="muted">حاجة بسيطة تعملها النهاردة:</p>'+
   '<div class="deed" id="wdeed">'+d.t+'</div><div class="src" id="wsrc" style="margin-bottom:16px">'+d.s+'</div>'+
   '<div class="row"><button class="btn" data-act="welDone">عملتها</button><button class="btn ghost" style="color:var(--accent)" data-act="welNext">حاجة تانية</button><button class="btn ghost" style="color:var(--muted)" data-act="welClose">بعدين</button></div></div></div>';
  var b=document.querySelector('#overlay .btn'); if(b)b.focus();
}
function closeWelcome(){S.welcomed=S.day.date;save();$('overlay').innerHTML=''}

/* ---------- actions ---------- */
function show(tab){
  cur=tab;
  ['today','azkar','tasbeeh','streak','reminder'].forEach(function(t){$('s-'+t).hidden=(t!==tab)});
  Array.prototype.forEach.call(document.querySelectorAll('nav button'),function(b){
    if(b.dataset.tab===tab)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');
  });
  if(tab==='today')renderToday();
  if(tab==='azkar')renderAzkar();
  if(tab==='tasbeeh')renderTas();
  if(tab==='streak')renderStreak();
  if(tab==='reminder')renderSet();
  window.scrollTo(0,0);
}
function markDeed(){rollDay();if(S.day.deeds.indexOf(S.day.deedIdx)<0)S.day.deeds.push(S.day.deedIdx);hday().d=S.day.deeds.length;save()}
function nextDeed(){S.day.deedIdx=(S.day.deedIdx+1)%DEEDS.length;save()}
var TABS=['today','azkar','tasbeeh','streak','reminder'], cur='today';
document.addEventListener('click',function(e){
  var b=e.target.closest('[data-act]'); if(!b)return;
  var a=b.dataset.act;
  unlockAudio();
  if(a==='tab'){try{location.hash=b.dataset.tab}catch(x){}show(b.dataset.tab)}
  else if(a==='deedDone'){markDeed();buzz(20);renderToday()}
  else if(a==='deedNext'){nextDeed();renderToday()}
  else if(a==='hourDone'){addDhikr(1);S.hIdx++;save();buzz(10);renderToday()}
  else if(a==='openCat'){S.cat=b.dataset.cat;save();try{location.hash='azkar'}catch(x){}show('azkar')}
  else if(a==='cat'){S.cat=b.dataset.cat;save();renderAzkar()}
  else if(a==='zk'){tapZk(+b.dataset.i)}
  else if(a==='tasPhrase'){S.tas.p=+b.dataset.i;save();renderTas()}
  else if(a==='tasTarget'){S.tas.target=+b.dataset.t;save();renderTas()}
  else if(a==='tasTap'){tapTas()}
  else if(a==='tasReset'){S.tas.c[S.tas.p]=0;save();renderTas()}
  else if(a==='hourly'){toggleHourly()}
  else if(a==='quiet'){S.set.quiet=!S.set.quiet;save();schedule();renderSet()}
  else if(a==='test'){if(NATIVE)nativeTest();else fire(true)}
  else if(a==='sound'){S.set.sound=!S.set.sound;save();if(S.set.sound){unlockAudio();chime()}schedule();renderSet()}
  else if(a==='autostart'){if(DESK)DESK.setAutoStart(!DAUTO).then(function(v){DAUTO=v;renderSet()})}
  else if(a==='vol'){S.set.vol=+b.dataset.v;save();unlockAudio();chime();renderSet()}
  else if(a==='theme'){S.set.theme=b.dataset.v;save();applyTheme();renderSet()}
  else if(a==='themeCycle'){S.set.theme=effTheme()==='dark'?'light':'dark';save();applyTheme();if(cur==='reminder')renderSet()}
  else if(a==='mprev'){vm.m--;if(vm.m<0){vm.m=11;vm.y--}renderStreak()}
  else if(a==='mnext'){vm.m++;if(vm.m>11){vm.m=0;vm.y++}renderStreak()}
  else if(a==='toastDone'){addDhikr(1);S.hIdx++;save();$('toastbox').innerHTML='';if(!$('s-today').hidden)renderToday()}
  else if(a==='toastClose'){$('toastbox').innerHTML=''}
  else if(a==='welDone'){markDeed();closeWelcome();if(!$('s-today').hidden)renderToday()}
  else if(a==='welNext'){nextDeed();var d=DEEDS[S.day.deedIdx];$('wdeed').textContent=d.t;$('wsrc').textContent=d.s}
  else if(a==='welClose'){closeWelcome();if(!$('s-today').hidden)renderToday()}
});
window.addEventListener('hashchange',function(){var h=(location.hash||'').slice(1);if(TABS.indexOf(h)>-1)show(h)});
document.addEventListener('visibilitychange',function(){
  if(document.hidden)return;
  if(rollDay()){show(cur);if(S.welcomed!==S.day.date&&!$('overlay').innerHTML)welcome()}
  schedule();
});
try{window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change',applyTheme)}catch(e){}

/* ---------- boot ---------- */
try{
  $('date').innerHTML=new Intl.DateTimeFormat('ar-EG-u-ca-islamic',{day:'numeric',month:'long',year:'numeric'}).format(new Date())+'<br>'+
    new Intl.DateTimeFormat('ar-EG',{weekday:'long',day:'numeric',month:'long'}).format(new Date());
}catch(e){}
save();
applyTheme();
var h0=(location.hash||'').slice(1);
show(TABS.indexOf(h0)>-1?h0:'today');
schedule();
if(S.welcomed!==S.day.date)welcome();
if(DESK&&DESK.getAutoStart){DESK.getAutoStart().then(function(v){DAUTO=v;if(cur==='reminder')renderSet()},function(){})}
})();
