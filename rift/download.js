(() => {
  'use strict';
  const ui = document.querySelector('.gate');
  const get = selector => ui.querySelector(selector);
  const form = get('form');
  const input = get('input');
  const start = get('[type=submit]');
  const cancel = get('.cancel');
  const message = get('#message');
  const save = get('.save');
  const progress = get('progress');
  const legacy = ['0.3.0-beta.8','0.3.0-beta.9'].includes(ui.dataset.version) && new URLSearchParams(location.search).get('release') === '7';
  if (legacy) {
    ui.dataset.version = '0.3.0-beta.7';
    ui.dataset.bytes = '106377762';
    get('#digest').textContent = '1db2d413fe268d62b9a3b6142f4f4fe4a8f509a9446725413960dcf45caeb795';
    get('.hash summary').textContent = '106.38 MB · 查看 SHA-256';
    get('.hash p').textContent = 'RiftCoach-Setup-0.3.0-beta.7-x64.exe';
    document.querySelector('#edition').textContent = 'Windows x64 / 0.3.0-beta.7';
    document.querySelector('#benefit').textContent = '旧版只支持原批次的本机分析，没有 RC8 在线复盘。';
    const back = document.querySelector('#prior');
    back.textContent='返回新版下载 ↗';
    back.href='./#download';
    get('#local').textContent = '安装后在「设置 → 复盘教练」输入原来的 RC6 码。';
  }
  const version = ui.dataset.version;
  // A cached landing page must still request its own authenticated
  // manifest and parts after a new release. beta.6 used the original URL.
  const directory = version === '0.3.0-beta.6' ? 'beta' : version;
  const bytes = Number(ui.dataset.bytes);
  const sha256 = get('#digest').textContent.trim();
  const partSize = 24 * 1024 * 1024;
  const partCount = Math.ceil(bytes / partSize);
  const encoder = new TextEncoder();
  const fileName = 'RiftCoach-Setup-' + version + '-x64.exe';
  const text = s => encoder.encode(s);
  const hex = x => Array.from(new Uint8Array(x), b => b.toString(16).padStart(2,'0')).join('');
  const problem = {
    format: '请检查邀请码是否完整，包含 RC6 和后面的六组字符。',
    invalid: '邀请码与本批不匹配。请核对字符和版本后重试。',
    network: '下载中断。请检查网络，再输入邀请码重试。',
    damaged: '文件校验未通过，已停止保存。请刷新页面后重试。',
    timeout: '连接超时。请检查网络，再输入邀请码重试。',
    cancelled: '已取消，未保存文件。可重新输入邀请码下载。'
  };
  let pending;
  let revocation;
  function tell(content, error=false) {
    message.textContent = content;
    message.dataset.error = String(error);
  }
  function forgetFile() {
    clearTimeout(revocation);
    if (save.hasAttribute('href')) URL.revokeObjectURL(save.href);
    save.removeAttribute('href');
    save.hidden = true;
  }
  function ready() {
    start.hidden = false;
    input.disabled = false;
    cancel.hidden = true;
    progress.hidden = true;
    progress.value = 0;
    form.removeAttribute('aria-busy');
    pending = undefined;
  }
  function decode(value, size) {
    if (typeof value !== 'string' || value.length !== Math.ceil(size / 3) * 4) throw Error('damaged');
    let decoded;
    try { decoded = atob(value); } catch { throw Error('damaged'); }
    if (decoded.length !== size) throw Error('damaged');
    return Uint8Array.from(decoded, ch => ch.charCodeAt(0));
  }
  // Only public paths are requested. Neither a digest of the invite nor the
  // selected envelope index goes over the network. Bound untrusted responses.
  async function read(name, limit, controller, report) {
    const signal = controller.signal;
    let timer;
    const reset = () => {
      clearTimeout(timer);
      timer = setTimeout(() => controller.abort('timeout'), 45000);
    };
    reset();
    try {
      const res = await fetch('./rift/' + directory + '/' + name, {
        cache:'no-store', credentials:'omit', redirect:'error', referrerPolicy:'no-referrer', signal
      });
      if (res.status !== 200 || !res.body) throw Error('network');
      const reader = res.body.getReader();
      const result = new Uint8Array(limit);
      let size = 0;
      try {
        for (;;) {
          const {done, value} = await reader.read();
          if (done) break;
          reset();
          if (size + value.length > limit) throw Error('damaged');
          result.set(value, size);
          size += value.length;
          if (report) report(size);
        }
      } finally { await reader.cancel().catch(() => {}); }
      return result.subarray(0,size);
    } finally { clearTimeout(timer); }
  }
  async function manifest(controller) {
    const body = await read('manifest.json', 32768, controller);
    let meta;
    try { meta = JSON.parse(new TextDecoder().decode(body)); } catch { throw Error('damaged'); }
    if (!meta || meta.format !== 1 || meta.version !== version || meta.bytes !== bytes ||
        meta.partSize !== partSize || meta.sha256 !== sha256 ||
        !Array.isArray(meta.envelopes) || !meta.envelopes.length || meta.envelopes.length > 100) throw Error('damaged');
    const salt = decode(meta.salt,32);
    const nonce = decode(meta.nonce,8);
    const envelopes = meta.envelopes.map(value => decode(value,60));
    const aad = ['RiftCoach',1,version,bytes,partSize,sha256,meta.salt,meta.nonce].join('|');
    return {salt, nonce, envelopes, aad};
  }
  async function unlock(base, meta) {
    const wrap = await crypto.subtle.deriveKey({
      name:'HKDF', hash:'SHA-256', salt:meta.salt, info:text('RiftCoach/download/v1')
    }, base, {name:'AES-GCM',length:256}, false, ['unwrapKey']);
    for (const box of meta.envelopes) {
      try {
        return await crypto.subtle.unwrapKey('raw', box.subarray(12), wrap,
          {name:'AES-GCM', iv:box.subarray(0,12), additionalData:text(meta.aad)},
          {name:'AES-GCM',length:256},false,['decrypt']);
      } catch (error) {
        if (error.name !== 'OperationError') throw error;
      }
    }
    throw Error('invalid');
  }
  async function unpack(key, meta, controller) {
    const file = new Uint8Array(bytes);
    const iv = new Uint8Array(12);
    iv.set(meta.nonce);
    progress.hidden = false;
    progress.max = bytes;
    try {
      for (let n=0; n<partCount; n++) {
        if (controller.signal.aborted) throw Error('cancelled');
        tell('正在下载第 ' + (n+1) + ' / ' + partCount + ' 部分…');
        const offset = n * partSize;
        const expected = Math.min(bytes - offset,partSize) + 16;
        const cipher = await read('part-' + n + '.bin',expected,controller,size => {
          progress.value = offset + Math.max(0,size-16);
        });
        if (cipher.length !== expected) throw Error('damaged');
        new DataView(iv.buffer).setUint32(8,n,false);
        let chunk;
        try {
          chunk = new Uint8Array(await crypto.subtle.decrypt({
            name:'AES-GCM',iv,additionalData:text(meta.aad + '|' + n)
          },key,cipher));
        } catch { throw Error('damaged'); }
        file.set(chunk,offset);
        chunk.fill(0);
      }
      tell('正在核对安装包…');
      if (hex(await crypto.subtle.digest('SHA-256',file)) !== sha256 ||
          file[0] !== 0x4d || file[1] !== 0x5a) throw Error('damaged');
      if (controller.signal.aborted) throw Error('cancelled');
      return new Blob([file],{type:'application/octet-stream'});
    } finally { file.fill(0); }
  }
  // The full signed pass is a bearer credential. Only the public download
  // filename tag and public release paths may leave this closure automatically.
  const panel = get('#personal');
  const copy = get('#copy-invite');
  const fallback = get('#manual-copy');
  const title = document.querySelector('#download h2');
  const benefit = document.querySelector('#benefit');
  const local = get('#local');
  const prior = document.querySelector('#prior');
  let direct, expiryTimer, revision = 0;
  const plain = panel && {title:title.textContent, benefit:benefit.cloneNode(true), local:local.textContent};
  function discard() {
    ++revision;
    direct = undefined;
    clearTimeout(expiryTimer);
    if (!panel || legacy) return;
    fallback.value = '';
    fallback.hidden = true;
    copy.disabled = false;
    panel.hidden = true;
    if (!input.hidden) return;
    title.textContent = plain.title;
    benefit.replaceChildren(...plain.benefit.cloneNode(true).childNodes);
    local.textContent = plain.local;
    prior.hidden = false;
    input.hidden = get('label').hidden = false;
    input.required = true;
    start.querySelector('span').textContent = '下载';
    get('.hash p').textContent = fileName;
    ui.classList.remove('personal');
    get('#copy-note').textContent = '';
  }
  function reset(note='', error=false) {
    pending?.abort('cancelled');
    ready();
    forgetFile();
    input.value = '';
    input.removeAttribute('aria-invalid');
    discard();
    start.disabled = false;
    tell(note,error);
  }
  function takeFragment() {
    if (!location.hash.startsWith('#invite=')) return;
    const pass = location.hash.slice(8);
    history.replaceState(null,'',location.pathname + '#download');
    document.querySelector('#download').scrollIntoView({behavior:'instant'});
    return pass;
  }
  function expired() {
    reset('这份邀请已到期，请联系发给你链接的人。',true);
  }
  function checkExpiry() {
    if (!direct) return;
    const left = direct.until - Date.now();
    if (left <= 0) return expired();
    expiryTimer = setTimeout(checkExpiry,Math.min(left, 2147483647));
  }
  async function accept(pass) {
    reset();
    if (!panel || legacy) {
      tell('请在新版下载页重新打开完整的邀请链接。',true);
      return;
    }
    const order = revision;
    start.disabled = true;
    tell('正在本机校验邀请…');
    try {
      if (pass.length > 640 || !/^RC8\.RC6[A-HJ-NP-Z2-9]{30}\.[a-z0-9]{6,12}\.[A-Za-z0-9_-]{26,324}\.[A-Za-z0-9_-]{86}$/.test(pass)) throw Error();
      const [,code,expiry,,sig] = pass.split('.');
      const until = parseInt(expiry,36);
      const from64 = raw => Uint8Array.from(atob(raw.replaceAll('-','+').replaceAll('_','/')), ch=>ch.charCodeAt(0));
      const issuer = await crypto.subtle.importKey('spki',from64(ui.dataset.issuer),'Ed25519',false,['verify']);
      const signature = from64(sig);
      if (btoa(String.fromCharCode(...signature)).replaceAll('+','-').replaceAll('/','_').slice(0,-2)!==sig ||
          !Number.isSafeInteger(until) || until>8640000000000000 ||
          !await crypto.subtle.verify('Ed25519',issuer,signature,text(pass.slice(0,-87)))) throw Error();
      const tag = hex(await crypto.subtle.digest('SHA-256',text(pass))).slice(0,16);
      if (order !== revision) return;
      if (until<=Date.now()) return expired();
      direct = {code,pass,until,name:'RiftCoach-Invite-'+tag+'.exe'};
      title.textContent = '你的教练邀请';
      benefit.textContent = '先在 Windows 电脑上下载安装包。首次打开客户端时，点「使用剪贴板里的邀请」就能启用 DeepSeek 复盘。';
      local.textContent = '链接和剪贴板里的邀请码都含专用密钥，请勿转发。启用后，主动提问的内容会发给 DeepSeek，产生的费用由邀请人承担。';
      prior.hidden = true;
      input.hidden = get('label').hidden = true;
      input.required = false;
      ui.classList.add('personal');
      panel.hidden = false;
      get('#until').textContent = '邀请有效至 ' + new Date(until).toLocaleString('zh-CN',{dateStyle:'medium',timeStyle:'short',hour12:false});
      start.querySelector('span').textContent = '下载并复制邀请';
      get('.hash p').textContent = direct.name;
      tell('');
      checkExpiry();
    } catch (error) {
      if (order !== revision) return;
      tell(error.name === 'NotSupportedError' ? '请用新版 Edge 或 Chrome 打开这份邀请。' : '链接不完整或校验失败，请重新打开收到的原始链接。',true);
    } finally {
      if (order === revision) start.disabled = false;
    }
  }
  async function copyPass(reveal=false) {
    const ticket = direct;
    if (!ticket) return;
    if (ticket.until<=Date.now()) return expired();
    const info = get('#copy-note');
    fallback.value = '';
    fallback.hidden = true;
    try {
      await navigator.clipboard.writeText(ticket.pass);
      if (ticket===direct) info.textContent = '邀请已复制。安装前请保留剪贴板内容，被覆盖后可再次复制。';
    } catch {
      if (ticket!==direct) return;
      if (!reveal) {
        info.textContent = '浏览器未允许复制。点「复制邀请」可手动复制。';
        return;
      }
      info.textContent = '请按 Ctrl + C 复制已选内容。用完请清除剪贴板。';
      fallback.classList.remove('cleared');
      fallback.value = ticket.pass;
      fallback.hidden = false;
      fallback.select();
    }
  }
  copy?.addEventListener('click',()=>copyPass(true));
  // Keep its height through pointerup. Otherwise pressing a lower button
  // would move the button out from under the pointer before the click.
  fallback?.addEventListener('blur',()=>{
    fallback.value='';
    fallback.classList.add('cleared');
  });
  get('#discard-invite')?.addEventListener('click',()=>reset('已清除本页邀请。如已复制，请另行清除剪贴板。'));

  cancel.addEventListener('click', () => pending?.abort('cancelled'));
  // Keep only the download segment if a recipient pastes the entire pass.
  input.addEventListener('paste', event => {
    const value = event.clipboardData?.getData('text/plain').trim() || '';
    if (!value.startsWith('RC8.')) return;
    event.preventDefault();
    const part = value.split('.', 2)[1];
    input.value = /^RC6[A-HJ-NP-Z2-9]{30}$/.test(part) ? part : '';
    input.dispatchEvent(new Event('input'));
    tell(input.value ? '已取出下载码。请保留完整专属码，安装后使用。' : problem.format,!input.value);
  });
  input.addEventListener('input', () => {
    input.removeAttribute('aria-invalid');
    if (!pending) { tell(''); forgetFile(); }
  });
  let initial = takeFragment();
  if (!window.isSecureContext || !window.crypto?.subtle || !window.ReadableStream) {
    tell('请在 Windows 电脑上用新版 Edge 或 Chrome，通过 HTTPS 打开本站。',true);
    return;
  }
  if (!Number.isSafeInteger(bytes) || bytes < 64 || bytes > 250*1024*1024 ||
      !/^\d+\.\d+\.\d+-beta\.\d+$/.test(version) || !/^[a-f0-9]{64}$/.test(sha256)) {
    tell('安装包正在更新，请稍后刷新页面。',true);
    return;
  }
  start.disabled = false;
  if (initial !== undefined) { void accept(initial); initial = undefined; }
  window.addEventListener('hashchange',()=>{
    const pass=takeFragment();
    if (pass!==undefined) void accept(pass);
  });
  window.addEventListener('pagehide',()=>reset());
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (pending || start.disabled) return;
    forgetFile();
    const ticket = direct;
    if (ticket && ticket.until <= Date.now()) return expired();
    if (ticket) void copyPass();
    let code = ticket?.code ?? input.value.replace(/[ \t-]/g,'').toUpperCase();
    input.value = '';
    if (!/^RC6[A-HJ-NP-Z2-9]{30}$/.test(code)) {
      input.setAttribute('aria-invalid','true');
      tell(problem.format,true);
      input.focus();
      return;
    }
    const controller = new AbortController();
    pending = controller;
    start.hidden = true;
    input.disabled = true;
    cancel.hidden = false;
    form.setAttribute('aria-busy','true');
    tell('正在本机校验邀请码…');
    const raw = text(code);
    code = '';
    try {
      const base = await crypto.subtle.importKey('raw',raw,'HKDF',false,['deriveKey']);
      raw.fill(0);
      const meta = await manifest(controller);
      const key = await unlock(base, meta);
      const blob = await unpack(key,meta,controller);
      if (controller.signal.aborted) throw Error('cancelled');
      save.href = URL.createObjectURL(blob);
      if (ticket && ticket.until<=Date.now()) return expired();
      save.download = ticket?.name ?? fileName;
      save.hidden = false;
      tell(ticket ? '校验通过。请运行下载的 .exe，保留文件名，首次打开时点「使用剪贴板里的邀请」。'
        : '校验通过。请在浏览器下载列表中查看，安装后到「设置 → 复盘教练」输入邀请码。');
      revocation = setTimeout(forgetFile,5*60*1000);
      save.click();
    } catch (error) {
      if (pending !== controller) return;
      const reason = controller.signal.aborted ? controller.signal.reason : error.message;
      if (reason === 'invalid') input.setAttribute('aria-invalid','true');
      let warning = Object.hasOwn(problem,reason) ? problem[reason] : problem.network;
      if (ticket) warning=warning.replace('再输入邀请码重试','再点下载重试').replace('可重新输入邀请码下载','可以再次下载');
      tell(warning,reason !== 'cancelled');
    } finally {
      raw.fill(0);
      if (pending === controller) ready();
    }
  });
})();
