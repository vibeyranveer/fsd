const $=s=>document.querySelector(s),inr=n=>'₹'+Math.round(n).toLocaleString('en-IN'),
esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),
cap=s=>s?s[0].toUpperCase()+s.slice(1).toLowerCase():'Unknown',
n=v=>v===''||v==null?NaN:Number(v),sum=a=>a.reduce((x,y)=>x+y,0);
const PAGE=12,S={shown:PAGE};let D;
const median=a=>{const s=a.filter(Number.isFinite).sort((x,y)=>x-y),m=s.length;return m?m%2?s[(m-1)/2]:(s[m/2-1]+s[m/2])/2:0};
const fill=(rows,k)=>{const m=median(rows.map(r=>n(r[k])));return rows.map(r=>Number.isFinite(n(r[k]))?n(r[k]):m)};
const get=u=>fetch(u).then(r=>{if(!r.ok)throw Error(u);return r.json()});

async function load(){
  try{
    const [stats,reqs,cats,provs,bids,revs]=await Promise.all(['stats','requirements','categories','providers','bids','reviews'].map(x=>get('/api/'+x)));
    D={stats,reqs,cats,provs,bids,revs};
    D.cat=Object.fromEntries(cats.map(c=>[c.category_id,c.category_name]));
    reqs.forEach((r,i)=>{r.status=cap(r.status);r.budgetV=fill(reqs,'budget')[i];r.cat=D.cat[r.category_id]||'Other';r.city=r.city||'Unknown';
      const b=bids.filter(x=>x.requirement_id===r.requirement_id);r.nBids=b.length;
      const v=b.map(x=>n(x.bid_amount)).filter(Number.isFinite);r.low=v.length?Math.min(...v):null});
    provs.forEach(p=>{const r=revs.filter(x=>x.provider_id===p.provider_id).map(x=>n(x.rating)).filter(Number.isFinite);
      p.nRev=r.length;p.avg=r.length?sum(r)/r.length:null;p.cat=D.cat[p.category_id]||'Other'});
    render();
  }catch(e){document.body.insertAdjacentHTML('afterbegin',`<p class="empty">Could not reach the API (${esc(e.message)}). Start the server with RUN_BIDBOX_NODE.bat and open http://localhost:8080.</p>`)}
}

function render(){kpis();board();filters();list();provs();form()}

function kpis(){
  const s=D.stats,items=[['Requirements',s.requirements],['Providers',s.providers],['Bids placed',s.bids],['Average budget',s.averageBudget,inr],['Average bid',s.averageBid,inr],['Average rating',s.averageRating,v=>v.toFixed(2)+' / 5']];
  $('#kpis').innerHTML=items.map(([l])=>`<div><dt>${l}</dt><dd class="num">0</dd></div>`).join('');
  const dd=[...document.querySelectorAll('#kpis dd')];
  items.forEach(([,v,f],i)=>{const t0=performance.now(),fm=f||(x=>Math.round(x).toLocaleString('en-IN'));
    const tick=t=>{const p=Math.min(1,(t-t0)/900);dd[i].textContent=fm(v*(1-Math.pow(1-p,3)));if(p<1)requestAnimationFrame(tick)};requestAnimationFrame(tick)});
}

function board(){
  const open=D.reqs.filter(r=>r.status==='Open'&&r.low).sort((a,b)=>b.nBids-a.nBids).slice(0,4);
  $('#board').innerHTML=open.map(r=>`<li><div class="row-top"><b>#${esc(r.requirement_id)} ${esc(r.cat)}</b><span>${esc(r.city)}</span></div>
  <div class="track"><i style="width:${Math.min(100,r.low/r.budgetV*100)}%"></i></div>
  <small>Lowest bid ${inr(r.low)} of ${inr(r.budgetV)} budget · ${r.nBids} bids</small></li>`).join('')||'<li class="mute">No open jobs with bids yet.</li>';
}

function opts(el,vals,all){el.innerHTML=`<option value="">${all}</option>`+vals.map(v=>`<option>${esc(v)}</option>`).join('')}
function filters(){
  opts($('#f-cat'),D.cats.map(c=>c.category_name),'All categories');
  opts($('#f-city'),[...new Set(D.reqs.map(r=>r.city))].sort(),'All cities');
  opts($('#f-status'),[...new Set(D.reqs.map(r=>r.status))].sort(),'All statuses');
  opts($('#p-cat'),D.cats.map(c=>c.category_name),'All categories');
  ['q','f-cat','f-city','f-status','f-sort'].forEach(i=>$('#'+i).addEventListener('input',()=>{S.shown=PAGE;list()}));
  $('#p-cat').addEventListener('input',provs);$('#p-q').addEventListener('input',provs);
  $('#reset').onclick=()=>{['q','f-cat','f-city','f-status'].forEach(i=>$('#'+i).value='');$('#f-sort').value='new';S.shown=PAGE;list()};
  $('#dlg-x').onclick=()=>$('#dlg').close();$('#dlg').addEventListener('click',e=>{if(e.target.id==='dlg')e.target.close()});
  $('#more').onclick=()=>{S.shown+=PAGE;list()};
}

function bars(el,rows,fmt=x=>x){const m=Math.max(...rows.map(r=>r[1]),1);
  $(el).innerHTML=rows.map(([l,v])=>`<div class="bar"><span>${esc(l)}</span><span class="t"><i style="width:${v/m*100}%"></i></span><b>${fmt(v)}</b></div>`).join('')}
const count=(a,f)=>{const m={};a.forEach(x=>{const k=f(x);m[k]=(m[k]||0)+1});return Object.entries(m).sort((a,b)=>b[1]-a[1])};

function view(){
  const q=$('#q').value.trim().toLowerCase(),c=$('#f-cat').value,ci=$('#f-city').value,st=$('#f-status').value,so=$('#f-sort').value;
  const r=D.reqs.filter(x=>(!c||x.cat===c)&&(!ci||x.city===ci)&&(!st||x.status===st)&&(!q||[x.requirement_id,x.cat,x.city,x.status].join(' ').toLowerCase().includes(q)));
  r.sort((a,b)=>so==='hi'?b.budgetV-a.budgetV:so==='lo'?a.budgetV-b.budgetV:so==='bids'?b.nBids-a.nBids:n(b.requirement_id)-n(a.requirement_id));
  return r;
}
function list(){
  const r=view();
  $('#market-count').textContent=`Showing ${Math.min(S.shown,r.length)} of ${r.length} requirements`;
  const head='<div class="tr th" role="row"><span>ID</span><span>Category</span><span>City</span><span>Budget</span><span>Status</span><span>Bids / lowest</span><span></span></div>';
  $('#reqs').innerHTML=head+(r.slice(0,S.shown).map(x=>`<div class="tr" role="row"><span class="mute">#${esc(x.requirement_id)}</span><b>${esc(x.cat)}</b><span>${esc(x.city)}</span><span class="num">${inr(x.budgetV)}</span>
  <span><span class="chip ${x.status.toLowerCase()}">${esc(x.status)}</span></span><span class="num">${x.nBids}${x.low?' · '+inr(x.low):''}</span>
  <span class="acts"><button class="btn ghost" data-view="${esc(x.requirement_id)}">Details</button>${x.status==='Open'?`<a class="btn" href="#bid" data-bid="${esc(x.requirement_id)}">Bid</a>`:''}</span></div>`).join('')||'<div class="empty">No requirements match these filters. Clear a filter or try a different search.</div>');
  $('#more').hidden=S.shown>=r.length;
  document.querySelectorAll('[data-bid]').forEach(a=>a.onclick=()=>{$('#b-req').value=a.dataset.bid;hint()});
  document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>details(b.dataset.view));
  charts(r);
}
function details(id){
  const r=D.reqs.find(x=>x.requirement_id===id),b=D.bids.filter(x=>x.requirement_id===id).sort((a,c)=>n(a.bid_amount)-n(c.bid_amount)),P=Object.fromEntries(D.provs.map(p=>[p.provider_id,p]));
  $('#dlg-title').textContent=`Requirement #${id}: ${r.cat}`;
  const avg=b.length?sum(b.map(x=>n(x.bid_amount)).filter(Number.isFinite))/b.length:0;
  $('#dlg-body').innerHTML=`<div class="facts"><div>Budget<b>${inr(r.budgetV)}</b></div><div>City<b>${esc(r.city)}</b></div><div>Status<b>${esc(r.status)}</b></div><div>Bids received<b>${b.length}</b></div>${b.length?`<div>Average bid<b>${inr(avg)}</b></div>`:''}</div>
  ${b.length?`<div class="brow th"><span>Provider</span><span>Offer</span><span>Days</span><span>Status</span></div>`+b.map((x,i)=>{const p=P[x.provider_id];return `<div class="brow"><span>${esc(p?p.provider_name.replace('_',' '):'Provider '+x.provider_id)}${p&&p.avg?` <span class="mute">★ ${p.avg.toFixed(1)}</span>`:''}</span><span class="num ${i?'':'best'}">${Number.isFinite(n(x.bid_amount))?inr(n(x.bid_amount)):'n/a'}${i?'':' (lowest)'}</span><span>${esc(x.delivery_days||'n/a')}</span><span>${esc(cap(x.bid_status))}</span></div>`}).join(''):'<p class="empty">No bids yet. Be the first provider to bid.</p>'}
  ${r.status==='Open'?`<p><a class="btn" href="#bid" id="dlg-bid">Place a bid on this requirement</a></p>`:''}`;
  const g=$('#dlg-bid');if(g)g.onclick=()=>{$('#b-req').value=id;hint();$('#dlg').close()};
  $('#dlg').showModal();
}
function charts(r){
  $('#ins-count').textContent=`Based on ${r.length} requirements`;
  bars('#ch-cat',count(r,x=>x.cat));
  bars('#ch-city',count(r,x=>x.city).slice(0,6));
  const by={};r.forEach(x=>(by[x.cat]=by[x.cat]||[]).push(x.budgetV));
  bars('#ch-budget',Object.entries(by).map(([k,v])=>[k,sum(v)/v.length]).sort((a,b)=>b[1]-a[1]),inr);
  const ids=new Set(r.map(x=>x.requirement_id)),B=D.bids.filter(b=>ids.has(b.requirement_id)),bs=count(B,b=>cap(b.bid_status)),col={Accepted:'var(--g800)',Pending:'var(--g500)',Rejected:'var(--g300)'},tot=B.length||1;
  $('#ch-bid').innerHTML=B.length?`<div class="stack">${bs.map(([k,v])=>`<i style="width:${v/tot*100}%;background:${col[k]||'#aaa'}"></i>`).join('')}</div>
  <div class="legend">${bs.map(([k,v])=>`<span><em style="font-style:normal"><i class="dot" style="background:${col[k]||'#aaa'}"></i>${esc(k)}</em><b>${v} (${(v/tot*100).toFixed(0)}%)</b></span>`).join('')}</div>`:'<p class="empty">No bids for these filters.</p>';
  const rc=[1,2,3,4,5].map(k=>[k,D.revs.filter(x=>Math.round(n(x.rating))===k).length]),mx=Math.max(...rc.map(x=>x[1]),1);
  $('#ch-rate').innerHTML=`<div class="cols">${rc.map(([k,v])=>`<div><b>${v}</b><i style="height:${v/mx*100}%"></i><span>${k}★</span></div>`).join('')}</div>`;
}
function provs(){
  const c=$('#p-cat').value,q=$('#p-q').value.trim().toLowerCase();
  const p=D.provs.filter(x=>x.avg!==null&&(!c||x.cat===c)&&(!q||(x.provider_name+' '+x.city).toLowerCase().includes(q))).sort((a,b)=>b.avg-a.avg||b.nRev-a.nRev).slice(0,9);
  $('#prov').innerHTML=p.map(x=>`<article class="card"><h3>${esc(x.provider_name.replace('_',' '))}</h3><div class="meta">${esc(x.cat)} · ${esc(x.city)}</div>
  <div class="stats"><span class="stars">★ ${x.avg.toFixed(1)} <span class="mute">(${x.nRev} reviews)</span></span><span>${esc(x.experience_years||'n/a')} yrs</span><span class="num">${x.hourly_rate?inr(x.hourly_rate)+'/hr':'n/a'}</span></div></article>`).join('')||'<div class="empty">No reviewed providers match. Try another category or name.</div>';
}
function hint(){const r=D.reqs.find(x=>x.requirement_id===$('#b-req').value);
  $('#hint').textContent=r?`Budget ${inr(r.budgetV)} · ${r.nBids} bids so far${r.low?' · lowest '+inr(r.low):''}`:''}
function form(){
  $('#b-req').innerHTML=D.reqs.filter(r=>r.status==='Open').map(r=>`<option value="${esc(r.requirement_id)}">#${esc(r.requirement_id)} · ${esc(r.cat)} · ${esc(r.city)}</option>`).join('');
  $('#b-prov').innerHTML=D.provs.map(p=>`<option value="${esc(p.provider_id)}">${esc(p.provider_name.replace('_',' '))} · ${esc(p.cat)}</option>`).join('');
  $('#b-req').onchange=hint;hint();
  $('#form').onsubmit=async e=>{e.preventDefault();const m=$('#msg');
    const body={requirement_id:$('#b-req').value,provider_id:$('#b-prov').value,bid_amount:$('#b-amt').value,delivery_days:$('#b-days').value};
    try{const r=await fetch('/api/bids',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}),j=await r.json();
      if(!r.ok)throw Error(j.error);m.className='';m.textContent=`Bid #${j.bid_id} saved with Pending status. Totals have been updated.`;$('#b-amt').value='';$('#b-days').value='';
      await refresh();hint();
    }catch(err){m.className='err';m.textContent=err.message}};
}
async function refresh(){const [stats,bids]=await Promise.all([get('/api/stats'),get('/api/bids')]);D.stats=stats;D.bids=bids;
  D.reqs.forEach(r=>{const b=bids.filter(x=>x.requirement_id===r.requirement_id),v=b.map(x=>n(x.bid_amount)).filter(Number.isFinite);r.nBids=b.length;r.low=v.length?Math.min(...v):null});
  kpis();board();list()}
load();

/* Later declarations override the earlier versions above. */
function cur(){
  const q=$('#q').value.trim().toLowerCase(),c=$('#f-cat').value,ct=$('#f-city').value,st=$('#f-status').value,so=$('#f-sort').value;
  const r=D.reqs.filter(x=>(!c||x.cat===c)&&(!ct||x.city===ct)&&(!st||x.status===st)&&(!q||[x.requirement_id,x.cat,x.city,x.status].join(' ').toLowerCase().includes(q)));
  return r.sort((a,b)=>so==='hi'?b.budgetV-a.budgetV:so==='lo'?a.budgetV-b.budgetV:so==='bids'?b.nBids-a.nBids:n(b.requirement_id)-n(a.requirement_id));
}
function list(){
  const r=cur();
  $('#market-count').textContent=`${r.length} of ${D.reqs.length} requirements`;
  const head='<div class="tr th"><span>ID</span><span>Category</span><span>City</span><span>Budget</span><span>Status</span><span>Bids / lowest</span><span></span></div>';
  $('#reqs').innerHTML=head+(r.slice(0,S.shown).map(x=>`<div class="tr"><span class="mute">#${esc(x.requirement_id)}</span><b>${esc(x.cat)}</b><span>${esc(x.city)}</span><span class="num">${inr(x.budgetV)}</span>
  <span><span class="chip ${x.status.toLowerCase()}">${esc(x.status)}</span></span><span class="num">${x.nBids}${x.low?' · '+inr(x.low):''}</span>
  <span class="acts"><button class="btn ghost" data-view="${esc(x.requirement_id)}">Bids</button>${x.status==='Open'?`<a class="btn" href="#bid" data-bid="${esc(x.requirement_id)}">Bid</a>`:''}</span></div>`).join('')||'<div class="empty">No requirements match these filters. Clear the filters or try another search term.</div>');
  $('#more').hidden=S.shown>=r.length;
  document.querySelectorAll('[data-bid]').forEach(a=>a.onclick=()=>{$('#b-req').value=a.dataset.bid;hint()});
  document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>openReq(b.dataset.view));
  charts();
}
function charts(){
  const R=cur(),ids=new Set(R.map(r=>r.requirement_id)),B=D.bids.filter(b=>ids.has(b.requirement_id));
  $('#ins-count').textContent=`${R.length} requirements · ${B.length} bids`;
  bars('#ch-cat',count(R,r=>r.cat));
  bars('#ch-city',count(R,r=>r.city).slice(0,6));
  bars('#ch-budget',D.cats.map(c=>{const v=R.filter(r=>r.cat===c.category_name).map(r=>r.budgetV);return[c.category_name,v.length?sum(v)/v.length:0]}).filter(x=>x[1]).sort((a,b)=>b[1]-a[1]),inr);
  const bs=count(B,b=>cap(b.bid_status)),col={Accepted:'var(--g800)',Pending:'var(--g500)',Rejected:'var(--g300)'},tot=B.length||1;
  $('#ch-bid').innerHTML=B.length?`<div class="stack">${bs.map(([k,v])=>`<i style="width:${v/tot*100}%;background:${col[k]||'#aaa'}"></i>`).join('')}</div>
  <div class="legend">${bs.map(([k,v])=>`<span><em style="font-style:normal"><i class="dot" style="background:${col[k]||'#aaa'}"></i>${esc(k)}</em><b>${v} (${(v/tot*100).toFixed(0)}%)</b></span>`).join('')}</div>`:'<div class="empty">No bids for this selection.</div>';
  const rc=[1,2,3,4,5].map(k=>[k,D.revs.filter(r=>Math.round(n(r.rating))===k).length]),mx=Math.max(...rc.map(x=>x[1]),1);
  $('#ch-rate').innerHTML=`<div class="cols">${rc.map(([k,v])=>`<div><b>${v}</b><i style="height:${v/mx*100}%"></i><span>${k}★</span></div>`).join('')}</div>`;
}
function provs(){
  const c=$('#p-cat').value,q=$('#p-q').value.trim().toLowerCase();
  const p=D.provs.filter(x=>x.avg!==null&&(!c||x.cat===c)&&(!q||(x.provider_name+' '+x.city).toLowerCase().includes(q))).sort((a,b)=>b.avg-a.avg||b.nRev-a.nRev).slice(0,9);
  $('#prov').innerHTML=p.map(x=>`<article class="card"><h3>${esc(x.provider_name.replace('_',' '))}</h3><div class="meta">${esc(x.cat)} · ${esc(x.city)}</div>
  <div class="stats"><span class="stars">★ ${x.avg.toFixed(1)} <span class="mute">(${x.nRev})</span></span><span>${esc(x.experience_years||'–')} yrs</span><span class="num">${x.hourly_rate?inr(x.hourly_rate)+'/hr':'–'}</span></div></article>`).join('')||'<div class="empty" style="grid-column:1/-1">No reviewed providers match. Try another category or name.</div>';
}
function openReq(id){
  const r=D.reqs.find(x=>x.requirement_id===id),P=Object.fromEntries(D.provs.map(p=>[p.provider_id,p]));
  const b=D.bids.filter(x=>x.requirement_id===id).sort((a,c)=>(n(a.bid_amount)||1e12)-(n(c.bid_amount)||1e12));
  $('#dlg-title').textContent=`Requirement #${id}: ${r.cat} in ${r.city}`;
  $('#dlg-body').innerHTML=`<div class="facts"><div><b>${inr(r.budgetV)}</b>Budget</div><div><b>${esc(r.status)}</b>Status</div><div><b>${b.length}</b>Bids</div><div><b>${r.low?inr(r.low):'–'}</b>Lowest bid</div></div>
  <div class="brow th"><span>Provider</span><span>Offer</span><span>Days</span><span>Status</span></div>`+
  (b.map((x,i)=>{const p=P[x.provider_id];return`<div class="brow ${i===0?'best':''}"><span>${esc(p?p.provider_name.replace('_',' '):'Provider '+x.provider_id)}${p&&p.avg?` <span class="mute">★ ${p.avg.toFixed(1)}</span>`:''}</span><span class="num">${Number.isFinite(n(x.bid_amount))?inr(n(x.bid_amount)):'–'}</span><span>${esc(x.delivery_days||'–')}</span><span>${esc(cap(x.bid_status))}</span></div>`}).join('')||'<div class="empty">No bids yet. Be the first to place one.</div>')+
  (r.status==='Open'?`<p><a class="btn" href="#bid" id="dlg-bid">Place a bid on this requirement</a></p>`:'');
  const a=$('#dlg-bid');if(a)a.onclick=()=>{$('#dlg').close();$('#b-req').value=id;hint()};
  $('#dlg').showModal();
}
function hint(){const r=D.reqs.find(x=>x.requirement_id===$('#b-req').value);$('#hint').textContent=r?`Budget ${inr(r.budgetV)} · ${r.nBids} bids so far${r.low?' · lowest '+inr(r.low):''}`:''}
document.addEventListener('change',e=>{if(e.target.id==='b-req')hint()});
setTimeout(hint,800);
