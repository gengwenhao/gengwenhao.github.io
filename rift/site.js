(() => {
  'use strict';
  const one = (selector, root=document) => root.querySelector(selector);
  const all = (selector, root=document) => [...root.querySelectorAll(selector)];
  const setSelected = (items, selected) => items.forEach(btn => btn.setAttribute('aria-pressed', String(btn === selected)));

  const films = all('[data-clip]');
  const selectors = all('[data-show]');
  function showFilm(id) {
    setSelected(selectors, selectors.find(btn => btn.dataset.show === id));
    for (const film of films) {
      film.hidden = film.dataset.clip !== id;
      if (film.hidden) one('video',film).pause();
    }
    return films.find(film => !film.hidden);
  }
  selectors.forEach(btn => btn.addEventListener('click', () => showFilm(btn.dataset.show)));
  function playAt(film, seconds) {
    const video = one('video', film);
    one('.screen-play',film).hidden = true;
    video.controls = true;
    const seek = () => { video.currentTime = seconds; };
    if (video.readyState) seek();
    else {
      video.onloadedmetadata = seek;
      video.preload = 'auto';
    }
    video.play().catch(() => { /* Native controls and direct links remain available. */ });
  }
  one('[data-watch]').addEventListener('click', () => playAt(showFilm('lane'),0));
  for (const film of films) {
    const video = one('video',film);
    const surface = document.createElement('div');
    surface.className = 'film-frame';
    video.before(surface);
    const play = document.createElement('button');
    play.className = 'screen-play';
    play.type = 'button';
    play.setAttribute('aria-label','播放' + video.getAttribute('aria-label'));
    const mark = document.createElement('span');
    mark.append(one('.play').cloneNode(true), document.createTextNode('播放实录'));
    play.appendChild(mark);
    surface.append(video,play);
    video.controls = false;
    play.addEventListener('click', () => {
      playAt(film,0);
      video.focus({preventScroll:true});
    });
    video.addEventListener('ended', () => { play.hidden = false; video.controls = false; });
    const timeline = all('[data-start]',film);
    const transcript = one('.transcript',film);
    for (const mark of timeline) {
      mark.addEventListener('click', () => {
        playAt(film,Number(mark.dataset.start));
        const box = video.getBoundingClientRect();
        if (box.top < 0 || box.bottom > innerHeight) video.scrollIntoView({block:'center'});
      });
    }
    video.addEventListener('timeupdate', () => {
      const current = timeline.filter(mark => Number(mark.dataset.start) <= video.currentTime).pop();
      for (const mark of timeline) {
        if (current === mark) mark.setAttribute('aria-current','true');
        else mark.removeAttribute('aria-current');
      }
    });
    transcript.addEventListener('click', () => {
      const expanded = one('.chapters',film).classList.toggle('expanded');
      transcript.setAttribute('aria-expanded', String(expanded));
      transcript.textContent = expanded ? '收起字幕' : '查看全部字幕';
    });
    one('source', film).addEventListener('error', () => {
      play.hidden = true;
      video.controls = true;
      if (!transcript.closest('.expanded')) transcript.click();
      one('.film-note a',film).textContent = '播放受限，打开原片 ↗';
    });
  }

  const screens = all('[data-screen]');
  const preview = one('#preview img');
  for (const button of screens) {
    button.addEventListener('click', () => {
      setSelected(screens,button);
      const text = one('small',button).textContent;
      one('#preview figcaption').textContent = text;
      preview.alt = one('span',button).textContent + '。' + text;
      preview.src = './rift/' + button.dataset.screen + '.webp';
    });
  }
  const dialog = one('dialog');
  const original = one('img',dialog);
  const resize = one('.enlarge',dialog);
  const pane = one('section',dialog);
  const close = one('.close',dialog);
  function setSize(actual) {
    dialog.classList.toggle('actual',actual);
    resize.textContent = actual ? '适应窗口' : '原始大小';
    pane.scrollLeft = Math.max(0,(pane.scrollWidth - pane.clientWidth) / 2);
    pane.scrollTop = 0;
  }
  for (const item of all('[data-zoom]')) {
    item.addEventListener('click', () => {
      const target = one('img',item);
      original.src = target.src;
      original.alt = target.alt;
      dialog.showModal();
      setSize(false);
      close.focus({preventScroll:true});
    });
  }
  resize.addEventListener('click', () => setSize(!dialog.classList.contains('actual')));
  close.addEventListener('click', () => dialog.close());
  pane.addEventListener('click', event => { if (event.target === pane) dialog.close(); });

  const options = all('[data-answer]');
  const condition = one('#condition');
  const initial = condition.textContent;
  const feedback = one('#feedback');
  const change = one('#change');
  let second = false;
  options.forEach(btn => btn.addEventListener('click', () => {
    for (const option of options) {
      const picked = btn === option;
      option.dataset.selected = String(picked);
      option.setAttribute('aria-pressed',String(picked));
    }
    const better = btn.dataset.answer === (second ? 'leave' : 'hold');
    feedback.textContent = (better ? '判断合适。' : '再看打野能不能到。') + (second ?
      '等到打野复活就赶不上了。先叫队友撤，推完中线就走。' :
      '打野马上到，先守住有视野的入口。如果对方分人过来，沿着亮着的路退，不用硬进龙坑。');
    change.hidden = false;
  }));
  change.addEventListener('click', () => {
    second = !second;
    condition.textContent = second ? '己方打野还要半分钟复活。' : initial;
    one('#step').textContent = second ? '第二种情况' : '第一种情况';
    change.textContent = second ? '再做一次 ↻' : '换个条件再试 →';
    change.hidden = true;
    feedback.textContent = '';
    for (const option of options) {
      delete option.dataset.selected;
      option.setAttribute('aria-pressed','false');
    }
    condition.tabIndex = -1;
    condition.focus({preventScroll:true});
    if (condition.getBoundingClientRect().top < 0) condition.scrollIntoView({block:'center'});
  });
})();
