// 改善版 v2
// ・地図の動き：walk.js と同じ計算（スクロール量 → 地図上の位置）
// ・登場演出：GSAP + ScrollTrigger（画面に入ったら一度だけ再生。読み返しても消えない）
// ・動きを減らす設定の人には演出なしで全表示（gsap.matchMedia）
gsap.registerPlugin(ScrollTrigger);

const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const cards=$$('article'),stage=$('section'),svg=$('#scene'),person=$('#person'),
  stamps=$$('.stamps i'),stampsLg=$$('.stamps-lg i'),indexLinks=$$('.side-r a[data-i]'),
  where=$('#where'),count=$('#count'),sCount=$('#sCount'),dock=$('#dock'),finale=$('#access'),
  sLegs=[$('.s-legA'),$('.s-legB')];
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
let current=-1,reached=0;

/* ── 場面が切り替わったとき ── */
function setScene(i){
  if(i===current)return;
  const first=current<0,prevReached=reached;current=i;reached=Math.max(reached,i);
  cards.forEach((a,j)=>a.classList.toggle('active',i===j));
  const label=String(i+1).padStart(2,'0');count.textContent=label;if(sCount)sCount.textContent=label;
  [stamps,stampsLg].forEach(list=>list.forEach((s,k)=>s.classList.toggle('on',k<=reached)));
  const curId=cards[i].id;$$('.s-landmarks a').forEach(a=>a.classList.toggle('cur',a.getAttribute('href')==='#'+curId));
  indexLinks.forEach((a,k)=>{a.classList.toggle('cur',k===i);a.classList.toggle('done',k<=reached&&k!==i);
    if(k===i)a.setAttribute('aria-current','step');else a.removeAttribute('aria-current')});
  const place=cards[i].dataset.place;
  if(first||reduce.matches){where.textContent=place;return}
  gsap.timeline().to(where,{autoAlpha:0,y:-6,duration:.16,ease:'power1.in'})
    .call(()=>{where.textContent=place}).fromTo(where,{y:6},{autoAlpha:1,y:0,duration:.25,ease:'power2.out'});
  // 人物が小さく跳ねる／新しく押されたスタンプが弾む
  gsap.fromTo([person.firstElementChild,$('.s-person>g')].filter(Boolean),{y:0},{y:-8,duration:.18,yoyo:true,repeat:1,ease:'power2.out'});
  if(reached>prevReached){
    const fresh=[...stamps,...stampsLg].filter(s=>+s.dataset.i>prevReached&&+s.dataset.i<=reached);
    gsap.fromTo(fresh,{scale:.3},{scale:1,duration:.5,ease:'back.out(3)',stagger:.04});
    if(sCount)gsap.fromTo(sCount,{scale:1.35},{scale:1,duration:.4,ease:'back.out(2)'});
  }
}

/* ── 地図（スクロールで歩く） ── */
/* ── PC右パネル：ルート地図の現在地（街並みの位置 → 略図の道のりの長さ） ── */
const routeLine=$('#route-done'),routeDot=$('#route-dot'),routeLen=routeLine?routeLine.getTotalLength():0;
// [街並みのy, 略図上の道のり(px)]：駅前→一番街アーチ→一番街の出口→二番街→あけぼの→六ツ門の出口
const ROUTE=[[330,0],[815,160],[2900,647],[4732,852],[6715,1017],[9000,routeLen]];
const lerpTable=(t,y)=>{if(y<=t[0][0])return t[0][1];for(let k=0;k+1<t.length;k++){const[a,av]=t[k],[b,bv]=t[k+1];if(y<=b)return av+(bv-av)*(y-a)/(b-a)}return t[t.length-1][1]};
function routeTo(y){if(!routeLine)return;const L=Math.max(0,Math.min(routeLen,lerpTable(ROUTE,y)));
  const pt=routeLine.getPointAtLength(L);routeDot.setAttribute('cx',pt.x);routeDot.setAttribute('cy',pt.y);
  routeLine.style.strokeDasharray=L+' '+routeLen}

/* ── 時間帯の色：駅は朝、一番街は昼、二番街の土曜夜市から夕方、六ツ門の出口で日暮れ ── */
const tint=$('#tint');
const TINT=[[330,[255,214,150],.10],[1300,[255,255,255],0],[2600,[255,214,150],.05],[3450,[255,150,80],.18],[6000,[255,160,90],.14],[8300,[214,130,110],.18],[9000,[120,120,190],.22]];
function tintTo(y){if(!tint)return;if(reduce.matches){tint.style.opacity=0;return}
  let k=0;while(k+1<TINT.length&&y>TINT[k+1][0])k++;const A=TINT[k],B=TINT[Math.min(k+1,TINT.length-1)];
  const f=B===A?0:Math.max(0,Math.min(1,(y-A[0])/(B[0]-A[0])));
  const c=A[1].map((v,j)=>Math.round(v+(B[1][j]-v)*f));
  tint.style.background='rgb('+c.join(',')+')';tint.style.opacity=(A[2]+(B[2]-A[2])*f).toFixed(3)}

const cardEls=cards.map(a=>$('.card',a)),START_Y=330; // 冒頭は駅舎の手前から歩きはじめる
// 登場演出の移動（transform）に左右されない、ページ上の位置
const pageTop=el=>{let t=0;for(let e=el;e;e=e.offsetParent)t+=e.offsetTop;return t};
function paint(){
  const ref=innerHeight*.62,sy=scrollY,maxY=document.documentElement.scrollHeight-innerHeight;
  // 各カードの上端が ref に来るスクロール位置＝そのスポットの地点。間は止まらず一定の割合で歩く
  const anchors=cardEls.map(el=>pageTop(el)-ref);
  const pts=[[0,START_Y],...anchors.map((s,k)=>[Math.max(1,s),+cards[k].dataset.y])];
  pts[pts.length-1][0]=Math.min(pts[pts.length-1][0],maxY);
  let y=pts[pts.length-1][1];
  for(let k=0;k+1<pts.length;k++){const [s0,y0]=pts[k],[s1,y1]=pts[k+1];
    if(sy<=s1){y=y0+(y1-y0)*Math.max(0,Math.min(1,(sy-s0)/Math.max(1,s1-s0)));break}}
  let i=0;while(i+1<cards.length&&sy>=anchors[i+1])i++;
  if(sy>=maxY-2)i=cards.length-1;
  setScene(i);
  let h=Math.min(850,941*svg.clientHeight/Math.max(1,svg.clientWidth)),w0=h*svg.clientWidth/Math.max(1,svg.clientHeight);
  const zoom=Math.max(0,Math.min(1,(y-1350)/550,(2890-y)/360),Math.min(1,(y-4920)/300,(6240-y)/400),Math.min(1,(y-6350)/280,(9120-y)/200)),
    wide=Math.max(w0,920), close=Math.min(wide,Math.max(550,w0*1.15)), w=close+(wide-close)*zoom;
  h=w*svg.clientHeight/Math.max(1,svg.clientWidth);
  // 人物は画面の上寄り（34%）に置き、下側をカードの読み場にする
  svg.setAttribute('viewBox',[470-w/2,Math.max(0,y-h*.34-Math.max(0,1-(y-START_Y)/320)*Math.max(0,START_Y-h*.34)),w,h].join(' '));
  person.setAttribute('y',y-70);
  const sm=v=>v*v*(3-2*v),cl=v=>Math.max(0,Math.min(1,v));
  $('#canopy').setAttribute('opacity',Math.max(1-sm(cl((y+62-815)/135)),sm(cl((y-2924)/110))));
  $('#ake-roof').setAttribute('opacity',1-sm(cl((y+62-5024)/135)));
  $('#mutsu-roof').setAttribute('opacity',sm(cl((y-8942)/52)));
  // 足はスクロール量に連動（地図の進みが遅い区間でも、スクロール中はずっと歩く）
  const d=reduce.matches?0:Math.sin(sy/32)*3;
  legA.setAttribute('transform','translate(0 '+d+')');legB.setAttribute('transform','translate(0 '+(-d)+')');
  if(sLegs[0]){sLegs[0].setAttribute('transform','translate(0 '+d+')');sLegs[1].setAttribute('transform','translate(0 '+(-d)+')')}
  routeTo(y);tintTo(y);
  // 追従ボタン：夜市（04）まで来たら出す。ゴールのボタンが見えている間は隠す
  const show=reached>=3&&finale.getBoundingClientRect().top>innerHeight*.8;
  if(dock.classList.contains('show')!==show){dock.classList.toggle('show',show);dock.setAttribute('aria-hidden',String(!show));dock.tabIndex=show?0:-1}
}

/* ── 登場演出（GSAP） ── */
const mm=gsap.matchMedia();
mm.add('(prefers-reduced-motion: no-preference)',()=>{
  // 冒頭
  gsap.from('.lead-kicker,.lead,.lead-sub',{y:18,autoAlpha:0,duration:.7,ease:'power3.out',stagger:.12,delay:.15});
  gsap.from('.side-in>*',{y:16,autoAlpha:0,duration:.6,ease:'power3.out',stagger:.07,delay:.3});

  // 各スポット：上から順に作る（ScrollTriggerの推奨）
  cards.forEach(a=>{
    const q=s=>$$(s,a),card=$('.card',a);
    const tl=gsap.timeline({paused:true,defaults:{ease:'power3.out'}});
    tl.from(card,{y:28,autoAlpha:0,duration:.55})
      .from(q('.no b'),{yPercent:60,autoAlpha:0,duration:.5},'-=.3')
      .from(q('.no i'),{x:12,autoAlpha:0,duration:.4},'<.05')
      .from(q('.tag'),{scale:.5,autoAlpha:0,duration:.45,ease:'back.out(2.4)'},'-=.25')
      .fromTo(q('h2'),{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 0% 0 0)',duration:.75,ease:'power2.inOut'},'-=.2')
      .from(q('.body,.hint,.win,.more,.textlink,.year,.route-mini'),{y:12,autoAlpha:0,duration:.5,stagger:.08},'-=.35');
    const line=$('.route-line',a);
    if(line){const len=line.getTotalLength();tl.fromTo(line,{strokeDasharray:len,strokeDashoffset:len},{strokeDashoffset:0,duration:1,ease:'power2.inOut'},'-=.3')}
    if(q('.chips span').length)tl.from(q('.chips span'),{scale:.6,autoAlpha:0,duration:.35,ease:'back.out(2)',stagger:.04},'-=.5');
    const yr=$('[data-count]',a);
    if(yr){const o={v:+yr.dataset.count-60};tl.to(o,{v:+yr.dataset.count,duration:1.1,ease:'power3.out',onUpdate:()=>{yr.textContent=Math.round(o.v)}},'-=.6')}
    const goal=$('.goal',a);
    if(goal){const p=$('.goal path',a),len=p.getTotalLength();
      tl.from(q('.actions .btn'),{y:16,autoAlpha:0,duration:.45,stagger:.08},'-=.2')
        .fromTo(goal,{scale:2.4,rotation:-24,autoAlpha:0},{scale:1,rotation:-8,autoAlpha:1,duration:.55,ease:'back.out(1.8)'},'-=.3')
        .fromTo(p,{strokeDasharray:len,strokeDashoffset:len},{strokeDashoffset:0,duration:.45,ease:'power2.out'})}
    const nx=$('.next',a);if(nx)tl.from(nx,{autoAlpha:0,y:-8,duration:.4},'-=.2');
    ScrollTrigger.create({trigger:card,start:'top 92%',once:true,onEnter:()=>tl.play()});
  });
});

/* ── 目次クリック：該当スポットへ ── */
[...indexLinks,...$$('[data-jump]')].forEach(a=>a.addEventListener('click',e=>{
  const t=document.getElementById(a.getAttribute('href').slice(1));if(!t)return;
  e.preventDefault();const d=a.closest('details');if(d)d.open=false;
  t.scrollIntoView({behavior:reduce.matches?'auto':'smooth',block:'start'});
  history.replaceState(null,'',a.getAttribute('href'));
}));

/* ── もっと見る（スマホ）：開閉したら地図の位置計算を更新 ── */
$$('.more-btn').forEach(b=>{const label=b.textContent;b.addEventListener('click',()=>{
  const box=document.getElementById(b.getAttribute('aria-controls')),open=b.getAttribute('aria-expanded')!=='true';
  box.classList.toggle('open',open);b.setAttribute('aria-expanded',String(open));b.textContent=open?b.dataset.open:label;
  if(!open)b.closest('.card').scrollIntoView({block:'nearest'});
  ScrollTrigger.refresh();paint();
})});

/* ── 友だちに送る ── */
const shareBtn=$('.share'),shareMsg=$('.share-msg');
if(shareBtn)shareBtn.addEventListener('click',async()=>{
  const data={title:document.title,text:'西鉄久留米駅から六ツ門まで、スクロールで歩ける商店街の地図',url:location.href.split('#')[0]};
  try{if(navigator.share){await navigator.share(data);return}
    await navigator.clipboard.writeText(data.url);shareMsg.textContent='URLをコピーしました'}
  catch(err){if(err&&err.name!=='AbortError')shareMsg.textContent='URLをコピーできませんでした：'+data.url}
});

/* ── PC左パネル：ほとくるメディアの新着（取れないときは枠ごと出さない） ── */
const news=$('.s-news');
if(news&&matchMedia('(min-width:1024px)').matches&&'fetch' in window){
  const ac=new AbortController();setTimeout(()=>ac.abort(),6000);
  fetch('https://media.hotomeki-dori.jp/wp-json/wp/v2/posts?per_page=3&_embed=wp:featuredmedia',{signal:ac.signal})
    .then(res=>res.ok?res.json():Promise.reject(res.status)).then(posts=>{
      if(!Array.isArray(posts)||!posts.length)return;
      const ul=$('ul',news),txt=h=>new DOMParser().parseFromString(h,'text/html').body.textContent;
      posts.slice(0,3).forEach((post,k)=>{
        const m=post._embedded&&post._embedded['wp:featuredmedia']&&post._embedded['wp:featuredmedia'][0];
        const sizes=m&&m.media_details&&m.media_details.sizes;
        const img=(sizes&&(sizes.thumbnail||sizes.medium)||{}).source_url||(m&&m.source_url);
        const a=document.createElement('a');
        a.href=post.link+(post.link.includes('?')?'&':'?')+'utm_source=hotomeki-dori&utm_medium=walk-lp&utm_campaign=walk&utm_content=side-news-'+(k+1);
        a.dataset.track='side-news-'+(k+1);
        if(img){const im=document.createElement('img');im.src=img;im.alt='';im.loading='lazy';im.width=64;im.height=48;a.append(im)}else{a.style.gridTemplateColumns='1fr'}
        const box=document.createElement('span'),b=document.createElement('b'),t=document.createElement('time');
        b.textContent=txt(post.title.rendered);t.dateTime=post.date;
        t.textContent=new Intl.DateTimeFormat('ja-JP',{year:'numeric',month:'short',day:'numeric'}).format(new Date(post.date));
        box.append(b,t);a.append(box);const li=document.createElement('li');li.append(a);ul.append(li)});
      news.hidden=false})
    .catch(()=>{});
}

/* ── 計測：どのボタンから外部へ出たか（タグマネージャーがあれば送る） ── */
document.addEventListener('click',e=>{const a=e.target.closest('[data-track]');if(!a)return;
  (window.dataLayer=window.dataLayer||[]).push({event:'walk_click',walk_cta:a.dataset.track,walk_spot:String(current+1).padStart(2,'0')})});

addEventListener('scroll',paint,{passive:true});addEventListener('resize',paint);
addEventListener('load',()=>{paint();ScrollTrigger.refresh()});paint();
