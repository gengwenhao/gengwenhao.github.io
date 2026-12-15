'use strict';

const $ = selector => document.querySelector(selector);
const buttons = [...document.querySelectorAll('[data-screen]')];
const main = $('#screen');
const preview = $('#viewer');
const area = $('.zoom-area');
const large = $('.zoom-area img');
const clip = $('#player');
const film = $('#player video');
const invite = $('#invite');
let active = 0;

for (const dialog of document.querySelectorAll('dialog')) {
  dialog.querySelector('.x').onclick = () => dialog.close();
  dialog.addEventListener('click', e => {
    if (e.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
  });
}

function paintViewer() {
  const button = buttons[active];
  large.src = $('#enlarge').href;
  large.alt = button.dataset.alt;
  $('#view-name').textContent = button.textContent;
  $('#position').textContent = (active + 1) + ' / ' + buttons.length;
  resize(preview.open && matchMedia('(max-width:650px)').matches, .5, .42);
}

function select(index) {
  active = (index + buttons.length) % buttons.length;
  const button = buttons[active];
  const src = './rift/' + button.dataset.screen + '.webp';
  buttons.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
  main.removeAttribute('srcset');
  main.src = src;
  main.alt = button.dataset.alt;
  $('#enlarge').href = src;
  $('#enlarge').setAttribute('aria-label', '放大' + button.textContent + '截图');
  $('#screen-note').textContent = button.dataset.caption;
  if (preview.open) paintViewer();
}

function resize(enabled, x = .5, y = .5) {
  area.toggleAttribute('data-full', enabled);
  $('#resize').setAttribute('aria-pressed', String(enabled));
  $('#resize').setAttribute('aria-label', enabled ? '适应窗口' : '查看原图');
  area.scrollLeft = x * large.clientWidth - area.clientWidth / 2;
  area.scrollTop = y * large.clientHeight - area.clientHeight / 2;
}

buttons.forEach((button, index) => {
  button.onclick = () => select(index);
  button.onkeydown = e => {
    if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    select(index + (e.key === 'ArrowRight' ? 1 : -1));
    buttons[active].focus({ preventScroll: true });
  };
});
$('#enlarge').onclick = e => {
  e.preventDefault();
  paintViewer();
  preview.showModal();
  if (matchMedia('(max-width:650px)').matches) {
    const r = main.getBoundingClientRect();
    const touched = e.detail && e.target === main;
    resize(true, touched ? (e.clientX - r.left) / r.width : .5, touched ? (e.clientY - r.top) / r.height : .42);
  }
  preview.querySelector('.x').focus({ preventScroll: true });
};
$('.prev').onclick = () => select(active - 1);
$('.next').onclick = () => select(active + 1);
$('#resize').onclick = () => resize(!area.hasAttribute('data-full'));
let pan, dragged = false;
large.onpointerdown = e => {
  dragged = false;
  if (e.pointerType === 'touch' || e.button || !area.hasAttribute('data-full')) return;
  pan = { x: e.clientX, y: e.clientY, left: area.scrollLeft, top: area.scrollTop };
  large.setPointerCapture(e.pointerId);
};
large.onpointermove = e => {
  if (!pan) return;
  const dx = e.clientX - pan.x, dy = e.clientY - pan.y;
  if (Math.abs(dx) + Math.abs(dy) <= 5 && !dragged) return;
  dragged = true;
  area.scrollTo(pan.left - dx, pan.top - dy);
};
large.onlostpointercapture = () => { pan = null; };
large.onclick = e => {
  if (!dragged) resize(!area.hasAttribute('data-full'), e.offsetX / large.clientWidth, e.offsetY / large.clientHeight);
  dragged = false;
};
preview.addEventListener('keydown', e => {
  if (area.hasAttribute('data-full')) return;
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    e.preventDefault();
    select(active + (e.key === 'ArrowLeft' ? -1 : 1));
  }
});
let gesture;
area.addEventListener('touchstart', e => {
  gesture = e.touches.length === 1 && !area.hasAttribute('data-full') ? e.touches[0] : null;
}, { passive: true });
area.addEventListener('touchend', e => {
  if (!gesture) return;
  const dx = e.changedTouches[0].clientX - gesture.clientX;
  const dy = e.changedTouches[0].clientY - gesture.clientY;
  if (Math.abs(dx) > 45 && Math.abs(dx) > 2 * Math.abs(dy)) select(active + (dx < 0 ? 1 : -1));
  gesture = null;
}, { passive: true });

for (const link of document.querySelectorAll('[data-film]')) {
  link.onclick = e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    const title = $('.films [data-film="' + link.dataset.film + '"] h3').textContent;
    $('#film-name').textContent = title;
    $('#direct').href = link.href;
    film.setAttribute('aria-label', title);
    const track = document.createElement('track');
    track.kind = 'subtitles';
    track.label = '简体中文';
    track.srclang = 'zh-CN';
    track.src = link.href.replace(/\.mp4$/, '.vtt');
    film.replaceChildren(track);
    film.src = link.href;
    clip.showModal();
    film.play().catch(() => { /* The controls remain available if autoplay is off. */ });
  };
}
clip.addEventListener('close', () => {
  film.pause();
  film.removeAttribute('src');
  film.replaceChildren();
  film.load();
});

for (const button of document.querySelectorAll('[data-invite],[data-beta]')) {
  button.onclick = () => {
    const desktop = 'beta' in button.dataset;
    const title = desktop ? '申请 Windows 内测' : '申请 AI 内测';
    $('#invite-title').textContent = title;
    $('#invite-info').textContent = desktop
      ? '桌面版正在小范围测试。请在邮件中注明你的 Windows 版本和常玩位置，无需提供游戏账号。'
      : '邀请码将分批开放。告诉我们你常玩的位置，以及你最想问教练的一个问题。';
    $('#invite a').href = 'mailto:gengwenhao97@126.com?subject=' + encodeURIComponent('Rift Coach ' + title);
    invite.showModal();
  };
}
