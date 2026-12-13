'use strict';
{
/* ---------- 基本データ ---------- */
const DEF_CATS={exp:[['食費','#ff8a3d'],['外食','#ffb347'],['日用品','#7ed957'],['交通費','#3fc1c9'],['趣味','#b98cff'],['交際費','#ff6fa8'],['衣服','#e8d36a'],['医療','#5bd1a5'],['住居','#ff5b3a'],['水道光熱費','#4aa3ff'],['通信費','#8fa8ff'],['サブスク','#c77dff'],['その他','#8a8a92']],inc:[['給料','#3fa6ff'],['ボーナス','#5bd17a'],['副業','#ffb347'],['臨時収入','#b98cff'],['その他','#8a8a92']]};
const DEF_PAYS=[['現金','現金','#9bd77a'],['PayPay','電子マネー','#ff3b30'],['デビットカード','デビットカード','#3fc1c9'],['クレジットカード','クレジット','#ffb347'],['口座引き落とし','銀行','#c77dff']];
const PAL=['#ff3b30','#ff5b3a','#ff8a3d','#ffb347','#e8d36a','#7ed957','#5bd17a','#5bd1a5','#3fc1c9','#4aa3ff','#6b8cff','#8fa8ff','#b98cff','#c77dff','#ff6fa8','#a8a8b0','#8a8a92','#f3f3f4'];
const KINDS=['現金','クレジット','デビットカード','電子マネー','銀行','その他'];
const KEY='kakeibo-v1';
const clone=o=>JSON.parse(JSON.stringify(o));
const pad=n=>String(n).padStart(2,'0');
const yen=n=>n.toLocaleString('ja-JP')+'円';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const now=()=>{const d=new Date();return {y:d.getFullYear(),m:d.getMonth()+1,d:d.getDate()}};
const todayStr=()=>{const t=now();return t.y+'-'+pad(t.m)+'-'+pad(t.d)};
const ym=d=>d.y+'-'+pad(d.m);

let S;try{S=JSON.parse(localStorage.getItem(KEY))}catch(e){}
if(!S||!Array.isArray(S.items))S={items:[],fixed:[],seq:1,cats:clone(DEF_CATS),pays:clone(DEF_PAYS),first:1};
if(!S.cats)S.cats=clone(DEF_CATS);if(!S.pays)S.pays=clone(DEF_PAYS);if(!S.fixed)S.fixed=[];if(!S.seq)S.seq=1;
let saveFail=false;
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S));saveFail=false}catch(e){if(!saveFail)toast('保存できませんでした。空き容量を確認してください');saveFail=true}};
try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}
const uid=p=>p+Date.now().toString(36)+(S.seq++);
const col=(t,n)=>{const r=t==='pay'?S.pays.find(p=>p[0]===n):[...S.cats.exp,...S.cats.inc].find(c=>c[0]===n);return r?(t==='pay'?r[2]:r[1]):'#8a8a92'};

/* ---------- 固定費の自動追加 ---------- */
function applyFixed(){let added=0;const T=now(),cur=ym(T);
 for(const f of S.fixed){let [y,m]=f.start.split('-').map(Number);let guard=0;
  while(y+'-'+pad(m)<=cur&&guard++<600){const mk=y+'-'+pad(m),last=new Date(y,m,0).getDate(),d=Math.min(f.day,last);
   if((mk<cur||d<=T.d)&&!S.items.some(i=>i.fid===f.id&&i.date.startsWith(mk))&&!(f.skip||[]).includes(mk)){S.items.push({id:uid('a'),type:f.type,date:mk+'-'+pad(d),amount:f.amount,cat:f.cat,pay:f.pay,memo:f.name,fid:f.id});added++}
   if(++m>12){m=1;y++}}}
 if(added)save();return added}

/* ---------- 画面の状態 ---------- */
const T0=now();
let tab='input',view={y:T0.y,m:T0.m},sw={io:'exp',by:'cat',per:'m'},ed={cat:false,pay:false,cl:null},open=null,ioPer='m',IMP=null,BK=null,wipe=false;
let F;const resetF=(type)=>{F={type:type||(F&&F.type)||'exp',date:todayStr(),amount:'',cat:'',pay:'',memo:'',photo:'',editId:null,ocr:null};F.cat=S.cats[F.type][0][0];F.pay=S.pays[0][0]};
resetF('exp');

const $=id=>document.getElementById(id);
const toastEl=$('toast');let tt;
const toast=t=>{toastEl.textContent=t;toastEl.classList.add('show');clearTimeout(tt);tt=setTimeout(()=>toastEl.classList.remove('show'),2200)};
const ICON={input:'<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13 7l4 4"/>',hist:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',sum:'<path d="M12 3a9 9 0 1 0 9 9h-9z"/><path d="M15 3.5A9 9 0 0 1 20.5 9H15z"/>',fix:'<path d="M4 12a8 8 0 0 1 14-5.3L20 9"/><path d="M20 4v5h-5"/><path d="M20 12a8 8 0 0 1-14 5.3L4 15"/><path d="M4 20v-5h5"/>',set:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>'};
const TABS=[['input','入力'],['hist','履歴'],['sum','集計'],['fix','固定費'],['set','設定']];
const nav=$('nav'),main=$('main');
function render(){
 nav.innerHTML=TABS.map(([k,l])=>`<button data-tab="${k}" class="${k===tab?'on':''}"><svg viewBox="0 0 24 24">${ICON[k]}</svg>${l}</button>`).join('');
 $('ttl').textContent=TABS.find(t=>t[0]===tab)[1];
 const T=now();$('today').textContent=T.m+'月'+T.d+'日';
 main.innerHTML=({input:vInput,hist:vHist,sum:vSum,fix:vFix,set:vSet})[tab]()}

/* ---------- 入力 ---------- */
function listOf(k){return k==='cat'?S.cats[F.type]:S.pays}
function edList(k,arr){return `<div class="card">${arr.map((r,i)=>`<div class="er" data-k="${k}" data-ri="${i}"><button class="dot ${ed.cl===k+':'+i?'on':''}" data-cl="${k}:${i}" aria-label="色を変える" style="background:${k==='pay'?r[2]:r[1]}"></button><input aria-label="名前" data-ren="${k}" data-i="${i}" value="${esc(r[0])}">${k==='pay'?`<span class="note kd">${esc(r[1])}</span>`:''}<button class="sm" data-rm="${k}:${i}" aria-label="削除">×</button><span class="grip" data-grip="${k}:${i}" aria-label="つまんで並べ替え"><svg viewBox="0 0 24 24" width="22" height="22"><path d="M5 8h14M5 12h14M5 16h14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></span></div>${ed.cl===k+':'+i?`<div class="pal">${PAL.map(c=>`<button data-setc="${k}:${i}:${c}" aria-label="色" class="${(k==='pay'?r[2]:r[1])===c?'on':''}" style="background:${c}"></button>`).join('')}</div>`:''}`).join('')}
 <div class="er add"><input id="new_${k}" placeholder="${k==='pay'?'例：楽天カード':'例：ペット'}">${k==='pay'?`<select id="kind_pay" aria-label="種類">${KINDS.map(x=>`<option>${x}</option>`).join('')}</select>`:''}<button class="addb" data-add="${k}">追加</button></div></div>
 <p class="note" style="margin:0 0 4px">右端の≡をつまんで上下になぞると並べ替えられます。色の丸を押すと色を変えられます。名前を書き換えると、過去の記録も新しい名前になります。消しても過去の記録は残ります。</p>`}
function vInput(){const t=F.type;
 const welcome=S.first?`<div class="welcome"><b>はじめまして</b>金額を入れて、カテゴリーと支払方法を選んで保存するだけです。カードは「支払方法」の「編集」から1枚ずつ追加できます。<span class="inst"><br>Safariの共有ボタンから「ホーム画面に追加」すると、アプリのように使えます。</span></div>`:'';
 return welcome+`<div class="seg ${t}"><button data-ftype="exp" class="${t==='exp'?'on':''}">支出</button><button data-ftype="inc" class="${t==='inc'?'on':''}">収入</button></div>
 ${F.editId?`<div class="editing"><span>記録を修正しています</span><button class="lnk" id="cancelEdit">やめる</button></div>`:''}
 ${t==='exp'&&!F.editId?`<label class="cam" style="margin-top:14px">${F.photo?`<img class="thumb" src="${F.photo}" alt="">`:`<svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>`}<span><b>レシートを撮影して入力</b><span class="note">金額・日付・お店をスマホの中で読み取ります</span></span><input id="photo" type="file" accept="image/*" hidden></label>
 ${F.ocr?`<div class="ocr">${esc(F.ocr.msg)}${F.ocr.p!=null?`<div class="pg"><u style="width:${Math.round(F.ocr.p*100)}%"></u></div>`:''}</div>`:''}`:''}
 <div class="row"><label for="fd">日付</label><input id="fd" type="date" value="${F.date}"></div>
 <div class="row"><label for="fa">金額</label><input id="fa" class="amt" inputmode="numeric" placeholder="0" value="${esc(F.amount)}"><span>円</span></div>
 <div class="row"><label for="fm">${t==='exp'?'お店・メモ':'メモ'}</label><input id="fm" placeholder="未入力" value="${esc(F.memo)}" list="memos"></div>
 <datalist id="memos">${[...new Set(S.items.filter(i=>i.type===t&&i.memo).slice(-200).map(i=>i.memo))].map(m=>`<option value="${esc(m)}">`).join('')}</datalist>
 <div class="hd"><h2>カテゴリー</h2><button class="lnk" data-ed="cat">${ed.cat?'完了':'編集'}</button></div>${ed.cat?edList('cat',S.cats[t]):`<div class="grid">${S.cats[t].map(([n,c])=>`<button class="chip ${F.cat===n?'on':''}" data-cat="${esc(n)}"><i style="background:${c}"></i>${esc(n)}</button>`).join('')}</div>`}
 ${t==='exp'?`<div class="hd"><h2>支払方法</h2><button class="lnk" data-ed="pay">${ed.pay?'完了':'編集'}</button></div>${ed.pay?edList('pay',S.pays):`<div class="grid">${S.pays.map(([n,k,c])=>`<button class="chip ${F.pay===n?'on':''}" data-pay="${esc(n)}"><i style="background:${c}"></i>${esc(n)}</button>`).join('')}</div>`}`:''}
 <div style="margin-top:20px"><button class="btn primary ${t}" id="saveB">${F.editId?'修正を保存する':(t==='exp'?'支出':'収入')+'を保存する'}</button></div>
 ${F.editId?`<div style="margin-top:10px"><button class="btn danger" id="delEdit">この記録を削除する</button></div>`:''}`}

/* ---------- 履歴 ---------- */
function monthItems(){const k=view.y+'-'+pad(view.m)+'-';return S.items.filter(i=>i.date.startsWith(k))}
const monBar=()=>tab==='sum'&&sw.per==='y'?`<div class="mon"><button data-mon="-1" aria-label="前の年">‹</button><b>${view.y}年</b><button data-mon="1" aria-label="次の年">›</button></div>`:`<div class="mon"><button data-mon="-1" aria-label="前の月">‹</button><b>${view.y}年${view.m}月</b><button data-mon="1" aria-label="次の月">›</button></div>`;
const sumT=(l,t)=>l.filter(i=>i.type===t).reduce((a,b)=>a+b.amount,0);
function totals(list){const inc=sumT(list,'inc'),exp=sumT(list,'exp');
 return `<div class="tot"><div><span>収入</span><b style="color:var(--inc)">${yen(inc)}</b></div><div><span>支出</span><b style="color:var(--exp)">${yen(exp)}</b></div><div><span>差し引き</span><b>${(inc-exp<0?'-':'')+yen(Math.abs(inc-exp))}</b></div></div>`}
function vHist(){const list=monthItems().sort((a,b)=>b.date.localeCompare(a.date)||String(b.id).localeCompare(String(a.id)));
 const days=[...new Set(list.map(i=>i.date))];
 return monBar()+totals(list)+(days.length?`<p class="note" style="margin:0">記録を押すと修正・削除できます。</p>`+days.map(d=>{const its=list.filter(i=>i.date===d),wd='日月火水木金土'[new Date(+d.slice(0,4),+d.slice(5,7)-1,+d.slice(8)).getDay()];
  const net=its.reduce((a,i)=>a+(i.type==='inc'?i.amount:-i.amount),0);
  return `<div class="day"><span>${+d.slice(5,7)}月${+d.slice(8)}日(${wd})</span><span>${(net<0?'-':'+')+yen(Math.abs(net))}</span></div>`+its.map(i=>`<div class="li tap" data-open="${esc(i.id)}"><i style="background:${col('cat',i.cat)}"></i><div class="n">${esc(i.cat)}${i.fid?'<span class="tag">自動</span>':''}<small>${i.type==='exp'?esc(i.pay)+' ・ ':''}${esc(i.memo||'')}</small></div><div class="v" style="color:${i.type==='inc'?'var(--inc)':'var(--ink)'}">${yen(i.amount)}</div></div>`).join('')}).join(''):'<p class="empty">この月の記録はまだありません</p>')}

/* ---------- 集計 ---------- */
function arc(cx,cy,r,a0,a1){const p=a=>[cx+r*Math.sin(a),cy-r*Math.cos(a)];const [x0,y0]=p(a0),[x1,y1]=p(a1);return `M${x0} ${y0}A${r} ${r} 0 ${a1-a0>Math.PI?1:0} 1 ${x1} ${y1}`}
function donut(rows,key,tot){let a=0;if(!rows.length)return '<circle cx="50" cy="50" r="38" fill="none" stroke="#26262a" stroke-width="18"/>';
 return rows.map(([n,v])=>{const s=v/tot*Math.PI*2,p=rows.length===1?`<circle cx="50" cy="50" r="38" fill="none" stroke="${col(key,n)}" stroke-width="18"/>`:`<path d="${arc(50,50,38,a+Math.min(.012,s/4),a+s-Math.min(.012,s/4))}" fill="none" stroke="${col(key,n)}" stroke-width="18"/>`;a+=s;return p}).join('')}
function perItems(){return sw.per==='y'?S.items.filter(i=>i.date.startsWith(view.y+'-')):monthItems()}
function groupSum(list,key){const g={};list.forEach(i=>{const k=i[key]||'（なし）';g[k]=(g[k]||0)+i.amount});return Object.entries(g).sort((a,b)=>b[1]-a[1])}
function yearBars(){const ms=Array.from({length:12},(_,j)=>{const k=view.y+'-'+pad(j+1)+'-',its=S.items.filter(i=>i.date.startsWith(k));return [j+1,sumT(its,'exp'),sumT(its,'inc')]});
 const mx=Math.max(1,...ms.map(m=>Math.max(m[1],m[2])));
 return `<h2>月ごとの収入と支出</h2><div class="yb">${ms.map(([m,e,n])=>`<button class="ym" data-gom="${m}"><span>${m}月</span><span class="yr"><u style="width:${n/mx*100}%;background:var(--inc)"></u><u style="width:${e/mx*100}%;background:var(--exp)"></u></span><span class="yv">${e?yen(e):'－'}</span></button>`).join('')}</div><p class="note">青が収入、赤が支出。右の金額は支出です。月を押すとその月の集計を開きます。</p>`}
function vSum(){const all=perItems(),list=all.filter(i=>i.type===sw.io),key=sw.io==='exp'&&sw.by==='pay'?'pay':'cat';
 const rows=groupSum(list,key),tot=rows.reduce((a,r)=>a+r[1],0);
 const kinds=key==='pay'?Object.fromEntries(S.pays.map(p=>[p[0],p[1]])):{};
 return `<div class="seg" style="margin-bottom:12px"><button data-per="m" class="${sw.per==='m'?'on':''}">月間</button><button data-per="y" class="${sw.per==='y'?'on':''}">年間</button></div>`+monBar()+totals(all)+`<div class="seg ${sw.io}"><button data-io="exp" class="${sw.io==='exp'?'on':''}">支出</button><button data-io="inc" class="${sw.io==='inc'?'on':''}">収入</button></div>
 ${sw.io==='exp'?`<div class="seg" style="margin-top:8px"><button data-by="cat" class="${sw.by==='cat'?'on':''}">カテゴリー別</button><button data-by="pay" class="${sw.by==='pay'?'on':''}">支払方法・カード別</button></div>`:''}
 <div class="fig"><svg viewBox="0 0 100 100">${donut(rows,key,tot)}</svg><div class="ctr"><span>${sw.io==='exp'?'支出':'収入'}の合計</span><b style="color:var(--${sw.io})">${yen(tot)}</b></div></div>
 ${rows.length?rows.map(([n,v])=>{const isOpen=open===key+':'+n;const det=isOpen?list.filter(i=>(i[key]||'（なし）')===n).sort((a,b)=>b.date.localeCompare(a.date)):[];
  return `<div class="li tap" data-det="${esc(key+':'+n)}"><i style="background:${col(key,n)}"></i><div class="n">${esc(n)}${kinds[n]&&kinds[n]!==n?`<small>${esc(kinds[n])}</small>`:''}<div class="bar"><u style="width:${v/rows[0][1]*100}%;background:${col(key,n)}"></u></div></div><div class="v">${yen(v)}<small>${(v/tot*100).toFixed(1)}%</small></div></div>${isOpen?`<div class="det">${det.map(i=>`<div><span>${+i.date.slice(5,7)}/${+i.date.slice(8)} ${esc(key==='cat'?(i.pay||''):i.cat)} ${esc(i.memo||'')}</span><b>${yen(i.amount)}</b></div>`).join('')}</div>`:''}`}).join(''):`<p class="empty">この${sw.per==='y'?'年':'月'}の記録はまだありません</p>`}${sw.per==='y'?yearBars():''}`}

/* ---------- 固定費 ---------- */
function vFix(){return `<p class="note" style="margin-top:0">登録した固定費は、毎月の支払日になると自動で家計簿に追加されます。光熱費のように毎月変わるものは目安の金額で登録し、履歴から直してください。</p>`+
 (S.fixed.length?S.fixed.map(f=>`<div class="li"><i style="background:${col('cat',f.cat)}"></i><div class="n">${esc(f.name)}<small>毎月${f.day}日 ・ ${esc(f.cat)}${f.pay?' ・ '+esc(f.pay):''}</small></div><div class="v" style="color:${f.type==='inc'?'var(--inc)':'var(--ink)'}">${yen(f.amount)}</div><button class="del" data-delf="${esc(f.id)}" aria-label="登録をやめる">×</button></div>`).join(''):'<p class="empty">まだ登録はありません</p>')+
 `<h2>固定費を追加</h2><div class="card">
 <div class="row"><label for="xt">種類</label><select id="xt"><option value="exp">支出（家賃・光熱費など）</option><option value="inc">収入（給料など）</option></select></div>
 <div class="row"><label for="xn">名前</label><input id="xn" placeholder="例：家賃"></div>
 <div class="row"><label for="xa">金額</label><input id="xa" inputmode="numeric" placeholder="0"></div>
 <div class="row"><label for="xd">支払日</label><select id="xd">${Array.from({length:31},(_,i)=>`<option value="${i+1}">毎月${i+1}日</option>`).join('')}</select></div>
 <div class="row"><label for="xc">カテゴリー</label><select id="xc">${S.cats.exp.map(c=>`<option>${esc(c[0])}</option>`).join('')}</select></div>
 <div class="row" style="border:0" id="xprow"><label for="xp">支払方法</label><select id="xp">${S.pays.map(p=>`<option>${esc(p[0])}</option>`).join('')}</select></div></div>
 <button class="btn ghost" id="addF">固定費を登録する</button>`}

/* ---------- 設定（入出力） ---------- */
const perLabel=()=>ioPer==='m'?view.y+'年'+view.m+'月':ioPer==='y'?view.y+'年':'全期間';
const perKey=()=>ioPer==='m'?view.y+'-'+pad(view.m):ioPer==='y'?String(view.y):'全期間';
const perList=()=>S.items.filter(i=>ioPer==='m'?i.date.startsWith(view.y+'-'+pad(view.m)+'-'):ioPer==='y'?i.date.startsWith(view.y+'-'):true).sort((a,b)=>a.date.localeCompare(b.date));
function vSet(){return `<h2 style="margin-top:0">Excel・PDFに書き出す</h2><div class="card">
 <div class="row"><label for="xper">期間</label><select id="xper"><option value="m" ${ioPer==='m'?'selected':''}>${view.y}年${view.m}月</option><option value="y" ${ioPer==='y'?'selected':''}>${view.y}年（1年分）</option><option value="a" ${ioPer==='a'?'selected':''}>全期間</option></select></div>
 <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;padding:12px 0"><button class="btn ghost" id="exX">Excel（.xlsx）</button><button class="btn ghost" id="exP">PDF（レポート）</button></div>
 <p class="note" style="margin:0 0 12px">期間は履歴・集計で表示している月が基準です。保存先は共有メニューから「"ファイル"に保存」などを選んでください。</p></div>
 <h2>Excelから読み込む</h2><div class="card"><div style="padding:12px 0">
 <label class="btn ghost" style="text-align:center">Excel・CSVファイルを選ぶ<input type="file" id="imX" accept=".xlsx,.xls,.csv" hidden></label>
 <p class="note" style="margin:10px 0 0">1行目に「日付・種類・金額・カテゴリー・支払方法・メモ」が並ぶ表を読み込めます。ここで書き出したExcelと同じ形です。知らないカテゴリーや支払方法は自動で追加します。</p>
 ${IMP?`<div class="imp"><b>${IMP.rows.length}件</b>を読み込めます（${IMP.from}〜${IMP.to}）${IMP.skip?`<br><span class="note">読めなかった行：${IMP.skip}行</span>`:''}${IMP.dup?`<br><span class="note">すでにある記録と同じ：${IMP.dup}件（読み込みません）</span>`:''}${IMP.newCats.length||IMP.newPays.length?`<br><span class="note">新しく追加：${esc([...IMP.newCats,...IMP.newPays].join('、'))}</span>`:''}
  <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:10px"><button class="btn ghost" id="imNo">やめる</button><button class="btn primary inc" id="imOk">読み込む</button></div></div>`:''}</div></div>
 <h2>機種変更の引き継ぎ（バックアップ）</h2><div class="card"><div style="padding:12px 0;display:grid;gap:8px">
 <button class="btn ghost" id="bkOut">バックアップを書き出す</button>
 <label class="btn ghost" style="text-align:center">バックアップを読み込む<input type="file" id="bkIn" accept=".json,application/json" hidden></label>
 <p class="note" style="margin:0">書き出したファイルをGoogleドライブやiCloudなどに保存し、新しいスマホで読み込むと、記録・固定費・カテゴリー・支払方法がすべて引き継がれます。${S.lastBackup?'前回の書き出し：'+esc(S.lastBackup):'まだ書き出したことはありません。'}</p>
 ${BK?`<div class="confirm">このバックアップ（記録${BK.items.length}件）で、いまのデータを<b>置き換えます</b>。よろしいですか？<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:10px"><button class="btn ghost" id="bkNo">やめる</button><button class="btn primary" id="bkOk">置き換える</button></div></div>`:''}</div></div>
 <h2>データ</h2><div class="card"><div style="padding:12px 0">
 <p class="note" style="margin:0 0 10px">記録 ${S.items.length}件・固定費 ${S.fixed.length}件。データはこのスマホの中にだけ保存されています。</p>
 ${wipe?`<div class="confirm">すべての記録・固定費を消します。元に戻せません。<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:10px"><button class="btn ghost" id="wipeNo">やめる</button><button class="btn primary" id="wipeOk">すべて消す</button></div></div>`:`<button class="btn danger" id="wipe">すべてのデータを消す</button>`}</div></div>`}

/* ---------- ファイル保存 ---------- */
const loaded={};
const lib=src=>loaded[src]||(loaded[src]=new Promise((ok,ng)=>{const sc=document.createElement('script');sc.src=src;sc.onload=ok;sc.onerror=()=>{loaded[src]=null;ng(new Error('load'))};document.head.appendChild(sc)}));
const MIME={xlsx:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',pdf:'application/pdf',json:'application/json'};
async function saveFile(name,data){const ext=name.split('.').pop(),blob=new Blob([data],{type:MIME[ext]||'application/octet-stream'});
 try{const file=new File([blob],name,{type:blob.type});
  if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file]});return true}}catch(e){if(e&&e.name==='AbortError'){toast('保存をやめました');return false}}
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},4000);return true}
const HEAD=['日付','種類','金額','カテゴリー','支払方法','メモ'];
async function exportX(){const list=perList();if(!list.length){toast('この期間の記録がありません');return}
 toast('Excelを作っています…');try{await lib('vendor/xlsx.full.min.js')}catch(e){toast('準備に失敗しました。もう一度お試しください');return}
 const X=window.XLSX,wb=X.utils.book_new();
 const s1=X.utils.aoa_to_sheet([HEAD,...list.map(i=>[i.date.replace(/-/g,'/'),i.type==='inc'?'収入':'支出',i.amount,i.cat,i.pay||'',i.memo||''])]);s1['!cols']=[{wch:12},{wch:6},{wch:10},{wch:12},{wch:14},{wch:20}];
 X.utils.book_append_sheet(wb,s1,'明細');
 const exp=list.filter(i=>i.type==='exp'),inc=list.filter(i=>i.type==='inc'),te=sumT(list,'exp'),ti=sumT(list,'inc');
 const pct=v=>te?Math.round(v/te*1000)/10+'%':'';
 const aoa=[['期間',perLabel()],[],['収入合計',ti],['支出合計',te],['差し引き',ti-te],[],['支出（カテゴリー別）','金額','割合'],...groupSum(exp,'cat').map(([n,v])=>[n,v,pct(v)]),[],['支出（支払方法別）','金額','割合'],...groupSum(exp,'pay').map(([n,v])=>[n,v,pct(v)]),[],['収入（カテゴリー別）','金額'],...groupSum(inc,'cat')];
 const s2=X.utils.aoa_to_sheet(aoa);s2['!cols']=[{wch:20},{wch:12},{wch:8}];X.utils.book_append_sheet(wb,s2,'集計');
 await saveFile('家計簿_'+perKey()+'.xlsx',X.write(wb,{bookType:'xlsx',type:'array'}))}
function tbl(title,rows,key,tot){return `<div><h3>${title}</h3><table>${rows.map(([n,v])=>`<tr><td><i style="background:${col(key,n)}"></i>${esc(n)}</td><td class="r">${yen(v)}</td><td class="r">${(v/tot*100).toFixed(1)}%</td></tr>`).join('')}</table></div>`}
async function exportP(){const list=perList();if(!list.length){toast('この期間の記録がありません');return}
 toast('PDFを作っています…');try{await Promise.all([lib('vendor/html2canvas.min.js'),lib('vendor/jspdf.umd.min.js')])}catch(e){toast('準備に失敗しました。もう一度お試しください');return}
 const exp=list.filter(i=>i.type==='exp'),inc=list.filter(i=>i.type==='inc'),te=sumT(list,'exp'),ti=sumT(list,'inc');
 const rc=groupSum(exp,'cat'),rp=groupSum(exp,'pay'),ri=groupSum(inc,'cat');
 const el=document.createElement('div');el.className='rep';
 el.innerHTML=`<h1>家計簿レポート　${perLabel()}</h1><div class="rt"><div>収入<b style="color:#1f7fe0">${yen(ti)}</b></div><div>支出<b style="color:#e0401f">${yen(te)}</b></div><div>差し引き<b>${(ti-te<0?'-':'')+yen(Math.abs(ti-te))}</b></div></div>
 ${te?`<div class="rg"><div><svg viewBox="0 0 100 100" width="200" height="200">${donut(rc,'cat',te)}</svg><p>支出（カテゴリー別）</p></div><div><svg viewBox="0 0 100 100" width="200" height="200">${donut(rp,'pay',te)}</svg><p>支出（支払方法別）</p></div></div>
 <div class="rg">${tbl('支出（カテゴリー別）',rc,'cat',te)}${tbl('支出（支払方法別）',rp,'pay',te)}</div>`:''}${ti?tbl('収入',ri,'cat',ti):''}
 ${ioPer==='m'?`<h3>明細</h3><table class="dt"><tr><th>日付</th><th>カテゴリー</th><th>支払方法</th><th>メモ</th><th class="r">金額</th></tr>${list.map(i=>`<tr><td>${+i.date.slice(5,7)}/${+i.date.slice(8)}</td><td>${esc(i.cat)}</td><td>${esc(i.pay||'')}</td><td>${esc(i.memo||'')}</td><td class="r" style="color:${i.type==='inc'?'#1f7fe0':'#111'}">${(i.type==='inc'?'+':'')+yen(i.amount)}</td></tr>`).join('')}</table>`:''}`;
 document.body.appendChild(el);
 try{const cv=await window.html2canvas(el,{scale:2,backgroundColor:'#ffffff'});const {jsPDF}=window.jspdf,pdf=new jsPDF({unit:'mm',format:'a4'});
  const W=210,H=297,ih=cv.height*W/cv.width,img=cv.toDataURL('image/jpeg',.92);let y=0;
  while(y<ih){pdf.addImage(img,'JPEG',0,-y,W,ih);y+=H;if(y<ih)pdf.addPage()}
  await saveFile('家計簿レポート_'+perKey()+'.pdf',pdf.output('arraybuffer'))}catch(e){toast('PDFを作れませんでした')}finally{el.remove()}}
function normDate(v){if(v instanceof Date&&!isNaN(v))return v.getFullYear()+'-'+pad(v.getMonth()+1)+'-'+pad(v.getDate());
 if(typeof v==='number'&&v>20000&&v<80000){const d=new Date(Math.round((v-25569)*864e5));return d.getUTCFullYear()+'-'+pad(d.getUTCMonth()+1)+'-'+pad(d.getUTCDate())}
 const m=String(v||'').match(/(\d{4})\D+(\d{1,2})\D+(\d{1,2})/);return m?m[1]+'-'+pad(+m[2])+'-'+pad(+m[3]):null}
async function importX(file){toast('ファイルを読んでいます…');try{await lib('vendor/xlsx.full.min.js')}catch(e){toast('準備に失敗しました。もう一度お試しください');return}
 try{const X=window.XLSX,wb=X.read(new Uint8Array(await file.arrayBuffer()),{type:'array',cellDates:true}),aoa=X.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,raw:true,defval:''});
  const hi=aoa.findIndex(r=>r.some(c=>String(c).includes('日付'))&&r.some(c=>String(c).includes('金額')));if(hi<0){toast('「日付」と「金額」の列が見つかりません');return}
  const h=aoa[hi].map(c=>String(c).trim()),ix=(...ns)=>h.findIndex(c=>ns.some(n=>c.includes(n)));
  const c={d:ix('日付'),t:ix('種類','収支'),a:ix('金額'),c:ix('カテゴリ','費目'),p:ix('支払'),m:ix('メモ','お店','内容')};
  const rows=[];let skip=0,dup=0;const nc=new Set(),np=new Set();
  const have=new Set(S.items.map(i=>[i.date,i.type,i.amount,i.cat,i.pay||'',i.memo||''].join('|')));
  for(const r of aoa.slice(hi+1)){if(!r.some(x=>x!==''))continue;const date=normDate(r[c.d]),amt=Math.abs(parseInt(String(r[c.a]).replace(/[^0-9.-]/g,''),10));
   if(!date||!amt){skip++;continue}const type=c.t>=0&&String(r[c.t]).includes('収入')?'inc':'exp';
   const cat=String(c.c>=0&&r[c.c]||'その他').trim(),pay=type==='exp'?String(c.p>=0&&r[c.p]||'現金').trim():'',memo=c.m>=0?String(r[c.m]).trim():'';
   if(have.has([date,type,amt,cat,pay,memo].join('|'))){dup++;continue}
   if(!S.cats[type].some(x=>x[0]===cat))nc.add(type+'\t'+cat);if(pay&&!S.pays.some(x=>x[0]===pay))np.add(pay);
   rows.push({type,date,amount:amt,cat,pay,memo})}
  if(!rows.length){toast(dup?'すべて読み込み済みの記録でした':'読み込める行がありませんでした');return}
  const ds=rows.map(r=>r.date).sort();IMP={rows,skip,dup,from:ds[0].replace(/-/g,'/'),to:ds[ds.length-1].replace(/-/g,'/'),nc:[...nc],newCats:[...nc].map(x=>x.split('\t')[1]),newPays:[...np]};render()}
 catch(e){toast('このファイルは読めませんでした')}}
async function backupOut(){const T=now(),name='家計簿バックアップ_'+T.y+pad(T.m)+pad(T.d)+'.json';
 const data=JSON.stringify({app:'kakeibo',version:1,saved:new Date().toISOString(),data:S});
 if(await saveFile(name,data)){S.lastBackup=T.y+'/'+T.m+'/'+T.d;save();render()}}
async function backupIn(file){try{const j=JSON.parse(await file.text()),d=j&&j.app==='kakeibo'?j.data:null;
 if(!d||!Array.isArray(d.items)||!d.cats||!d.pays){toast('この家計簿のバックアップではないようです');return}BK=d;render()}catch(e){toast('このファイルは読めませんでした')}}

/* ---------- レシート読み取り ---------- */
const KW=[[/セブン|7-ELEVEN|ファミリーマート|FamilyMart|ファミマ|ローソン|LAWSON|ミニストップ|デイリー|スーパー|イオン|AEON|西友|ライフ|業務|まいばすけっと|イトーヨーカドー|マルエツ|サミット|オーケー|コープ|生協|成城石井/,'食費'],
 [/マクドナルド|すき家|吉野家|松屋|スターバックス|スタバ|ドトール|タリーズ|ガスト|サイゼリヤ|モスバーガー|ケンタッキー|コメダ|丸亀|CoCo|ココイチ|くら寿司|スシロー|はま寿司|餃子|ラーメン|食堂|カフェ|CAFE|レストラン/,'外食'],
 [/マツモトキヨシ|マツキヨ|ウエルシア|スギ薬局|ツルハ|サンドラッグ|ココカラ|ドラッグ|ダイソー|セリア|キャンドゥ|無印|ニトリ|カインズ|コーナン|ホームセンター/,'日用品'],
 [/ユニクロ|UNIQLO|GU|しまむら|ZARA|H&M|ABC-MART|ワークマン/,'衣服'],
 [/JR|駅|鉄道|メトロ|バス|タクシー|ENEOS|出光|コスモ|シェル|ガソリン|パーキング|駐車/,'交通費'],
 [/病院|クリニック|医院|歯科|薬局|調剤/,'医療'],
 [/ブックオフ|書店|本屋|TSUTAYA|ゲーム|ヨドバシ|ビック|ヤマダ|ケーズ|アニメイト|映画/,'趣味']];
const z2h=s=>s.replace(/[０-９Ａ-Ｚａ-ｚ]/g,c=>String.fromCharCode(c.charCodeAt(0)-0xFEE0)).replace(/[，]/g,',').replace(/[．]/g,'.').replace(/[￥\\]/g,'¥').replace(/[：]/g,':').replace(/[／]/g,'/');
function parseReceipt(text){const lines=z2h(text).split(/\n/).map(l=>l.replace(/\s+/g,'')).filter(Boolean);
 const nums=l=>(l.match(/[¥]?\d{1,3}(?:,\d{3})+|[¥]?\d+/g)||[]).map(x=>+x.replace(/[^0-9]/g,'')).filter(n=>n>0&&n<10000000);
 let amount=0;const bad=/小計|預|釣|税|対象|点数|ポイント|残高|値引|割引|No|番号|TEL|電話/;
 for(const l of lines){if(/合計|合言|お買上|お買い上げ|ご請求|総額|お支払|支払金額/.test(l)&&!bad.test(l)){const n=nums(l);if(n.length){amount=Math.max(...n);break}}}
 if(!amount){const c=lines.filter(l=>/¥|円/.test(l)&&!bad.test(l)).flatMap(nums);if(c.length)amount=Math.max(...c)}
 let date=null,m;const J=lines.join(' ');
 if(m=J.match(/(20\d{2})[年\/.\-](\d{1,2})[月\/.\-](\d{1,2})/))date=[+m[1],+m[2],+m[3]];
 else if(m=J.match(/令和(\d{1,2})年(\d{1,2})月(\d{1,2})/))date=[2018+ +m[1],+m[2],+m[3]];
 else if(m=J.match(/(?:^|\D)(\d{2})[\/.](\d{1,2})[\/.](\d{1,2})(?:\D|$)/))date=[2000+ +m[1],+m[2],+m[3]];
 if(date&&!(date[1]>=1&&date[1]<=12&&date[2]>=1&&date[2]<=31))date=null;
 let store='';for(const l of lines.slice(0,6)){const letters=(l.match(/[ぁ-んァ-ヶ一-龠A-Za-z]/g)||[]).length;if(letters>=2&&letters/l.length>.5&&!/領収|レシート|電話|TEL|登録番号|いらっしゃい|ありがとう/.test(l)){store=l.replace(/^[^ぁ-んァ-ヶ一-龠A-Za-z0-9]+|[^ぁ-んァ-ヶ一-龠A-Za-z0-9]+$/g,'').slice(0,30);break}}
 let cat=null;const past=store&&S.items.filter(i=>i.type==='exp'&&i.memo===store).pop();
 if(past)cat=past.cat;else for(const [re,c] of KW){if(re.test(J)){cat=c;break}}
 let pay=null;if(/PayPay|ペイペイ/i.test(J))pay='PayPay';else if(/お預り|お預かり|現金/.test(J))pay='現金';
 if(past&&past.pay)pay=past.pay;
 return {amount,date,store,cat,pay}}
function prepImage(file){return new Promise((ok,ng)=>{const url=URL.createObjectURL(file),img=new Image();img.onload=()=>{const sc=Math.min(1,1800/Math.max(img.width,img.height)),w=Math.round(img.width*sc),h=Math.round(img.height*sc);
 const cv=document.createElement('canvas');cv.width=w;cv.height=h;const g=cv.getContext('2d');g.drawImage(img,0,0,w,h);
 const thumbCv=document.createElement('canvas'),ts=112/Math.max(w,h);thumbCv.width=Math.round(w*ts);thumbCv.height=Math.round(h*ts);thumbCv.getContext('2d').drawImage(cv,0,0,thumbCv.width,thumbCv.height);
 const d=g.getImageData(0,0,w,h),p=d.data;for(let i=0;i<p.length;i+=4){let v=.299*p[i]+.587*p[i+1]+.114*p[i+2];v=Math.max(0,Math.min(255,(v-128)*1.5+140));p[i]=p[i+1]=p[i+2]=v}g.putImageData(d,0,0);
 URL.revokeObjectURL(url);ok({canvas:cv,thumb:thumbCv.toDataURL('image/jpeg',.7)})};img.onerror=()=>{URL.revokeObjectURL(url);ng(new Error('img'))};img.src=url})}
let ocrWorker=null;
async function runOCR(file){keepF();F.ocr={msg:'写真を準備しています…',p:null};render();
 try{const {canvas,thumb}=await prepImage(file);F.photo=thumb;F.ocr={msg:'読み取りの準備をしています…（初回は少し時間がかかります）',p:0};render();
  await lib('vendor/tesseract/tesseract.min.js');
  if(!ocrWorker){const base=new URL('vendor/tesseract/',location.href).href;
   ocrWorker=await window.Tesseract.createWorker('jpn',1,{workerPath:base+'worker.min.js',corePath:base+'core',langPath:base+'lang',gzip:true,
    logger:m=>{if(m.status==='recognizing text'&&F.ocr){F.ocr.p=m.progress;F.ocr.msg='レシートを読み取っています…';const u=document.querySelector('.ocr .pg u');if(u)u.style.width=Math.round(m.progress*100)+'%'}}})}
  F.ocr={msg:'レシートを読み取っています…',p:0};render();
  const {data}=await ocrWorker.recognize(canvas);const r=parseReceipt(data.text||'');
  keepF();const got=[];
  if(r.amount){F.amount=r.amount.toLocaleString('ja-JP');got.push('金額')}
  if(r.date){F.date=r.date[0]+'-'+pad(r.date[1])+'-'+pad(r.date[2]);got.push('日付')}
  if(r.store){F.memo=r.store;got.push('お店')}
  if(r.cat&&S.cats.exp.some(c=>c[0]===r.cat))F.cat=r.cat;
  if(r.pay&&S.pays.some(p=>p[0]===r.pay))F.pay=r.pay;
  F.ocr={msg:got.length?got.join('・')+'を読み取りました。違うところを直してから保存してください。':'うまく読み取れませんでした。明るい場所で、レシート全体がまっすぐ写るように撮り直すか、手で入力してください。',p:null};render()}
 catch(e){F.ocr={msg:'読み取りに失敗しました。手で入力してください。',p:null};render()}}

/* ---------- 操作 ---------- */
function keepF(){const g=id=>$(id);if(g('fd'))F.date=g('fd').value;if(g('fa'))F.amount=g('fa').value;if(g('fm'))F.memo=g('fm').value}
function keepIO(){const x=$('xper');if(x)ioPer=x.value}
function stepMonth(n){if(tab==='sum'&&sw.per==='y'){view.y+=n;return}view.m+=n;if(view.m<1){view.m=12;view.y--}if(view.m>12){view.m=1;view.y++}}
document.addEventListener('click',e=>{const tap=e.target.closest('[data-open],[data-det]');
 if(tap&&!e.target.closest('button')){if(tap.dataset.open){const it=S.items.find(i=>i.id===tap.dataset.open);if(!it)return;
   F={type:it.type,date:it.date,amount:it.amount.toLocaleString('ja-JP'),cat:it.cat,pay:it.pay||S.pays[0][0],memo:it.memo||'',photo:'',editId:it.id,ocr:null};tab='input';ed={cat:false,pay:false,cl:null};render();window.scrollTo(0,0);return}
  open=open===tap.dataset.det?null:tap.dataset.det;render();return}
 const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.tab){keepF();tab=d.tab;IMP=null;BK=null;wipe=false;open=null;render();window.scrollTo(0,0);return}
 if(d.cl){keepF();ed.cl=ed.cl===d.cl?null:d.cl;render();return}
 if(d.setc){keepF();const [k,i,c]=d.setc.split(':'),r=listOf(k)[+i];r[k==='pay'?2:1]=c;ed.cl=null;save();render();return}
 if(d.ed){keepF();ed[d.ed]=!ed[d.ed];ed.cl=null;render();return}
 if(d.rm){keepF();const [k,i]=d.rm.split(':'),a=listOf(k);if(a.length<2){toast('1つは残してください');return}const [n]=a.splice(+i,1);if(k==='cat'&&F.cat===n[0])F.cat=a[0][0];if(k==='pay'&&F.pay===n[0])F.pay=a[0][0];ed.cl=null;save();render();toast('「'+n[0]+'」を消しました');return}
 if(d.add){keepF();const k=d.add,a=listOf(k),inp=$('new_'+k),n=inp.value.trim();if(!n){inp.focus();return}if(a.some(r=>r[0]===n)){toast('同じ名前がもうあります');return}
  const c=PAL[(S.seq++)%PAL.length];if(k==='pay')a.push([n,$('kind_pay').value,c]);else a.push([n,c]);save();render();toast('「'+n+'」を追加しました');const ni=$('new_'+k);if(ni)ni.focus();return}
 if(d.ftype){keepF();resetF(d.ftype);render();return}
 if(d.cat){keepF();F.cat=d.cat;render();return}
 if(d.pay){keepF();F.pay=d.pay;render();return}
 if(d.mon){stepMonth(+d.mon);open=null;render();return}
 if(d.gom){sw.per='m';view.m=+d.gom;open=null;render();window.scrollTo(0,0);return}
 if(d.per){sw.per=d.per;open=null;render();return}
 if(d.io){sw.io=d.io;open=null;render();return}
 if(d.by){sw.by=d.by;open=null;render();return}
 if(d.delf){const f=S.fixed.find(x=>x.id===d.delf);S.fixed=S.fixed.filter(x=>x.id!==d.delf);save();render();toast('「'+(f?f.name:'')+'」の登録をやめました（過去の記録は残ります）');return}
 switch(b.id){
 case 'saveB':{keepF();const v=parseInt(String(F.amount).replace(/[^0-9]/g,''),10);
  if(!v){toast('金額を入れてください');$('fa').focus();return}if(!F.date){toast('日付を入れてください');return}
  const rec={type:F.type,date:F.date,amount:v,cat:F.cat,pay:F.type==='exp'?F.pay:'',memo:F.memo.trim()};
  if(F.editId){const it=S.items.find(i=>i.id===F.editId);if(it){if(it.fid&&it.date.slice(0,7)!==rec.date.slice(0,7)){const f=S.fixed.find(x=>x.id===it.fid);if(f)(f.skip=f.skip||[]).push(it.date.slice(0,7));delete it.fid}Object.assign(it,rec)}save();resetF();tab='hist';render();toast('修正しました');return}
  S.items.push({id:uid('u'),...rec});S.first=0;save();resetF();render();toast(yen(v)+' を保存しました');return}
 case 'cancelEdit':resetF();tab='hist';render();return;
 case 'delEdit':{const it=S.items.find(i=>i.id===F.editId);if(it&&it.fid){const f=S.fixed.find(x=>x.id===it.fid);if(f)(f.skip=f.skip||[]).push(it.date.slice(0,7))}
  S.items=S.items.filter(i=>i.id!==F.editId);save();resetF();tab='hist';render();toast('削除しました');return}
 case 'addF':{const n=$('xn').value.trim(),v=parseInt($('xa').value.replace(/[^0-9]/g,''),10),type=$('xt').value;
  if(!n||!v){toast('名前と金額を入れてください');return}
  S.fixed.push({id:uid('f'),type,name:n,amount:v,cat:$('xc').value,pay:type==='exp'?$('xp').value:'',day:+$('xd').value,start:ym(now())});
  const k=applyFixed();save();render();toast(k?'登録して今月分を追加しました':'登録しました。支払日に自動で追加されます');return}
 case 'exX':keepIO();exportX();return;
 case 'exP':keepIO();exportP();return;
 case 'imNo':IMP=null;render();return;
 case 'imOk':if(IMP){IMP.nc.forEach(x=>{const [t,n]=x.split('\t');S.cats[t].push([n,PAL[(S.seq++)%PAL.length]])});IMP.newPays.forEach(n=>S.pays.push([n,'その他',PAL[(S.seq++)%PAL.length]]));
  IMP.rows.forEach(r=>S.items.push({id:uid('x'),...r}));S.first=0;save();toast(IMP.rows.length+'件を読み込みました');IMP=null;render()}return;
 case 'bkOut':backupOut();return;
 case 'bkNo':BK=null;render();return;
 case 'bkOk':if(BK){S=BK;S.first=0;BK=null;save();applyFixed();resetF('exp');render();toast('バックアップから戻しました')}return;
 case 'wipe':wipe=true;render();return;
 case 'wipeNo':wipe=false;render();return;
 case 'wipeOk':S.items=[];S.fixed=[];wipe=false;save();render();toast('すべての記録を消しました');return}});
document.addEventListener('change',e=>{const t=e.target;
 if(t.dataset&&t.dataset.ren){keepF();const k=t.dataset.ren,a=listOf(k),i=+t.dataset.i,old=a[i][0],n=t.value.trim();
  if(!n||a.some((r,j)=>j!==i&&r[0]===n)){toast(n?'同じ名前がもうあります':'名前を入れてください');t.value=old;return}
  a[i][0]=n;const f=k==='cat'?'cat':'pay';S.items.forEach(x=>{if(x[f]===old&&(f==='pay'||x.type===F.type))x[f]=n});S.fixed.forEach(x=>{if(x[f]===old&&(f==='pay'||x.type===F.type))x[f]=n});if(F[f]===old)F[f]=n;save();toast('「'+n+'」に変えました');return}
 if(t.id==='xper'){ioPer=t.value;return}
 if(t.id==='xt'){const r=$('xprow'),c=$('xc');r.style.display=t.value==='inc'?'none':'';c.innerHTML=S.cats[t.value].map(x=>`<option>${esc(x[0])}</option>`).join('');return}
 if(t.id==='imX'&&t.files[0]){importX(t.files[0]);t.value='';return}
 if(t.id==='bkIn'&&t.files[0]){backupIn(t.files[0]);t.value='';return}
 if(t.id==='photo'&&t.files[0]){runOCR(t.files[0]);t.value=''}});

/* ---------- 指でなぞって並べ替え ---------- */
let D=null;
document.addEventListener('pointerdown',e=>{const g=e.target.closest('[data-grip]');if(!g)return;e.preventDefault();keepF();
 let [k,i]=g.dataset.grip.split(':');i=+i;if(ed.cl){ed.cl=null;render()}
 const rows=[...document.querySelectorAll('.er[data-k="'+k+'"]')],row=rows[i];if(!row)return;
 const tops=rows.map(r=>r.getBoundingClientRect().top),h=row.getBoundingClientRect().height;
 row.classList.add('drag');rows.forEach(r=>{if(r!==row)r.classList.add('mv')});
 D={k,from:i,to:i,y0:e.clientY,rows,row,tops,h,id:e.pointerId};try{row.setPointerCapture(e.pointerId)}catch(_){}});
document.addEventListener('pointermove',e=>{if(!D||e.pointerId!==D.id)return;e.preventDefault();
 const dy=e.clientY-D.y0,n=D.rows.length;D.row.style.transform='translateY('+dy+'px)';
 const c=D.tops[D.from]+dy+D.h/2;let to=0;for(let j=0;j<n;j++){if(c>D.tops[j]+D.h/2)to=j}
 D.to=Math.max(0,Math.min(n-1,to));
 D.rows.forEach((r,j)=>{if(j===D.from)return;let t=0;if(D.from<D.to&&j>D.from&&j<=D.to)t=-D.h;if(D.from>D.to&&j<D.from&&j>=D.to)t=D.h;r.style.transform=t?'translateY('+t+'px)':''})},{passive:false});
const endDrag=e=>{if(!D||e.pointerId!==D.id)return;const {k,from,to}=D;D=null;
 if(from!==to){const a=listOf(k),[it]=a.splice(from,1);a.splice(to,0,it);save()}render()};
document.addEventListener('pointerup',endDrag);document.addEventListener('pointercancel',endDrag);

/* ---------- 起動 ---------- */
applyFixed();render();
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&applyFixed()){render();toast('固定費を自動で追加しました')}});
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
}
