(() => {
  'use strict';
  const one = (selector, root=document) => root.querySelector(selector);
  const all = (selector, root=document) => [...root.querySelectorAll(selector)];
  const setSelected = (items, selected) => items.forEach(btn => btn.setAttribute('aria-pressed', String(btn === selected)));

  const moments = all('[data-phase]');
  function selectPhase(button) {
    setSelected(moments, button);
    for (const panel of all('.phase')) panel.hidden = panel.id !== button.dataset.phase;
  }
  moments.forEach(button => button.addEventListener('click', () => selectPhase(button)));
  if (moments.length) selectPhase(moments[0]);

  const films = all('[data-clip]');
  const selectors = all('[data-show]');
  function showPoster(film) {
    const player = one('video',film);
    if (!player.poster && player.dataset.poster) player.poster = player.dataset.poster;
  }
  const first = films.find(film => !film.hidden);
  if (first && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        showPoster(first);
        observer.disconnect();
      }
    }, { rootMargin: '160px' });
    observer.observe(first);
  } else if (first) showPoster(first);
  function showFilm(id) {
    setSelected(selectors, selectors.find(btn => btn.dataset.show === id));
    for (const film of films) {
      film.hidden = film.dataset.clip !== id;
      if (film.hidden) one('video',film).pause();
      else showPoster(film);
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
  all('[data-watch]').forEach(link=>link.addEventListener('click', () => {
    const id=link.dataset.watch;
    playAt(showFilm(films.some(el=>el.dataset.clip===id)?id:'lane'),0);
  }));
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
    mark.append(one('.play').cloneNode(true), document.createTextNode(film.dataset.clip==='comic'?'播放漫画':'播放实录'));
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
})();
