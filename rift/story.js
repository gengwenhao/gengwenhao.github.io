(() => {
  const $ = selector => document.querySelector(selector);
  const dialog=$('#invite');
  for(const button of document.querySelectorAll('[data-invite]'))button.onclick=()=>dialog.showModal();
  dialog.querySelector('.close').onclick=()=>dialog.close();
  dialog.onclick=event=>{if(event.target===dialog){
    const r=dialog.getBoundingClientRect();
    if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();
  }};
  const options=[
    {
      setup:'己方打野就在龙坑，队友正守着入口。',
      clue:'残血已经进了没有视野的下路草丛。',
      pick:'dragon', good:'先拿龙。', reason:'对方打野倒了，己方惩戒在场，入口有人看。追进草里要多花时间，还可能丢掉这个机会。',
    },{
      setup:'换一下，己方打野正在回城。',
      clue:'你血量不多，队友也撤了。残血依然在草里。',
      pick:'leave', good:'先撤，留住这次优势。', reason:'先给撤退信号，回到有视野的入口。等打野回到附近、队友能挡住入口，再决定要不要开龙。',
    },{
      setup:'这次，下路草里有己方视野。',
      clue:'对面其余人都在上路。残血在你的普攻范围内，小龙还没刷新。',
      pick:'follow', good:'跟上这一下，别交位移。',reason:'视野能确认目标，普攻就够，也没有眼前的龙要打。走出草丛还没追上，就回到河道准备下一步。',
    }
  ];
  let page=0;
  const picks=[...document.querySelectorAll('[data-choice]')];
  for(const b of picks)b.onclick=()=>{
    const item=options[page],good=item.pick===b.dataset.choice;
    for(const e of picks)e.setAttribute('aria-pressed',String(e===b));
    const answer=$('#answer');
    answer.hidden=false;
    answer.querySelector('strong').textContent=(good?'对，':'我会换个选择。')+item.good;
    answer.querySelector('p').textContent=item.reason;
    $('#again').hidden=false;
  };
  $('#again').onclick=()=>{
    page=(page+1)%options.length;
    $('#scene').textContent=options[page].setup;
    $('#context').textContent=options[page].clue;
    $('#answer').hidden=$('#again').hidden=true;
    for(const e of picks)e.removeAttribute('aria-pressed');
    picks[0].focus({preventScroll:true});
  };
  const fields=[...$('#exchange').children];
  const answers=[
    fields.map(el=>el.textContent),
    ['我比加里奥有钱，说明补刀更好吗？','卡牌击杀单位时，被动能额外给钱。先看相同时间双方补了多少刀，再找一波两个人都没游走的线。','漏刀时暂停。是普攻起手早了，还是为了避开蓄力嘲讽让了位置？'],
    ['队友开到了人，我还要留控制吗？','先看对方能切到后排的人露头没。刺客还在侧面，身后的输出又没位移，就站在他身边，留一个最稳的控制。','等刺客已经露头、切不到后排，再跟队友接控制。']
  ];
  for(const b of document.querySelectorAll('[data-ask]'))b.onclick=()=>{
    for(const item of document.querySelectorAll('[data-ask]'))item.setAttribute('aria-pressed',String(b===item));
    fields.forEach((el,i)=>el.textContent=answers[Number(b.dataset.ask)][i]);
  };
})();
