const $=s=>document.querySelector(s),panel=$('#panel');
const key='beijing.s19.lesson123.v1',strengthKey=key+'.strength';
const home='https://cannywan794-hash.github.io/nanhua-s19/',shareURL=home+'day2/';
const sourceURL='https://www.bilibili.com/video/BV1aXSxziEwM/';
const frame=t=>'shots/'+t+'.webp';
const stamp=t=>[Math.floor(t/60),t%60].map(n=>String(n).padStart(2,'0')).join(':');
const start=()=>({id:'intro',morning:'rush',mode:'abc',done:[],wins:{},status:'',history:[]});
let state=start(),view=null,steps,task,saved=true;
try{
 const prev=JSON.parse(localStorage.getItem(key));
 if(prev&&Array.isArray(prev.history)&&options.some(([m])=>m===prev.mode)&&(prev.id==='end'||lesson(prev.mode,prev).some(t=>t.id===prev.id)))state=prev;
}catch{saved=false}
function save(){
 try{localStorage.setItem(key,JSON.stringify(state));saved=true}catch{saved=false}
 $('#save').innerHTML=icon('saved')+(saved?'进度已存本机':'暂时无法保存');
}
function change(patch){
 const {history,...before}=state;
 state={...before,status:'',...patch,history:[...history.slice(-159),before]};
 update();
}
function update(){
 panel.close();view=null;render();
 const target=$('#task'),r=target.getBoundingClientRect();
 if(r.top<0||r.bottom>innerHeight)target.scrollIntoView({block:'start'});
}
const button=(a,label,main=false)=>'<button class="btn'+(main?' primary':'')+'" data-act="'+a+'">'+label+'</button>';
function picture(t){
 return '<button class="shot" data-img="'+t+'" aria-label="放大视频截图 '+stamp(t)+'"><img src="'+frame(t)+'" alt="小仔哥321 录像 '+stamp(t)+'"><span>'+icon('photo')+'视频截图 · '+stamp(t)+'</span><i>'+icon('expand')+'</i></button>';
}
function table(rows=[]){
 return '<div class="taskRows">'+rows.map(([who,what,t])=>{
   const body='<b>'+who+'</b><span>'+what+'</span>';
   return t?'<button data-img="'+t+'">'+body+icon('photo')+'</button>':'<div>'+body+'</div>';
 }).join('')+'</div>';
}
function directories(){
 return [...new Set(steps.map(s=>s.group))].map((group,i)=>{
   const items=steps.filter(s=>s.group===group);
   const complete=items.every(s=>state.done.includes(s.id)),active=task?.group===group;
   const to=items.find(t=>t.id===state.id)||items.find(t=>!state.done.includes(t.id))||items[0];
   return '<button class="stage '+(active?'active':complete?'past':'')+'" data-go="'+to.id+'"><span>'+(complete?icon('check'):i+1)+'</span>'+group+'<small>'+(active?(view?'回看':'进行中'):'')+'</small></button>';
 }).join('');
}
function show(title,content){
 panel.className='';panel.innerHTML='<div class="head"><strong id="dialog-title">'+title+'</strong><button aria-label="关闭" data-act="close">'+icon('x')+'</button></div><div class="inside">'+content+'</div>';
 if(!panel.open)panel.showModal();panel.scrollTop=0;
}
function confirmAction(title,detail,action,label){
 show(title,'<p>'+detail+'</p><div class="foot">'+button('close','取消')+button(action,label,true)+'</div>');
}
// Labels and state changes stay together so Back restores the whole choice.
const choices={
 intro:[['从早上 7 点开始',{morning:'rush',stopEarly:false,harvest:'both'}],['直接看拖带',{morning:'skip'}]],
 land:[['34 级左右，冲十二',{morning:'rush',stopEarly:false}],['先留药练级',{morning:'steady',stopEarly:false}],['只屯十',{morning:'ten'}]],
 twelve:[['两块及以上',{harvest:'both'}],['一块',{harvest:'one'}],['没拿下',{harvest:'none'}]],
 stone:[['能到，提前升 10 级',{stone:'upgrade'}],['没把握，先不升',{stone:'defer'}]]
};
function controls(t){
 if(view)return button('resume','返回当前进度',true)+button('redo','从这里重做');
 if(t.select)return choices[t.select].map(([label],i)=>button('select-'+i,label,!i)).join('');
 if(t.choose)return options.map(([k,label],i)=>button('pick-'+k,label,!i)).join('');
 if(state.status==='wait')return button('recheck','重新核对',true)+(t.canStop?button('stopEarly','不冲十二，按现有地屯田'):'');
 if(t.checkFive)return button('checkFive','左侧三人都是 5 级',true)+button('wait','有人等级不符');
 if(t.fight){
   if(state.status==='recover')return button('recheck','已整补，重新出征',true)+button('leave','本组停手');
   if(state.status==='win')return button('next','结束本组',true)+button('recheck','体力够，再打一块');
   return button('win','已拿下',true)+button('fighting','还在打')+button('lost','没拿下');
 }
 if(t.swap)return button('next','已置换并核对',true)+button('wait','预览不符');
 return button('next',t.ok||'已完成，下一步',true)+(t.ready?button('wait','暂未满足'):'');
}
function render(){
 steps=lesson(state.mode,state);task=steps.find(t=>t.id===(view||state.id));
 const pct=Math.floor(100*state.done.length/steps.length)+'%';
 $('#percent').textContent=pct;$('#bar').style.width=pct;
 $('#chapters').innerHTML=directories();
 $('#mobile').innerHTML='<span>'+icon('list')+' 教学进度 '+pct+'</span><span>'+(task?.group||'本轮结束')+'</span>';
 const back=task?.id==='intro'&&!state.history.length?'':'<button class="btn" data-act="back" '+(!state.history.length?'disabled':'')+'>上一步</button>';
 const meta='<div class="meta"><div class="row"><b>'+icon('flag')+(task?.group||'本轮结束')+'</b><span>第 '+(task?steps.indexOf(task)+1:steps.length)+' / '+steps.length+' 步</span></div><button aria-label="步骤清单" data-act="list">'+icon('list')+'步骤清单</button></div>';
 if(!task){
   const missed=steps.filter(t=>!state.done.includes(t.id));
   const wins=Object.values(state.wins).reduce((a,b)=>a+b,0);
   $('#task').innerHTML=meta+'<div class="mainbody copy"><h2>'+(missed.length?'本轮已收尾':'本轮教学完成')+'</h2><p>已确认 '+state.done.length+' 步。'+(state.mode==='solo'?'':('共记录拿下 '+wins+' 块九级地。'))+(missed.length?'另有 '+missed.length+' 步未确认，可以回看清单。':'')+'</p></div><div class="actions">'+back+'<div class="tools">'+button('reset','开始新一轮',true)+button('home','返回首页')+'</div></div>';save();return;
 }
 const t=task,status=view?'':state.status;
 const notice=({wait:t.wait||'先取消置换。核对等级、体力和置换消耗，确认无误再继续。',recover:'先回城补兵、核对战损和守军。若已不够再打，可选择本组停手。',fighting:'等待全部守军结算，暂不计入战果。',win:'已计入本组。核对最低体力、补给和兵力后再决定是否继续。'})[status]||t.note;
 const refs=t.refs?'<div class="refs">'+t.refs.map(([label,n])=>'<button data-img="'+n+'">'+icon('photo')+label+'</button>').join('')+'</div>':'';
 const summary=t.fight?'<div class="tally">本组已拿下 '+(state.wins[t.id]||0)+' 块</div>':'';
 const headers={'第二日准备':'小仔哥321 · 雁形阵诸葛蛮','早上 7 点':'第二日 · 城务','开地与屯田':{rush:'冲十二',steady:'留药练级',ten:'只屯十'}[state.morning||'rush'],'下午建筑':'第二日 · 建筑与职业','选择打法':'诸葛蛮 · 雁形阵','第三组 · 123':'按前两组推演 · 参考配图'};
 const intro=headers[t.group]||options.find(o=>o[0]===state.mode)[1];
 const review=view?'<div class="reviewBar"><strong>回看 · 进度不变</strong><button data-act="resume">返回当前进度</button></div>':'';
 const desc='<div class="copy"><div class="knot">'+intro+'</div><h2>'+t.title+'</h2><p>'+t.body+'</p>'+(t.rows?table(t.rows):'')+(t.calc?'<button class="inlineCalc" data-act="calc">'+icon('list')+'输入体力，计算搭配</button>':'')+summary+'</div>';
 const battle=t.fight&&!view&&(!status||status==='fighting');
 $('#task').innerHTML=meta+review+'<div class="mainbody"><div class="grid">'+desc+'<div>'+picture(t.t)+refs+'</div></div>'+(notice?'<div class="note">'+icon('tip')+'<div>'+notice+'</div></div>':'')+'</div><div class="actions '+(battle?'battle':'')+'">'+(view?'':back)+'<div class="tools">'+controls(t)+'</div></div>';
 if(!view)save();
}
function advance(patch={}){
 const next={...state,...patch};
 const route=lesson(next.mode,next),i=route.findIndex(s=>s.id===state.id);
 if(i<0)return;
 change({...patch,id:route[i+1]?.id||'end',done:[...new Set([...state.done,state.id])]});
}
function go(id){
 const index=steps.findIndex(s=>s.id===id),pos=steps.findIndex(s=>s.id===state.id);
 if(index<0)return;
 if(id===state.id)return update();
 if(state.id==='end'||index<pos){panel.close();view=id;render();return}
 confirmAction('前往「'+steps[index].title+'」？','中间未确认的步骤不会计为完成。'+(index>steps.findIndex(t=>t.id==='start')&&pos<=steps.findIndex(t=>t.id==='start')&&steps[index].group!=='下午建筑'?'将按当前默认的轮换方案展示。':'')+(steps[index].id.match(/^(supply|fight)/)?'出征前请先确认应用时左侧三人原等级均为 5 级，且已完成整备。':''),'go-'+id,'确认前往');
}
function jump(id){
 const before=steps.slice(0,steps.findIndex(s=>s.id===id)).map(t=>t.id);
 // A redo invalidates decisions made at or after the destination.
 const reset={};
 if(!before.includes('gold'))reset.stopEarly=false;
 if(!before.includes('twelve'))reset.harvest='both';
 if(!before.includes('stone'))reset.stone=undefined;
 change({...reset,id,done:state.done.filter(k=>before.includes(k)),wins:Object.fromEntries(Object.entries(state.wins).filter(([k])=>before.includes(k)))});
}
function list(){
 show('步骤清单',steps.map((s,i)=>'<button class="line '+(s===task?'current':'')+'" data-go="'+s.id+'"><b>'+(state.done.includes(s.id)?'✓':i+1)+'</b>'+s.title+'</button>').join(''));
 panel.querySelector('.current')?.scrollIntoView({block:'nearest'});
}
// Each outing uses one member of each group. Allocate to the highest
// remaining stamina first, then pair the longest runs to reduce swaps.
function plan(values){
 const teams=[0,1,2].map(g=>values.slice(3*g,3*g+3).map((value,i)=>({name:'ABC'[g]+(i+1),value,count:0})));
 const total=Math.min(...teams.map(m=>m.reduce((s,v)=>s+Math.floor(v.value/20),0)));
 for(const members of teams){
   for(let k=0;k<total;k++){
     const pick=members.reduce((a,b)=>a.value>b.value||(a.value===b.value&&a.count<=b.count)?a:b);
     pick.value-=20;pick.count++;
   }
 }
 const slots=teams.map(m=>m.slice().sort((a,b)=>b.count-a.count).flatMap(v=>Array(v.count).fill(v.name)));
 const groups=[];
 for(let k=0;k<total;k++){
   const name=slots.map(s=>s[k]).join(' + ');
   if(groups.at(-1)?.name===name)groups.at(-1).count++;else groups.push({name,count:1});
 }
 return {total,groups,teams};
}
function calculate(){
 const fields=[...panel.querySelectorAll('.numbers input')];
 const values=fields.map(i=>i.value.trim()===''?NaN:Number(i.value));
 const output=$('#answer');
 if(values.some(v=>!Number.isInteger(v)||v<0||v>200)){output.textContent='填入三队共九个 0 至 200 的整数，按队内顺序记录。';return}
 const {teams,total,groups}=plan(values);
 // For fixed groups, pair the strongest remaining members at each rank.
 // For every threshold k, this maximises the number of trios with >=k outings.
 const ranked=teams.map(team=>team.map(v=>({name:v.name,available:Math.floor(v.value/20)+v.count})).sort((a,b)=>b.available-a.available));
 const fixed=[0,1,2].map(i=>{
   const trio=ranked.map(team=>team[i]);
   return {name:trio.map(v=>v.name).join(' + '),count:Math.min(...trio.map(v=>v.available))};
 });
 const fixedTotal=fixed.reduce((sum,t)=>sum+t.count,0);
 const longRun=new Set(groups.flatMap(g=>g.name.split(' + '))).size<groups.length*3;
 const fixedRows=longRun?'<details><summary>固定三组，最多 '+fixedTotal+' 次</summary>'+fixed.map(g=>'<div><b>'+g.name+'</b><span>'+(g.count?'打 '+g.count+' 次':'等恢复')+'</span></div>').join('')+'</details>':'';

 output.innerHTML='<strong>'+(total?'按当前体力最多出征 '+total+' 次':'有一队无人够 20 体力，先等恢复')+'</strong>'+(longRun?'<small>以下方案需要重新拼队，同一位置会再次上阵。若只按教程换三组，展开下方固定搭配。</small>':'')+groups.map(g=>'<div><b>'+g.name+'</b><span>打 '+g.count+' 次</span></div>').join('')+fixedRows+'<small>按最多次数出征后，原顺序剩余体力<br>'+teams.map((team,i)=>'ABC'[i]+' 队　'+team.map(v=>v.value).join(' / ')).join('<br>')+'</small>';
}
function inputChanged(){
 try{localStorage.setItem(strengthKey,JSON.stringify([...panel.querySelectorAll('.numbers input')].map(i=>i.value)))}catch{}
 calculate();
}
function fill(values){
 panel.querySelectorAll('.numbers input').forEach((el,i)=>el.value=values[i]??'');
 inputChanged();
}
function calculator(){
 let stored=[];
 try{stored=JSON.parse(localStorage.getItem(strengthKey))||[]}catch{}
 show('123 · 体力配平','<div class="scalc">A、B、C 对应一、二、三队。按游戏中从左到右的顺序填入当前体力，每次各用一人。<div class="numbers"><span></span><span>位置 1</span><span>位置 2</span><span>位置 3</span>'+['A','B','C'].map(g=>'<b>'+g+' 队</b>'+[1,2,3].map(i=>'<input aria-label="'+g+i+' 体力" type="number" inputmode="numeric" min="0" max="200" placeholder="'+g+i+'">').join('')).join('')+'</div><div class="calcHead"><button data-act="example">填入视频示例</button><button data-act="empty">清空输入</button></div><div class="plan" aria-live="polite" id="answer"></div>按每人每次 20 体力，优先用足次数，再尽量平衡各队余量。每次置换可能改变体力，先按预览更新再算。未计恢复和战损，结果仅用于 123。<div class="refs">'+staminaRefs.map(([label,t])=>'<button data-img="'+t+'">'+label+' · '+stamp(t)+'</button>').join('')+'</div></div>');
 fill(Array.isArray(stored)?stored:[]);
}
// In the single-file guide the parent owns fullscreen. Never inspect a third-party embed.
const screenDoc=location.href==='about:srcdoc'&&window.parent!==window?parent.document:document;
const exitScreen=$('#exitScreen');
function syncScreen(){exitScreen.hidden=!screenDoc.fullscreenElement}
screenDoc.addEventListener('fullscreenchange',syncScreen);
window.addEventListener('pagehide',()=>screenDoc.removeEventListener('fullscreenchange',syncScreen),{once:true});
exitScreen.onclick=async()=>{
 if(screenDoc.fullscreenElement)await screenDoc.exitFullscreen();
};
syncScreen();
function homePage(){
 if(window.parent!==window&&location.href==='about:srcdoc'){parent.postMessage('s19-day2-home','*');return}
 location.href=location.protocol==='file:'?home:'../';
}
const commands={
 stopEarly:()=>advance({stopEarly:true}),
 checkFive:()=>confirmAction('核对等级去向，再点「应用」','确认目标是部队一，三人接收的等级、体力和战法都与预览一致，再在游戏里点「应用」。若提示操作太频繁，等 1 秒，确认尚未生效再重试。','applied','已应用并核对'),
 applied:()=>{if(task.checkFive&&!state.status)advance()},
 next:()=>{if(!task.checkFive)advance(task.id==='gold'?{stopEarly:false}:{})},recheck:()=>change({}),wait:()=>change({status:'wait'}),lost:()=>change({status:'recover'}),
 win:()=>change({status:'win',wins:{...state.wins,[task.id]:(state.wins[task.id]||0)+1}}),
 fighting:()=>{if(state.status!=='fighting')change({status:'fighting'})},
 leave:()=>confirmAction('结束本组出征？','本次未拿下的地不会记入战果。','next','确认停手'),
 back:()=>{if(state.history.length){const history=state.history.slice();state={...history.pop(),history};update()}},
 close:()=>panel.close(),home:homePage,resume:update,list,directory:()=>show('教学进度',directories()),
 redo:()=>confirmAction('从这里重做？','从这一步起重新记录，之前的确认保留。','go-'+view,'确认重做'),
 reset:()=>confirmAction('重新开始第二日教程？','只清空本教程进度和战果，保留体力输入。','clear','重新开始'),
 clear:()=>{state=start();update()},
 calc:calculator,empty:()=>fill([]),example:()=>fill(staminaExample.flatMap(team=>team.values)),
 skills:()=>show('诸葛蛮 · 雁形阵','<p>首日南华蛮或貂蝉蛮转队前，先核对雁形阵、武将和战法。开十一时 SP 诸葛亮临时改带《保境安民》，开十二换回《空城计》。一键应用前确认左侧三名主将原等级均为 5 级。</p>'+table(formations)+picture(495)),
 source:()=>show('视频来源','<h3>小仔哥321 · S19</h3><p><a target="_blank" rel="noopener noreferrer" href="'+sourceURL+'">S19开荒第二天必看技巧，一拖二保姆级教学！</a></p><p>00:07 早间任务，00:39 开地与屯田，04:57 分队，07:34 置换，09:21 体力配平，10:19 下午建筑。截图时间对应原片。</p><p>第三组按前两组的操作推演。体力工具是辅助计算，以游戏预览为准。教学进度只保存在本机。</p>'),
 share:()=>{
 show('分享教程','<div class="sharebox"><a class="saveCard" download="2A北境-S19开荒指引.jpg"><img width="1080" height="1350" src="share-card.jpg" alt="2A北境 S19 开荒指引分享卡，扫码打开首页">保存分享图</a><p>扫码后选第四项「第二日拖带教程」。下方链接可直达教程。</p><input readonly aria-label="教程链接" value="'+shareURL+'"><button class="btn primary" style="margin-top:12px" data-act="copy">复制直达链接</button></div>');
 const card=panel.querySelector('.saveCard');
 card.href=card.querySelector('img').src;
 },
 copy:async()=>{const btn=$('[data-act=copy]');try{await navigator.clipboard.writeText(shareURL);btn.textContent='已复制'}catch{$('.sharebox input').select();btn.textContent=document.execCommand('copy')?'已复制':'请长按复制'}}
};
function zoom(t){
 const dlg=document.createElement('dialog');dlg.className='large';
 dlg.innerHTML='<div class="head"><strong>实战截图 · '+stamp(+t)+'</strong><button aria-label="关闭大图">'+icon('x')+'</button></div><img src="'+frame(t)+'" alt="原片 '+stamp(+t)+'">';
 document.body.append(dlg);dlg.addEventListener('close',()=>dlg.remove());dlg.onclick=()=>dlg.close();dlg.showModal();
}
$('#home').onclick=e=>{e.preventDefault();homePage()};
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||b.disabled)return;
 const {go:id,img,act}=b.dataset;
 if(img)return zoom(img);
 if(id)return go(id);
 if(!act||b.closest('.actions')&&e.detail>1)return;
 if(act.startsWith('select-'))return advance(choices[task.select][Number(act.slice(7))][1]);
 if(act.startsWith('pick-'))return advance({mode:act.slice(5)});
 if(act.startsWith('go-'))return jump(act.slice(3));
 commands[act]?.();
});
panel.addEventListener('input',e=>{if(e.target.closest('.numbers'))inputChanged()});
panel.addEventListener('click',e=>{
 if(e.target!==panel)return;
 const r=panel.getBoundingClientRect();
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)panel.close();
});
render();
