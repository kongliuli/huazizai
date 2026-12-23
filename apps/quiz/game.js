'use strict';
(() => {
  const root = document.querySelector('#play');
  const leave = document.querySelector('#leave');
  let leaveOpener = null;
  const stages = ['home','setup','answer','handoff','guess','sealed','result'];
  const lines = [
    '下次放假，你会想把哪件小事交给对方安排？',
    '哪一次很小的举动，让你感觉自己被认真对待？',
    '如果这件事在今天发生，你最希望对方怎么回应？',
    '想一想上次一起吃饭，当时谁先改变了主意？',
    '下次出门，你最想保留哪个小习惯？',
    '聊一件花得不多、却到现在还记得的东西。',
    '最近一件做完觉得很痛快的事是什么？',
    '在什么样的场合里，你会忽然变得健谈？',
    '哪一个容易忽略的小细节，其实对你很重要？',
    '这个答案有没有藏着一个想试很久的愿望？'
  ];
  const choices = ['A','B','C','D'];
  const smart = [[0,3],[0,4,5],[1,2,8],[3,7,9],[10,12],[11,13],[10,11,12]];
  const examples = [[0,0,2],[3,0,1],[4,0,3],[7,0,0],[9,1,1]];
  const photo = (caption='')=>`<figure class="cups"><img alt="桌上两杯咖啡，细细的红线将两只杯子相连" src="./cups.jpg" width="900" height="672">${caption?'<figcaption class="caption">'+caption+'</figcaption>':''}</figure>`;
  const escape = s=>String(s).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  const primary = (label,doWhat,disabled=false)=>`<button class="main" data-do="${doWhat}" ${disabled?'disabled':''}>${label}</button>`;
  const secondary = (label,doWhat,disabled=false)=>`<button class="ghost" data-do="${doWhat}" ${disabled?'disabled':''}>${label}</button>`;
  const shuffle = a=>{
    const pool=a.slice();
    for(let i=pool.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [pool[i],pool[j]]=[pool[j],pool[i]];
    }
    return pool;
  };
  function reset(){
    return {step:'home', sample:false, themes:[0,3], count:5, queue:[], pos:0, first:[], second:[], filter:'all'};
  }
  let game=reset();
  function round(){
    const pools=game.themes.map(id=>shuffle(topics[id].questions.map((_,i)=>[id,i])));
    const order=shuffle(pools);
    game.queue=shuffle(Array.from({length:game.count},(_,i)=>order[i%order.length].pop()));
    game.first=[];game.second=[];game.filter='all';game.sample=false;game.pos=0;
    move('answer');
  }
  function trial(){
    game={...reset(),sample:true,queue:examples.map(([t,q])=>[t,q]),first:examples.map(e=>e[2])};
    move('guess');
  }
  function home(){
    return `<section class="intro">${photo('一部手机 · 两人轮流')}
      <div><h1>我出题，<em>你猜我。</em></h1>
      <p>如果周六不用早起，我会赖床，还是去买一杯咖啡？先选好自己的答案，再把手机交给身边的人。</p>
      <div class="split">${primary('一起出题','setup')}${secondary('先试猜 5 题','trial')}</div></div></section>
      <section class="strip" aria-label="玩法">
        <article><i>01</i><div><b>选话题</b><small>14 个主题任选</small></div></article>
        <article><i>02</i><div><b>我先答</b><small>答完遮住选择</small></div></article>
        <article><i>03</i><div><b>你来猜</b><small>一起翻看答案</small></div></article>
      </section>
      <details class="about"><summary>有哪些题？两个人怎么玩？</summary>
      <div class="questions-list">${topics.map(t=>'<span>'+t.name+'</span>').join('')}</div>
      <p>一共 168 道日常情境题。两人轮流使用同一台设备，选两到三个主题，答 5、10 或 15 题。猜完后双方都能看到逐题选择，开始前先征得对方同意。</p>
      <p>一个人也能先猜虚构朋友“小舟”的五道示例题。这里没有标准答案，猜中几道只代表这一局。</p></details>
      <p class="privacy">本页不收集姓名。刷新或结束本局后，选择会清空。</p>`;
  }
  function setup(){
    const n=game.themes.length;
    return `<section class="narrow">
      <small class="stage-note">第一位 · 出题人</small><h1>先挑几件想聊的事</h1>
      <p>选 2 至 3 个主题，一局会均匀抽题。轮到你作答时还可以换掉不想答的题。</p>
      <div class="fast">${smart.map((_,i)=>`<button data-do="preset" data-i="${i}">${['平常的一天','旅行出发前','恋爱日常','老友饭局','带耳机散步','在家做点东西','城市灵感日'][i]}</button>`).join('')}</div>
      <div class="legend"><h2>选话题</h2><small aria-live="polite">已选 ${n} / 3</small></div>
      <div class="picks">${topics.map((t,i)=>`<button class="topic" data-do="topic" data-i="${i}" aria-pressed="${game.themes.includes(i)}" ${n===3&&!game.themes.includes(i)?'disabled':''}>${t.name}<i aria-hidden="true">${game.themes.includes(i)?'✓':''}</i></button>`).join('')}</div>
      <div class="legend"><h2>这局玩几题？</h2><span class="label">两个人各答一次</span></div>
      <div class="amount">${[5,10,15].map(k=>`<button aria-pressed="${k===game.count}" data-do="count" data-i="${k}">${k} 题</button>`).join('')}</div>
      <div class="setup-actions">${primary(n<2?'至少选两个主题':'我先答 '+game.count+' 题','start',n<2)}
      <p class="center">猜完会向双方展示每道题的答案，请先确认彼此愿意。</p></div>
    </section>`;
  }
  function question(){
    const self=game.step==='answer',i=game.pos;
    const answers=self?game.first:game.second;
    const [t,q]=game.queue[i],row=topics[t].questions[q];
    const title=row[0].replaceAll('对方',self?'你':game.sample?'小舟':'出题人');
    const isLast=i===game.count-1;
    const person=self?'说说你自己':game.sample?'猜一猜小舟':'猜一猜出题人';
    return `<section class="narrow">
      <div class="number">${game.sample?'小舟的示例局':self?'第一位 · 答自己':'第二位 · 猜对方'}<span>第 ${i+1} / ${game.count} 题</span></div>
      <div class="meter" aria-hidden="true">${game.queue.map((_,k)=>`<i class="${k<i?'done':k===i?'here':''}"></i>`).join('')}</div>
      <div class="prompt"><div class="action-row"><span>${topics[t].name}　·　${person}</span>${self?'<button data-do="swap">换一道题</button>':''}</div>
      <h1>${escape(title)}</h1></div>
      <div class="choices">${row.slice(1).map((a,j)=>`<button data-do="pick" data-i="${j}" class="options" aria-pressed="${answers[i]===j}"><i>${choices[j]}</i><span>${escape(a)}</span></button>`).join('')}</div>
      <div class="table-actions">${secondary('上一题','back',!i)}${primary(isLast?(self?'遮住答案并交接':'完成猜题'):'下一题','next',answers[i]==null)}</div>
      <p class="center">${self?'请按自己的习惯选。交接后无法回看或修改。':game.sample?'这是虚构的示例朋友。猜完五题即可揭晓。':'猜出题人刚才选了哪一项。完成前不会显示答案。'}</p>
    </section>`;
  }
  function pause(){
    const mid=game.step==='handoff';
    return `<section class="narrow veil">${photo()}
      <div class="stage-note">${mid?'第一位已经答完':'两个人都答完了'}</div>
      <h1>${mid?'现在，把手机递给对方':'等对方回来，一起看'}</h1>
      <p>${mid?'第一位的选择已遮住。第二位拿到手机后，请猜出题人刚才选了什么。':'揭晓后双方都能看到每一道题的原答案和猜测。如果有人不想公开，可以直接清空这局。'}</p>
      ${primary(mid?'我是第二位，开始猜':'我们都同意，一起揭晓',mid?'receive':'reveal')}
      <button class="text" data-do="quit">不继续了，清空本局</button></section>`;
  }
  function result(){
    const rows=game.queue.map(([t,q],i)=>({t,q,i,match:game.first[i]===game.second[i]}));
    const n=rows.filter(r=>r.match).length, diff=rows.length-n;
    const filtered=game.filter==='all'?rows:rows.filter(r=>r.match===(game.filter==='yes'));
    const subject=game.sample?'小舟':'出题人';
    return `<section class="narrow results">
      <div class="summary"><p>${game.sample?'示例局 · 虚构朋友小舟':'这次的猜题成绩'}</p>
      <div class="score"><b>${n}</b><span> / ${game.count} 题猜中</span></div>
      <h1>${!diff?'每个选择都猜中了':!n?'原来有这么多新发现':'还有 '+diff+' 件事值得聊聊'}</h1>
      <p>${game.sample?'这是一组演示答案。和身边的人出一份自己的题试试。':'猜中次数只属于本局，不评价关系。挑一道没猜到的题，听听对方怎么想。'}</p></div>
      <div class="split">${primary(game.sample?'两个人一起玩':'换我出题',game.sample?'setup':'reverse')}${secondary(game.sample?'再试一次':'原主题再来一局',game.sample?'trial':'again')}</div>
      <div class="filter">${[['all','全部 '+game.count],['no','没猜到 '+diff],['yes','猜中 '+n]].map(([key,txt])=>`<button data-do="filter" data-type="${key}" aria-pressed="${key===game.filter}">${txt}</button>`).join('')}</div>
      <div role="region" aria-live="polite" aria-label="逐题对照">${filtered.map(({i,t,q,match})=>{
        const row=topics[t].questions[q];
        return `<article class="breakdown">
          <div class="result-line" style="justify-content:space-between"><span>${i+1} · ${topics[t].name}</span><span class="flag ${match?'':'no'}">${match?'猜中了':'没猜到'}</span></div>
          <h3>${escape(row[0].replaceAll('对方',subject))}</h3>
          <div class="result-line"><span>${subject}选</span><strong class="actual">${choices[game.first[i]]}　${escape(row[1+game.first[i]])}</strong></div>
          <div class="result-line"><span>你的猜测</span><strong class="${match?'actual':'wrong'}">${choices[game.second[i]]}　${escape(row[1+game.second[i]])}</strong></div>
          ${topics[t].talk?'<p class="talk">接着聊　'+escape(topics[t].talk[q])+'</p>':!match?'<p class="talk">'+(game.sample?'换成你的话，这道题会怎么选？':lines[t])+'</p>':''}
        </article>`;
      }).join('')||'<p class="empty">这一组没有题目。点「全部」回看整局。</p>'}</div>
      <button class="text" data-do="clear">结束本局并清空答案</button>
    </section>`;
  }
  function render(focus=''){
    const first=game.step==='home';
    const phase=stages.indexOf(game.step);
    const body=first?home():phase===1?setup():phase===2||phase===4?question():phase===3||phase===5?pause():result();
    const keepY=scrollY;
    root.classList.toggle('switch-page',!focus);
    root.innerHTML=`<header><div class="headword"><span class="mark">同</span>同频默契</div>${first?'<p>好友猜题</p>':`<button data-do="${phase<2||phase===6?'clear':'quit'}">${phase<2||phase===6?'回到首页':'退出本局'}</button>`}</header>${body}`;
    const target=focus&&root.querySelector(focus);
    if(target){target.focus({preventScroll:true});scrollTo(0,keepY)}
    else{const title=root.querySelector('h1');title.tabIndex=-1;title.focus({preventScroll:true});scrollTo(0,0)}
  }
  function move(step){game.step=step;render()}
  function clear(){game=reset();render()}
  root.addEventListener('click',event=>{
    const b=event.target.closest('button[data-do]');
    if(!b||b.disabled)return;
    const what=b.dataset.do,i=Number(b.dataset.i);
    const repeated=()=>render(`button[data-do="${what}"][data-i="${i}"]`);
    switch(what){
      case 'setup':game=reset();move('setup');break;
      case 'trial':trial();break;
      case 'topic':
        if(game.themes.includes(i))game.themes=game.themes.filter(t=>t!==i);
        else if(game.themes.length<3)game.themes.push(i);
        repeated();break;
      case 'preset':game.themes=smart[i].slice();repeated();break;
      case 'count':game.count=i;repeated();break;
      case 'start':if(game.themes.length>=2)round();break;
      case 'swap':{
        const t=game.queue[game.pos][0];
        const used=new Set(game.queue.filter(([tt])=>tt===t).map(([,id])=>id));
        const fresh=shuffle(topics[t].questions.map((_,n)=>n).filter(n=>!used.has(n)));
        if(fresh.length){
          game.queue[game.pos]=[t,fresh[0]];game.first[game.pos]=undefined;render();
        }
        break;
      }
      case 'pick':
        (game.step==='answer'?game.first:game.second)[game.pos]=i;
        root.querySelectorAll('.choices button[data-do="pick"]').forEach((el,idx)=>el.setAttribute('aria-pressed',String(idx===i)));
        {const nextBtn=root.querySelector('button[data-do="next"]');if(nextBtn)nextBtn.disabled=false;}
        break;
      case 'back':if(game.pos){game.pos--;render()}break;
      case 'next':
        if((game.step==='answer'?game.first:game.second)[game.pos]==null)break;
        if(game.pos+1<game.count){game.pos++;render()}
        else if(game.step==='answer'){game.pos=0;move('handoff')}
        else move(game.sample?'result':'sealed');
        break;
      case 'receive':game.pos=0;move('guess');break;
      case 'reveal':move('result');break;
      case 'filter':game.filter=b.dataset.type;render(`button[data-type="${game.filter}"]`);break;
      case 'quit':leaveOpener=b;leave.showModal();break;
      case 'clear':clear();break;
      case 'reverse':game={...reset(),themes:game.themes.slice(),count:game.count};move('setup');break;
      case 'again':round();break;
    }
  });
  leave.addEventListener('click',e=>{if(e.target===leave)leave.close()});
  leave.addEventListener('close',()=>{const t=leaveOpener;leaveOpener=null;if(t&&t.isConnected)t.focus()});
  document.querySelector('#stay').onclick=()=>leave.close();
  document.querySelector('#end').onclick=()=>{leaveOpener=null;leave.close();clear()};
  window.addEventListener('pagehide',()=>{if(game.step!=='home'){leaveOpener=null;leave.close();clear()}});
  render();
})();
