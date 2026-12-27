const $=s=>document.querySelector(s), panel=$('#panel');
let KEY,guide,route,phases,builds,timers,version;
const icons={
 share:'<path d="M9 8 4 12l5 4M6 12h12M14 4h5a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-5" transform="rotate(90 12 12)"/>',
 book:'<path d="M12 6C9 4 5 4 2 5v14c3-1 7-1 10 1 3-2 7-2 10-1V5c-3-1-7-1-10 1v14"/>',
 clock:'<circle cx="12" cy="12" r="9.5"/><path d="M12 6v6l4 2"/>',
 more:'<path stroke-width="3" d="M5 12h.01M12 12h.01M19 12h.01"/>',
 flag:'<path d="M5 22V3m0 1c6-5 9 5 16 0v11c-7 5-10-5-16 0"/>',
 list:'<path d="M4 6h1m4 0h11M4 12h1m4 0h11M4 18h1m4 0h11"/>',
 check:'<path d="m4 12 5 5L20 6"/>',
 x:'<path d="M6 6l12 12M6 18 18 6"/>',
 tip:'<path d="M9 17c0-3-4-4-4-9a7 7 0 0 1 14 0c0 5-4 6-4 9zm1 4h4"/>',
 expand:'<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>',
 help:'<circle cx="12" cy="12" r="9.5"/><path d="M9 9a3 3 0 1 1 4 2.8c-1 .4-1 1.2-1 2M12 17h.01"/>',
 saved:'<path d="M12 2 4 5v7q0 6 8 10 8-4 8-10V5zM8 12l3 3 5-6"/>',
 pin:'<path d="M20 10q0 5-8 12Q4 15 4 10a8 8 0 1 1 16 0z"/><circle cx="12" cy="10" r="2.5"/>',
 photo:'<rect x="2" y="4" width="20" height="16" rx="3"/><path d="m2 17 6-6 4 4 3-3 7 6"/><circle cx="16" cy="8" r="1"/>'
};
function icon(k){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[k]+'</svg>'}
document.querySelectorAll('[data-icon]').forEach(i=>i.innerHTML=icon(i.dataset.icon));
const offlineMode=typeof offlineAsset==='function';
const pad=n=>('0'+n).slice(-2),time=t=>pad(Math.floor(t/60))+':'+pad(Math.floor(t%60));
function photo(t,source=version){
 const name=(source==='full'?'':source+'-')+t;
 return offlineMode?offlineAsset(name):'shots/'+name+'.webp';
}
function fresh(){return {id:'needle',choices:{},history:[],timers:{},skipped:[],mode:'',exercise:'',count:0}}
// Review is transient. Browsing a past step must never change the saved route.
let state,saved=true,steps,pos,task,review=null;
const displayedTask=()=>review===null?task:steps[review];
// Map earlier per-general and per-plot progress to the current task, including undo.
function mergeSavedSteps(d){
 const aliases={
   swap1:'store15',swap2:'store15',swap5:'restore10',swap6:'restore10',a1:'round1',a2:'round1',
   keep0:'keep',keep1:'keep',keep2:'keep',give0:'give',give1:'give',give2:'give',
   liu:'peachPoints',guan:'peachPoints',zhang:'peachPoints',off1:'diao',
   zpoints:'dpoints',mpoints:'dpoints',tenLiu:'tenPoints',tenGuan:'tenPoints',tenZhang:'tenPoints',
   points5b:'points5',points5c:'points5',army5:'points5',mount:'equip',
   z20:'p20',n20:'p20',farm1:'farms',mid2:'midTeams',mid3:'midTeams'
 };
 const merged=id=>aliases[id]||id.replace(/^g(14|22|35|57|65|73|96|104|160|226|298)-[0-3]$/,'batch$1')
   .replace(/^(build[0-9])-[0-2]$/,'$1').replace(/^(dskills|pskills|book|resetP)[0-2]$/,'$1')
   .replace(/^house[0-6]$/,'houses').replace(/^farm2-[1-3]$/,'farms');
 const snapshots=[...d.history,d];
 for(const step of snapshots){
   const id=merged(step.id);
   if(id!==step.id||['clear4','clear7','all8'].includes(id))Object.assign(step,{id,mode:step.mode==='hold'?'hold':'',exercise:'',count:0});
   if(!d.orderVersion && id==='build3')step.id='exercise';
   step.skipped=[...new Set(step.skipped.map(merged))].filter(x=>x!==step.id);
   if(!d.orderVersion&&step.id==='exercise')step.skipped=step.skipped.filter(x=>x!=='build3');
 }
 d.history=d.history.filter((step,i)=>{
   const next=snapshots[i+1];
   return step.id!==next.id||step.mode!==next.mode||step.exercise!==next.exercise||step.count!==next.count;
 });
}
// The old low-route land check preceded the first seven. Resume before combat,
// including undo snapshots, without moving later players back to an earlier phase.
function migrateRouteOrder(d){
 if((d.orderVersion||0)>=3||version==='full')return;
 for(const snapshot of [...d.history,d]){
   if(version==='low'&&snapshot.id==='landCheck')snapshot.id='sevenTeam';
   if(!snapshot.skipped.length)continue;
   const ids=route(snapshot.choices).map(t=>t.id);
   const before=new Set(ids.slice(0,snapshot.id==='end'?ids.length:ids.indexOf(snapshot.id)));
   const skipped=new Set(snapshot.skipped);
   if(version==='low'&&skipped.has('landCheck'))skipped.add('land8');
   if(version==='high'&&skipped.has('core10'))skipped.add('resetZhu');
   snapshot.skipped=[...skipped].filter(id=>before.has(id));
 }
}
function migrateEvening(d){
 if((d.orderVersion||0)>=4||version==='low')return;
 // Index 5 on the former high timeline meant buildings, now at 6.
 if(version==='high'&&d.timers&&5 in d.timers){d.timers[6]=d.timers[5];delete d.timers[5]}
 for(const snap of [...d.history,d]){
   if(version==='high'&&['chapter10','end'].includes(snap.id)){
     if(snap.id==='end')snap.choices={...snap.choices,planned:true};
     snap.id='idle';
   }
   if(version==='full'&&snap.choices.night==='yes'&&!['night','nightcheck'].includes(snap.id)&&!snap.skipped.includes('nightcheck')){
     snap.choices={...snap.choices,nightcheck:'ready'};
   }
   if(version==='full'&&['mid1','midTeams','end'].includes(snap.id)&&snap.skipped.includes('night')){
     snap.choices={...snap.choices,afterSleep:true};
     const nightIds=new Set(route(snap.choices).filter(t=>t.training).map(t=>t.id));
     snap.skipped=snap.skipped.filter(id=>!nightIds.has(id));
     if(snap.id==='end')snap.id='night';
   }
 }
}
function openSecond(){
 if(offlineMode)location.hash='day2';
 else location.assign('day2/');
}
window.addEventListener('message',e=>{
 if(e.data==='s19-day2-home'&&e.source===$('#day2Frame')?.contentWindow)location.hash='home';
});
function openGuide(){
 // A bookmarked file may open halfway through a route. Wait for its asset
 // blocks only when a route actually needs them.
 if(offlineMode&&document.readyState==='loading'&&/^#(low|high|full|day2)$/.test(location.hash)){
   document.addEventListener('DOMContentLoaded',openGuide,{once:true});return;
 }
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());
 version=location.hash.slice(1);
 $('#day2Frame')?.remove();
 if(version==='day2'){
   if(!offlineMode){openSecond();return}
   $('#entry').hidden=true;$('#guide').hidden=true;
   const frame=document.createElement('iframe');
   frame.id='day2Frame';frame.title='第二日拖带教程';frame.srcdoc=JSON.parse(offlineAsset('day2'));
   document.title=frame.title+' · 2A北境';
   document.body.append(frame);window.scrollTo(0,0);
   return;
 }
 guide=({low:lowGuide,high:highGuide,full:fullGuide})[version];
 const home=!['full','low','high'].includes(version);
 $('#entry').hidden=!home;
 $('#guide').hidden=home;
 window.scrollTo(0,0);
 document.title='2A北境 · S19 开荒指引';
 if(home)return;
 ({route,phases,builds,timers,key:KEY}=guide);
 document.title=guide.level+' · '+document.title;
 $('.banner h1').textContent=guide.title;
 $('.banner .sub').firstChild.textContent=guide.level;
 state=fresh();review=null;saved=true;
 try{
 const d=JSON.parse(localStorage.getItem(KEY));
 if(version==='full'&&d?.history)mergeSavedSteps(d);
 if(d?.history){migrateRouteOrder(d);migrateEvening(d)}
 if(d?.history&&d.choices&&(d.id==='end'||route(d.choices).some(x=>x.id===d.id)))state=d
}catch{saved=false}
 render();
}
function save(){
 try{localStorage.setItem(KEY,JSON.stringify({...state,orderVersion:4}));saved=true}catch{saved=false}
 $('#save').innerHTML=saved?icon('saved')+'已保存在本机':'无法保存，请勿关闭页面';
}
function stageList(){
 return phases.map((n,i)=>{
 const tasks=steps.filter(s=>s.phase===i),active=task?.phase===i,past=!task||i<task.phase;
 const viewing=review!==null&&steps[review].phase===i;
 const done=past&&!tasks.some(s=>state.skipped.includes(s.id));
 return '<button data-phase="'+i+'" title="'+(steps.indexOf(tasks[0])<pos?'回看':'跳到')+'「'+n+'」第一步" class="stage '+(active?'active':done?'past':'')+'" '+(active?'aria-current="step"':'')+'><span>'+(done?icon('check'):i+1)+'</span>'+n+'<small>'+(viewing?'回看中':active?'进行中':past&&!done?'未完成':'')+'</small></button>'
 }).join('')
}
function picture(t,source=displayedTask()?.footage||version){return '<button class="shot" data-source="'+source+'" data-photo="'+t+'" aria-label="放大原视频截图 '+time(t)+'"><img src="'+photo(t,source)+'" alt="原视频 '+time(t)+' 的游戏画面"><span>'+icon('photo')+'视频截图 · '+time(t)+'</span><i>'+icon('expand')+'</i></button>'}
function skillList(lines){return '<div class="lineup">'+lines.map(v=>{let [name,skill]=v.split('  ');return '<div><b>'+name+'</b>'+skill+'</div>'}).join('')+'</div>'}
const results=[['win','已拿下'],['wait','还在打'],['lose','没拿下']];
function currentView(){
 const {mode,exercise,count}=state, t={...task}, g=t.gate;
 if(t.batch&&exercise==='track'){
   const {total,unit}=t.batch;
   t.battle=true;
   t.title='第 '+(count+1)+' / '+total+' '+unit+' · '+t.title;
   t.body=t.body.replace('，全部拿下后一起确认','').replace('，打完再核对等级','');
   t.note='已完成 '+count+' / '+total+' '+unit+'。只确认本次结果。'+t.note;
 }
 const later=state.choices.afterSleep;
 if(t.training&&mode==='resumeCheck'){
   return {...t,title:'第二天 · 核对上次的置换进度',body:'上次停在「'+t.title+'」。先核对等级由谁保留、当前阵容和剩余体力，确认今天的置换预览与上次进度一致。',note:'已完成的置换不要重复。情况有变化时请停在这里，保留当前进度。',rows:null,options:[['check','已核对，继续上次步骤'],['pause','条件不足，暂缓']]};
 }
 if(t.entry||t.readiness){
   if(t.entry){
     if(later)Object.assign(t,{title:'貂蝉队到 33 级了吗？',body:'睡前挂机已安排。今天先确认貂蝉、孟获、祝融三人均为 33 级。若仍用南华或等级不够，先保留进度。'});
     t.options=[['yes','三人都是 33 级'],['pending','还没到或仍用南华']];
   }else{
     if(later)t.body='找到昨天挂机的二队，核对三人当前的等级和体力。录像是 17 级、体力 200。已到 18 级就跳过补经验，若仍为 17 级，先查储备经验是否够用。';
     t.options=[['ready','条件齐全，开始托带'],['pending','等级或体力不足']];
   }
   if(!later)t.options.push(['bed','留到第二天']);
   if(mode==='pending'){
     const msg=t.entry?'保留现有队伍，按战损和体力继续练级。还在用南华时，先不要照搬貂蝉队的置换。':'先保留两队的等级和体力。等体力恢复、备齐周转武将，确认储备经验和置换预览再继续。';
     Object.assign(t,{title:later?'第二天 · 等条件齐备再继续':'托带暂缓',body:msg,note:later?'进度停在这里。下次打开同一红度，重新核对即可。':'现在可先完成睡前挂机。第二天回来时会重新核对阵容和体力。',rows:null,options:later?[['check','重新核对']]:[['bed','先挂机，第二天再托带'],['check','重新核对']]});
   }
   return t;
 }
 if(t.swap){
   t.options=[['done','已置换并核对'],['hold','预览不符']];
   if(mode==='hold')Object.assign(t,{title:'先暂停置换',note:'不要确认。仔细看双方等级、体力和实际消耗，核对后再操作。',options:[['check','重新核对'],...(t.training&&!later?[['bed','留到第二天']]:[])]});
   return t;
 }
 if(g){
   if(!exercise){
     t.options=[['done',g.ok],['practice',g.again]];
     if(count)t.note='本步已成功 '+count+' 次。请按游戏里的实际状态重新确认。';
     if(mode==='choose'){
       t.title=t.id==='reach25'?'选择补到 25 级的方式':'选择补到 24 级的方式';
       t.body=t.id==='reach25'?'打七可以稳一些。继续无兵营开八要留意战损。':'录像中回内城省兵。若兵力充足，也可以继续出城打七。';
       t.options=g.routes.map(([key,label])=>[key,label]);
     }
     return t;
   }
   const route=g.routes?.find(r=>r[0]===exercise);
   t.battle=true;t.t=route?.[2]??g.at;t.body=route?.[3]??g.practice;
   t.title=route?.[1]??g.action??(g.guess?'补一次经验':g.again==='还没到，补经验'?'打内城六或扫荡外城六':g.again);
   t.note=g.advanceOnWin?'升到 4 级后直接换南华蛮升五。':g.guess?'【推测】录像没有演示未达标时的补法。打完回到刚才的等级检查。':'本步已成功 '+count+' 次。每次结算后重新核对。';
 }
 if(t.battle){
   t.options=results;
   if(mode==='wait'){
     t.note='还在交战，暂不记进度。等全部守军结算，再确认这块地的最终结果。';
     t.title='等待结算 · '+t.title;
   }
   if(mode==='recover'){
     t.title=t.id==='first8'?'首开八 · 回城整补':'回城整补 · '+t.title;
     t.body='先补兵和补给，核对体力、战法与守军。整补后回到同一块地重试。';
     t.note='【推测】战损过高时先暂停出征，核对配置和可用兵力。这一块还没计入进度。';
     if(t.recover){Object.assign(t,t.recover)}
     if(t.id==='first8'){
       t.t=195;t.body='补齐兵力和补给，检查战法等级，尤其是南华的折冲御侮。准备好后重试这块内城八。';
       t.note='原片首次未拿下，再战成功。成功后的画面中折冲御侮为 9 级，录像未说明重试必须升到 9 级。';
     }
     t.options=[['retry','已整补，重试这块地']];
   }
   if(mode==='retry'){
     t.title='重试 · '+t.title;
     if(t.id==='first8')t.t=185;
   }
 }
 return t;
}
function taskRows(rows){
 if(!rows)return '';
 return '<div class="taskRows">'+rows.map(([who,what,at])=>{
   const content='<b>'+who+'</b><span>'+what+'</span>';
   return at?'<button data-photo="'+at+'" title="查看'+who+'的录像截图">'+content+icon('photo')+'</button>':'<div>'+content+'</div>';
 }).join('')+'</div>';
}
function tip(note){
 if(!note)return '';
 const guess=note.startsWith('【推测】');
 return '<div class="note">'+icon('tip')+'<div><strong>'+(guess?'推测':'提示')+'</strong>'+note.replace('【推测】','')+'</div></div>';
}
function render(){
 phases=guide.phases.slice();
 if(state.choices.afterSleep)phases.splice(-2,2,'睡前挂机','第二天托带');
 steps=route(state.choices);pos=state.id==='end'?steps.length:steps.findIndex(t=>t.id===state.id);task=steps[pos];
 const dayTwo=state.choices.afterSleep&&(!task||task.training);
 $('#dayLabel').textContent=dayTwo?'第二天托带':'首日开荒';
 const held=task?.sleep&&state.choices.resumeTraining?steps.findIndex(t=>t.id===state.choices.resumeTraining.id)-steps.findIndex(t=>t.entry):0;
 const done=pos+held-state.skipped.length,pct=(done?Math.max(1,Math.floor(done*100/steps.length)):0)+'%';
 $('#bar').style.width=pct;$('#percent').textContent=pct;
 $('#chapters').innerHTML=stageList();
 $('#mobile').innerHTML='<span>'+icon('list')+'开荒进度 <b>'+pct+'</b></span><span>'+(task?'阶段 '+(task.phase+1)+' / '+phases.length+' · '+phases[task.phase]:'已到终点')+'</span>';
 const back='<button class="btn" data-do="back" '+(state.history.length?'':'disabled')+'>上一步</button>';
 if(!task&&review===null){
   const night=steps.some(s=>s.training&&state.skipped.includes(s.id))?'托带未完成。':'';
   $('#task').innerHTML='<div class="meta"><b>'+icon('flag')+(dayTwo?' 第二天收尾':' 首日收尾')+'</b><button data-do="directory">查看流程</button></div><div class="mainbody"><h2>'+(state.skipped.length?'已到达指引终点':dayTwo?'第二天托带完成':'首日开荒完成')+'</h2><div class="copy"><p>已确认 '+done+' 个步骤。'+night+(state.skipped.length?'共有 '+state.skipped.length+' 步跳过，可在流程中查看。':'')+'<br>'+(dayTwo?'托带流程已结束。请按当前阵容核对等级、兵力和体力。':guide.end||'睡前再看一眼，确认三、四队正在挂机吃经验。')+'</p></div></div><div class="actions">'+back+'<div class="tools"><button class="btn primary" data-do="second">进入第二日拖带教程</button><button class="btn" data-do="reset">重新开始</button></div></div>';save();return
 }
 const viewing=review!==null;
 const t=viewing?steps[review]:currentView(),phase=steps.filter(x=>x.phase===t.phase),num=phase.indexOf(displayedTask())+1;
 const title='<div class="meta"><div class="row"><b>'+icon('flag')+phases[t.phase]+'</b><span>第 '+num+' / '+phase.length+' 步</span></div><button data-do="phase">'+icon('list')+'步骤清单</button></div>';
 const intro=[t.training||t.sleep?'S17 托带示例':t.footage==='full'?'参考满红中品录像':'',t.rows?'':t.team].filter(Boolean).join('　');
 const copy='<div class="copy">'+(intro?'<div class="knot">'+intro+'</div>':'')+'<h2>'+t.title+'</h2>'+(t.path?'<div class="path">'+icon('pin')+t.path.replaceAll(' / ',' <span>›</span> ')+'</div>':'')+(t.body?'<p>'+t.body+'</p>':'')+taskRows(t.rows)+'</div>';
 const reviewBar=viewing?'<div class="reviewBar"><strong>回看 · 进度不变</strong><button data-do="resume">返回当前进度</button></div>':'';
 const batch=t.batch&&!viewing&&state.mode!=='resumeCheck'?batchControls(t):'';
 const handoff=!viewing&&!t.options&&(pos===steps.length-1||t.id==='midTeams');
 const controls=handoff?'<button class="btn primary" data-do="finishDay">确认并进入第二日拖带教程</button><button class="btn" data-do="next">'+(state.choices.afterSleep?'续做首日托带':'仅完成首日')+'</button>':t.options?t.options.map(([v,l],i)=>'<button class="btn '+(i?'':'primary')+'" data-choice="'+v+'">'+l+'</button>').join(''):'<button class="btn primary" data-do="next">'+icon('check')+(t.ok||'确认完成，下一步')+'</button>';
 const reviewActions='<div class="actions reviewActions"><button class="btn" data-do="restartAt">从这里重做</button><button class="btn primary" data-do="resume">返回当前进度</button></div>';
 const defer=!viewing&&t.training&&!state.choices.afterSleep&&!t.options?.some(([k])=>k==='bed')?'<div class="later"><button data-do="defer">体力不足？留到第二天</button></div>':'';
 const actions='<div class="actions '+(t.options===results?'battle':'')+'">'+back+'<div class="tools">'+controls+'</div></div>';
 $('#task').innerHTML=title+reviewBar+'<div class="mainbody"><div class="grid">'+copy+picture(t.t)+'</div>'+tip(t.note)+batch+defer+'</div>'+(viewing?reviewActions:actions);
 if(!viewing)save();
}
function batchControls(t){
 const {total,unit}=t.batch;
 const tracking=state.exercise==='track';
 const label=unit==='次'?'逐次记录':'逐块记录';
 const text=tracking?'已完成 <b>'+state.count+' / '+total+'</b> '+unit:'整组完成可直接确认';
 const toggle=tracking?'整组确认':label;
 const button=state.mode?'':'<button data-do="track">'+toggle+'</button>';
 return '<div class="counter"><span>'+text+'</span>'+button+'</div>';
}

// Store one snapshot per real change, including waiting, failed attempts and rechecks.
function commit(changes){
 const {history,timers,...prior}=state;
 history.push(prior);
 Object.assign(state,changes);
 update();
}
function move(id,choices=state.choices,skipped=state.skipped){
 commit({id,choices,skipped,mode:'',exercise:'',count:0});
}
function update(view=null){
 review=view;
 panel.close();render();
 const box=$('#task').getBoundingClientRect();
 if(box.top<0||box.bottom>innerHeight)$('#task').scrollIntoView({block:'start'});
}
// Put bedtime before training. A later stop keeps its exact step and counter.
// Before any swaps, always return to the team check after sleep.
function postpone(){
 if(!task?.training||state.choices.afterSleep||review!==null)return;
 const choices={...state.choices,afterSleep:true};
 if(task.entry||task.readiness){
   delete choices.night;delete choices.nightcheck;
 }else{
   choices.resumeTraining={id:task.id,exercise:state.exercise,count:state.count,mode:state.mode};
 }
 move('mid1',choices);
}
function next(choice){
 if(review!==null)return;
 const t=currentView();
 if(t.options&&!t.options.some(([key])=>key===choice))return;
 if(choice==='bed')return postpone();
 if(choice==='pause')return modal('已暂停托带','<p>保留当前步骤。等等级、阵容和体力符合实际情况，再回来继续。</p><button class="btn full" data-do="close">知道了</button>');
 if(state.mode==='resumeCheck'&&choice==='check'){
   const {resumeTraining,...choices}=state.choices;
   return commit({choices,mode:resumeTraining?.mode||''});
 }
 if(task.id==='midTeams'&&state.choices.afterSleep&&state.choices.resumeTraining){
   const stop=state.choices.resumeTraining;
   return commit({...stop,mode:'resumeCheck'});
 }
 if(choice==='check')return commit({mode:''});
 if(choice==='pending'||choice==='hold'||choice==='wait'||choice==='retry'){
   if(state.mode!==choice)commit({mode:choice});
   return;
 }
 if(choice==='lose')return commit({mode:'recover'});
 if(choice==='win'&&task.batch&&state.count+1<task.batch.total)return commit({mode:'',count:state.count+1});
 if(choice==='win'&&task.gate&&!task.gate.advanceOnWin)return commit({mode:'',exercise:'',count:state.count+1});
 if(choice==='practice'&&task.gate.routes)return commit({mode:'choose'});
 if(choice==='practice'||state.mode==='choose')return commit({mode:'',exercise:choice});
 const c=(task.options||task.entry||task.readiness)?{...state.choices,[task.id]:choice}:state.choices;
 const r=route(c),idx=r.findIndex(v=>v.id===task.id);
 move(r[idx+1]?.id||'end',c);
}
function allowedTraining(t){
 if(!t?.training||t.entry)return true;
 return state.choices.night==='yes'&&(t.readiness||state.choices.nightcheck==='ready'||state.choices.resumeTraining);
}
function requestJump(i){
 const target=steps[i];
 if(!target)return;
 if(target.training&&task?.sleep&&state.choices.afterSleep){
   return modal('先确认睡前挂机','<p>完成睡前两步后，指引会停在第二天的核对页。若要改回今晚托带，请用「上一步」撤回延期。</p><button class="btn full" data-do="close">知道了</button>');
 }
 if(target.sleep&&task?.training&&!state.choices.afterSleep)return commands.defer();
 if(i>pos&&target.sleep&&!state.choices.afterSleep){
   return confirmBox('直接安排睡前挂机？','当前未完成的白天步骤会标为跳过。托带保留到第二天，届时重新核对条件。','先去睡前挂机','data-do="skipToBed"');
 }
 if(i>pos&&(!allowedTraining(target)||state.mode==='resumeCheck')){
   return modal('请先核对托带条件','<p>完成当前核对，再继续托带。</p><button class="btn full" data-do="close">知道了</button>');
 }
 if(i>pos&&target.phase!==task.phase){
   return confirmBox('跳到「'+phases[target.phase]+'」？','将跳过 '+(i-pos)+' 步，跳过的步骤不计为完成。可以用「上一步」撤回。','确认跳转','data-confirm-jump="'+i+'"');
 }
 jump(i);
}
function jump(i,restart=false){
 if(!steps[i])return;
 if(i===pos)return update();
 if(i<pos&&!restart)return update(i);
 const prior=steps.slice(0,i),ids=new Set(prior.map(t=>t.id));
 const c=Object.fromEntries(Object.entries(state.choices).filter(([id])=>ids.has(id)));
 if(state.choices.planned&&steps[i].phase>=steps.find(s=>s.id==='idle').phase)c.planned=true;
 if(state.choices.afterSleep&&(steps[i].training||steps[i].sleep)){
   c.afterSleep=true;
   if(state.choices.resumeTraining&&steps[i].sleep){
     c.resumeTraining=state.choices.resumeTraining;
     c.night='yes';c.nightcheck='ready';
   }
 }
 const skipped=[...state.skipped.filter(id=>ids.has(id)),...steps.slice(pos,i).map(t=>t.id)];
 move(steps[i].id,c,[...new Set(skipped)]);
}

function modal(title,body,large=false){
 panel.className=large?'large':'';panel.innerHTML='<div class="head"><strong id="modalTitle">'+title+'</strong><button data-do="close" aria-label="关闭">'+icon('x')+'</button></div>'+(large?body:'<div class="inside">'+body+'</div>');
 if(!panel.open)panel.showModal();panel.scrollTop=0;
}
function chapter(i){
 const restricted=steps.some(t=>t.phase===i&&!allowedTraining(t));
 const arr=steps.filter(t=>t.phase===i&&allowedTraining(t));
 const hint=restricted?'先核对 33 级貂蝉队、二队和体力，再展开托带步骤。':'点旧步骤可回看，进度不变。跳到后面的阶段需确认，跳过的步骤不计为完成。';
 const rows=arr.map((t,j)=>{
   const index=steps.indexOf(t);
   const status=state.skipped.includes(t.id)?'跳':index<pos?'✓':j+1;
   return '<button class="line '+(displayedTask()===t?'current':'')+'" data-jump="'+index+'"><b>'+status+'</b>'+t.title+'</button>';
 });
 modal(phases[i]+' · 步骤清单','<p>'+hint+'</p>'+rows.join('')+'<button class="btn full" data-do="directory">全部阶段</button>');
 panel.querySelector('.current')?.scrollIntoView({block:'nearest'});
}
function confirmBox(title,copy,label,attrs){modal(title,'<p>'+copy+'</p><div class="foot"><button class="btn" data-do="close">取消</button><button class="btn primary" '+attrs+'>'+label+'</button></div>')}
const publicUrl='https://cannywan794-hash.github.io/nanhua-s19/';
let offlineUrl;
function sharePanel(){
 const shareImage=offlineMode?offlineAsset('share'):'img/share-card.jpg';
 modal("分享开荒指引",'<div class="sharebox"><a class="saveCard" download="2A北境-S19开荒指引.jpg"><img width="1080" height="1350" src="'+shareImage+'" alt="2A北境 S19 开荒指引分享卡，扫码打开首页">保存分享图</a><p>也可长按图片保存。扫码进入首页，进度保存在各自设备。</p><input readonly aria-label="分享链接" value="'+publicUrl+'"><div class="foot"><button class="btn primary" data-do="copy">复制链接</button>'+(navigator.share?'<button class="btn" data-do="native">系统分享</button>':'')+'</div></div><details><summary>转发离线文件</summary><p>保存后把 HTML 文件发给朋友，用浏览器打开。聊天软件内的预览可能无法操作。</p><a class="btn primary download" download="2A北境-S19开荒指引.html">保存单文件版</a></details>');
 const card=panel.querySelector('.saveCard');
 card.href=card.querySelector('img').src;
 const link=panel.querySelector('.download');
 if(!offlineMode){link.href='offline.html?v=9';return}
 link.href=offlineUrl||'#';
 link.onclick=()=>{
   if(!offlineUrl)offlineUrl=URL.createObjectURL(standaloneBlob());
   link.href=offlineUrl;
 };
}
async function copyLink(){
 const btn=panel.querySelector('[data-do=copy]');
 try{await navigator.clipboard.writeText(publicUrl);btn.textContent='已复制链接'}catch{
 const input=panel.querySelector('input');input.focus();input.select();btn.textContent=document.execCommand('copy')?'已复制链接':'请手动复制';
 }
}
function buildIndex(){
 const t=displayedTask();
 if(t?.training)return guide.nightBuild+(steps.indexOf(t)>=steps.findIndex(s=>s.id==='build9')?1:0);
 if(t?.buildIndex!==undefined)return t.buildIndex;
 if(version==='full'&&t?.phase===4)return 3;
 if(t?.id==='first8'&&review===null&&state.mode==='recover')return 5;
 return Math.max(0,builds.findLastIndex(b=>b[0]<=(t?.t??Infinity)));
}
function timeTable(){
 const complete=id=>steps.slice(0,pos).some(s=>s.id===id)&&!state.skipped.includes(id);
 const auto=guide.timeIds?guide.timeIds.map(complete):[false,complete('idle'),complete('nightcheck'),complete('midTeams')];
 const schedule=timers.map((_,i)=>i);
 if(state.choices.afterSleep)schedule.push(schedule.splice(-2,1)[0]);
 const rows=schedule.map(i=>{
   const [when,title,desc]=timers[i];
   const time=when==='当晚或第二天'&&state.choices.afterSleep?'第二天':when;
   const checked=auto[i]||state.timers[i];
   return '<label><input type="checkbox" data-time="'+i+'" '+(checked?'checked ':'')+(auto[i]?'disabled':'')+'><div><strong>'+time+' · '+title+'</strong><small>'+desc+(auto[i]?'（主线已确认）':'')+'</small></div></label>';
 });
 modal(version==='low'?'首日时间表':'首日与次日安排','<p>'+(version==='low'?'按录像中的等级节点核对。':'开九后安排二队挂机。条件不足时可把托带留到第二天。')+'主线已确认的事项自动勾选，其余可手动记录。</p>'+rows.join(''));
}
const commands={
 second:openSecond,
 finishDay:()=>{next();openSecond()},
 resume:()=>update(),
 defer:()=>confirmBox('把托带留到第二天？','先安排睡前挂机。下次打开本路线时，会保留已完成的托带步骤，重新核对条件。','先去睡前挂机','data-do="deferConfirmed"'),
 deferConfirmed:postpone,
 skipToBed:()=>{
   const n=steps.findIndex(t=>t.entry);
   const skipped=steps.slice(pos,n).map(t=>t.id);
   move('mid1',{...state.choices,afterSleep:true},[...new Set([...state.skipped,...skipped])]);
 },
 restartAt:()=>confirmBox('从这一步重新开始？','当前查看的步骤及后续进度、路线选择将重新确认。手动勾选的时间表会保留，可用「上一步」撤回。','确认重做','data-do="restartConfirmed"'),
 restartConfirmed:()=>jump(review,true),
 track:()=>commit({exercise:state.exercise==='track'?'':'track'}),
 share:sharePanel,copy:copyLink,native:async()=>{try{await navigator.share({title:document.title,url:publicUrl})}catch(e){if(e.name!=='AbortError')copyLink()}},

 next:()=>next(),back:()=>{if(state.history.length){Object.assign(state,state.history.pop());update()}},
 close:()=>panel.close(),
 prep:()=>modal('准备清单','<p>按阶段准备，开局只需看第一项。</p>'+(guide.prep||[
 ['落地','探龙针、赛季商店物资、紫色破虏马。记下烤鸡倒计时。'],
 ['低级地轮换','桃园用刘备、关羽、张飞。另一队用貂蝉、祝融夫人、孟获。备好恩威并行、十面埋伏、战八方。'],
 ['开五与置换','南华老仙、董卓、袁绍，另备两名不同的 5 级蓝将。核对金城汤池、胜敌益强、折冲御侮。'],
 ['20 级以后','横征暴敛、蹈锋饮血、锐不可当。25 级核对韬略。'],
 ['夜间托带 · S17','已有 33 级貂蝉、孟获、祝融。5 级钟繇、臧霸、曹真暂存等级，另留曹洪、郭淮。核对空城计、步步为营。'],
 ['睡前','准备三、四队要挂机练级的武将。']
 ]).map(([name,body])=>'<h3>'+name+'</h3><p>'+body+'</p>').join('')),
 phase:()=>chapter(displayedTask().phase),directory:()=>modal('开荒进度',stageList()),
 builds:()=>modal('战法速查','<p>'+(displayedTask()?.training?'S17 托带示例使用貂蝉、孟获和祝融。请核对当前等级和战法。':displayedTask()?.team==='左田宁'?'左田宁仅有战报对比，以下是南华蛮路线的配置。':'数字为录像中的战法等级。孟获加统率，祝融加武力，南华加智力。')+'</p>'+builds.map(([t,n,...list],i)=>'<details '+(i===buildIndex()?'open':'')+'><summary>'+n+'</summary>'+skillList(list)+picture(t,i>=guide.nightBuild?'full':version)+'</details>').join('')),
 timers:timeTable,
 exitScreen:()=>{panel.close();if(document.fullscreenElement)document.exitFullscreen()},
 settings:()=>modal('更多设置',(document.fullscreenElement?'<button class="line" data-do="exitScreen">退出全屏</button>':'')+'<button class="line" data-do="directory">'+icon('list')+'全部阶段与步骤</button><button class="line" data-do="help">'+icon('help')+'使用说明与视频来源</button><button class="line" data-do="reset">重新开始</button>'),
 reset:()=>confirmBox('重新开始？','将清空这台设备上「'+guide.level+'」的步骤、计数和时间表记录。','清空进度','data-do="clear"'),
 clear:()=>{state=fresh();update()},

 help:()=>modal('使用说明','<h3>每次只操作当前一步</h3><p>在游戏里完成后再确认。应用不会读取游戏状态或代你操作。同一组加点、战法或打地全部完成后确认一次。开五等连续任务也可选「逐块记录」，中途整补保留计数。已完成的部分无需重做。单块地按最终结果反馈，只有「已拿下」才计入进度。补经验后再确认等级。点图可放大。</p><h3>进度与回退</h3><p>百分比按当前路线已确认的步骤计算，跳过的步骤不计。同阶段内可以直接跳步，跳到后面的阶段需先确认。回看旧步骤不会改变进度，只有选「从这里重做」并确认后才会回退。「上一步」可撤回跳转或确认。点左上角「切换红度」回到首页，三种红度各自保存。浏览器本地保存，网页版和离线版各自记录。</p>'+(version==='low'?'':'<h3>托带可以延期</h3><p>首晚条件不足时，选「留到第二天」，确认睡前挂机后先休息。第二天用同一设备、同一浏览器打开原路线，按当时的阵容、体力和置换预览继续。第二天续做是补充安排，录像只演示 S17 当晚的托带。</p>')+'<h3>适用范围</h3><p>'+(guide.source||'取自谋圣卧龙《三谋S19先锋服满红中品开荒盛宴来了，南华蛮暴力开荒！》 BV13TSYzHE16。配图时间取自原片，点击可看大图。04:23 起托带为 S17 示例。游戏版本、红度、体力和守军不同都会影响结果。</p><p>标注「推测」的内容为补充建议。南华转貂蝉的衔接待实测。')+'购买、重置和置换以游戏内预览为准。</p>')
};
document.addEventListener('click',e=>{
 const button=e.target.closest('button');if(!button||button.disabled)return;
 const d=button.dataset;
 if(button.closest('.actions')&&e.detail>1)return;
 if(d.do)commands[d.do]();
 else if(d.choice)next(d.choice);
 else if(d.confirmJump!==undefined)jump(+d.confirmJump);
 else if(d.phase!==undefined)requestJump(steps.findIndex(t=>t.phase===+d.phase));
 else if(d.jump!==undefined)requestJump(+d.jump);
 else if(d.photo){
 const viewer=document.createElement('dialog');viewer.className='large';viewer.innerHTML='<div class="head"><strong>原视频 · '+time(+d.photo)+'</strong><button aria-label="关闭大图">'+icon('x')+'</button></div><img alt="游戏画面" src="'+photo(d.photo,d.source||displayedTask()?.footage||version)+'">';
 document.body.append(viewer);viewer.addEventListener('close',()=>viewer.remove());viewer.onclick=()=>viewer.close();viewer.showModal();
 }

});
panel.addEventListener('change',e=>{if(e.target.dataset.time){state.timers[e.target.dataset.time]=e.target.checked;save()}});
panel.addEventListener('click',e=>{
 if(e.target!==panel)return;
 const {left,right,top,bottom}=panel.getBoundingClientRect();
 if(e.clientX<left||e.clientX>right||e.clientY<top||e.clientY>bottom)panel.close();
});
const fullscreen=$('.fullscreen'),exitScreen=$('.exitScreen');
if(document.fullscreenEnabled&&document.documentElement.requestFullscreen){
 fullscreen.hidden=false;
 exitScreen.onclick=fullscreen.onclick=async()=>{
   try{
     if(document.fullscreenElement)await document.exitFullscreen();
     else await document.documentElement.requestFullscreen();
   }catch{fullscreen.hidden=true}
 };
 document.addEventListener('fullscreenchange',()=>{
   const active=!!document.fullscreenElement;
   exitScreen.hidden=!active;
   fullscreen.title=active?'退出全屏':'进入全屏';
   fullscreen.setAttribute('aria-label',fullscreen.title);
   fullscreen.innerHTML=active?icon('x'):icon('expand');
 });
}
window.addEventListener('hashchange',openGuide);
openGuide();
