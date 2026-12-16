'use strict';
const get = selector => document.querySelector(selector);
const identity = get('#identity');
const content = get('#content');
const status = get('#status');
const portals = get('#portals');
const modal = get('#document');
const feedback = get('#feedback');
const countFormat = new Intl.NumberFormat('ms-MY');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let config, credential, active = 'participant', dashboard, busy = false, stream;
let generation = 0;
let idleTimer, idleMs, loginPortal = 'participant';

function node(tag, text, className) {
  const element = document.createElement(tag);
  if (text !== undefined) element.textContent = text;
  if (className) element.className = className;
  return element;
}
function announce(text, error=false) {
  status.textContent = text;
  status.dataset.kind = error ? 'error' : 'info';
}
function loading(message, skeleton = false) {
  const indicator = node('span', undefined, 'spinner');
  indicator.setAttribute('aria-hidden', 'true');
  status.dataset.kind = 'info';
  status.replaceChildren(indicator, node('span', message));
  content.setAttribute('aria-busy', 'true');
  if (skeleton) {
    const blocks = node('div', undefined, 'skeleton');
    blocks.setAttribute('aria-hidden', 'true');
    blocks.append(node('span'), node('span'), node('span'));
    content.replaceChildren(blocks);
  }
}
function showFeedback(message, error = false) {
  announce(message, error);
  feedback.dataset.kind = error ? 'error' : 'info';
  get('.feedback-mark').textContent = error ? '!' : '✓';
  get('#feedback-title').textContent = error ? 'Perhatian' : 'Status tindakan';
  get('#feedback-message').textContent = message;
  if (!feedback.open) feedback.showModal();
}
function dashboardStats() {
  const values = {
    participant: [['Program tersedia', dashboard.programs.length],
      ['Pendaftaran saya', dashboard.registrations.length],
      ['Bayaran simulasi selesai', dashboard.registrations.filter(row => row.simulatedAt).length]],
    staff: [['Program di bawah seliaan', dashboard.staffPrograms.length]],
    admin: [['Jumlah program', dashboard.programs.length],
      ['Pendaftaran dibuka', dashboard.programs.filter(event => event.open).length],
      ['Catatan audit terkini', dashboard.audit.length]]
  };
  const stats = node('dl', undefined, 'stats');
  for (const [label, value] of values[active]) {
    const tile = node('div');
    const number = node('span', countFormat.format(value), 'stat-number');
    number.setAttribute('aria-hidden', 'true');
    const detail = node('dd');
    detail.append(number, node('span', countFormat.format(value), 'sr-only'));
    tile.append(node('dt', label), detail);
    stats.append(tile);
    if (reducedMotion.matches || value === 0) continue;
    const start = performance.now();
    number.textContent = '0';
    function roll(now) {
      if (!number.isConnected) return;
      const progress = Math.min(1, (now - start) / 560);
      number.textContent = countFormat.format(Math.round(value * (1 - (1 - progress) ** 3)));
      if (progress < 1) requestAnimationFrame(roll);
    }
    requestAnimationFrame(roll);
  }
  return stats;
}
function button(text, handler, className) {
  const control = node('button',text,className);
  control.type = 'button';
  control.addEventListener('click',handler);
  return control;
}
function form(fields, label, submit) {
  const element = node('form');
  for (const [name,title,type,value] of fields) {
    const wrapper = node('label',title);
    const field = node('input');
    field.name = name;
    field.type = type;
    field.required = true;
    if (type === 'text') field.maxLength = name === 'qr' ? 24 : 128;
    if (value) field.value = value;
    wrapper.append(field);
    element.append(wrapper);
  }
  const control = node('button',label);
  control.type = 'submit';
  element.append(control);
  element.addEventListener('submit', event => {
    event.preventDefault();
    submit(Object.fromEntries(new FormData(element)));
  });
  return element;
}
function card(title, detail) {
  const element = node('article',undefined,'card');
  element.append(node('h3',title));
  if (detail) element.append(node('p',detail,'muted'));
  return element;
}
const money = amount => 'RM' + (amount/100).toFixed(2);
function newId() {
  return crypto.randomUUID().replaceAll('-','').slice(0,24);
}
async function api(input) {
  return server(input, credential);
}
async function server(input, token) {
  const response = await fetch(config.endpoint,{
    method:'POST', credentials:'omit', redirect:'follow',
    headers:{'Content-Type':'text/plain;charset=utf-8'}, body:JSON.stringify({token,input})
  });
  if (!response.ok) throw new Error('SL EventHub tidak dapat dihubungi.');
  const payload = await response.json();
  if (payload.sessionExpired) endSession();
  if (!payload.ok) throw new Error(payload.error);
  return payload.result;
}
async function run(input, message) {
  if (busy) return;
  const session = generation;
  busy = true;
  portals.inert = true;
  content.inert = true;
  loading(input ? 'Sedang memproses…' : 'Memuatkan portal…', !input);
  try {
    const result = input ? await api(input) : {};
    if (session !== generation) return;
    dashboard = await api({action:'dashboard'});
    if (session !== generation) return;
    render();
    armIdleTimer();
    if (message) showFeedback(typeof message === 'function' ? message(result) : message);
    else announce('');
  } catch (error) {
    if (session === generation) {
      if (input) showFeedback(error.message, true);
      else {
        content.replaceChildren(button('Cuba lagi', () => run(null), 'soft'));
        announce(error.message, true);
      }
    }
  } finally {
    content.setAttribute('aria-busy', 'false');
    busy = false;
    portals.inert = false;
    content.inert = false;
  }
}
function stopCamera() {
  if (stream) stream.getTracks().forEach(track => track.stop());
  stream = undefined;
}
function showDocument(title, event, row, fields, qr) {
  const body = get('#document-body');
  const heading = node('h2', title);
  heading.id = 'document-title';
  body.replaceChildren(node('p','SL EVENTHUB · DOKUMEN SIMULASI','tag'),heading,
    node('p',event.name + ' · ' + event.date),node('p',row.name));
  for (const field of fields) body.append(node('p',field));
  if (qr) {
    const canvas = node('canvas');
    canvas.width = canvas.height = 198;
    canvas.setAttribute('aria-label','Kod QR tiket');
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0,0,198,198);
    ctx.fillStyle = '#000';
    ticketMatrix(qr).forEach((line,y) => line.forEach((dark,x) => {
      if (dark) ctx.fillRect((x+4)*6,(y+4)*6,6,6);
    }));
    body.append(canvas,node('p',qr));
  }
  modal.showModal();
}
const rosterColumns = [['Bil',(row,n) => n + 1],['Nama',row => row.name],['Jenis',row => row.dependant ? 'Tanggungan' : 'Utama'],
  ['Yuran',row => money(row.fee)],['Bayaran',row => row.simulatedAt ? 'Simulasi berjaya' : 'Menunggu'],
  ['Resit',row => row.receipt || ''],['Hadir',row => row.attendedAt || ''],['Sijil',row => row.certificate || ''],['ID',row => row.id]];
function csvCell(value) {
  let text = String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = "'" + text;
  return /[",\r\n]/.test(text) ? '"' + text.replaceAll('"','""') + '"' : text;
}
function downloadRoster(event, rows) {
  const lines = [rosterColumns.map(([title]) => title), ...rows.map((row,n) => rosterColumns.map(([,value]) => value(row,n)))];
  const blob = new Blob(['\ufeff' + lines.map(line => line.map(csvCell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'});
  const link = node('a');
  link.href = URL.createObjectURL(blob);
  link.download = 'SIM-peserta-' + event.id + '-' + new Date().toISOString().slice(0,10) + '.csv';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href),1000);
}
async function showRoster(event) {
  if (busy) return;
  const session = generation;
  busy = true;
  loading('Memuatkan senarai peserta…');
  try {
    const {registrations:rows} = await api({action:'roster',program:event.id});
    if (session !== generation) return;
    announce('');
    armIdleTimer();
    const body = get('#document-body');
    const heading = node('h2','Senarai peserta');
    heading.id = 'document-title';
    const paid = rows.filter(row => row.simulatedAt).length;
    const attended = rows.filter(row => row.attendedAt).length;
    body.replaceChildren(node('p','SL EVENTHUB · DATA SIMULASI','tag'),heading,
      node('p',event.name + ' · ' + event.date),
      node('p','Jumlah ' + rows.length + ' · Bayaran simulasi ' + paid + ' · Hadir ' + attended,'muted'));
    if (!rows.length) body.append(node('p','Belum ada pendaftaran.'));
    else {
      const wrap = node('div',undefined,'roster');
      const table = node('table');
      const head = node('tr');
      for (const [title] of rosterColumns.slice(0,-1)) head.append(node('th',title));
      table.append(head);
      rows.forEach((row,n) => {
        const line = node('tr');
        for (const [,value] of rosterColumns.slice(0,-1)) line.append(node('td',String(value(row,n))));
        table.append(line);
      });
      wrap.append(table);
      body.append(wrap,button('Muat turun CSV',() => downloadRoster(event,rows),'soft'));
    }
    modal.showModal();
  } catch (error) {
    if (session === generation) showFeedback(error.message,true);
  } finally {
    busy = false;
  }
}
function participantView(list) {
  for (const event of dashboard.programs) {
    const rows = dashboard.registrations.filter(item => item.program === event.id);
    const box = card(event.name, event.date + ' · ' + money(event.fee));
    list.append(box);
    if (event.open) {
      const dependant = rows.length ? newId() : undefined;
      box.append(form([['name', rows.length ? 'Nama peserta tanggungan' : 'Nama peserta simulasi', 'text']],
        rows.length ? 'Daftar tanggungan' : 'Daftar', values =>
          run({action:'register',program:event.id,dependant,...values},'Pendaftaran simulasi diterima.')));
    } else if (!rows.length) {
      box.append(node('p','Pendaftaran ditutup.'));
    }
    for (const row of rows) {
      box.append(node('p',row.name + ' · ' + (row.simulatedAt ? 'Simulasi berjaya' : 'Menunggu simulasi')));
      const actions = node('div',undefined,'actions');
      box.append(actions);
      if (!row.simulatedAt) {
        for (const [outcome,label] of [['success','Simulasi berjaya'],['failure','Simulasi gagal']]) {
          actions.append(button(label, () => run({action:'simulate',program:event.id,id:row.id,outcome},
            result => result.registration.simulatedAt ? 'Bayaran simulasi direkodkan.' : 'Percubaan simulasi gagal direkodkan.'),
            outcome === 'failure' ? 'soft' : ''));
        }
        continue;
      }
      actions.append(button('eResit',() => showDocument('eResit simulasi',event,row,[row.receipt,money(row.fee),row.simulatedAt])),
        button('Tiket QR',() => showDocument('Tiket check-in',event,row,[],row.qr)));
      if (row.certificate) actions.append(button('eSijil',() => showDocument('Sijil penyertaan',event,row,[row.certificate])));
    }
  }
}
async function scan(box, video, onScan) {
  const session = generation;
  try {
    const detector = new BarcodeDetector({formats:['qr_code']});
    const camera = await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});
    if (!box.isConnected || session !== generation || stream) {
      camera.getTracks().forEach(track => track.stop());
      return;
    }
    stream = camera;
    video.srcObject = stream;
    video.hidden = false;
    await video.play();
    while (stream === camera && box.isConnected) {
      const codes = await detector.detect(video);
      const ticket = codes.find(code => /^[a-f0-9]{24}$/.test(code.rawValue));
      if (ticket) {
        stopCamera();
        video.hidden = true;
        onScan(ticket.rawValue);
        return;
      }
      await new Promise(resolve => setTimeout(resolve,200));
    }
  } catch (_) {
    if (session === generation && box.isConnected) {
      stopCamera();
      video.hidden = true;
      announce('Imbasan kamera tidak tersedia. Masukkan kod tiket secara manual.',true);
    }
  }
}
function staffView(list) {
  for (const event of dashboard.programs.filter(item => dashboard.staffPrograms.includes(item.id))) {
    const box = card(event.name,event.date);
    const check = qr => run({action:'checkIn',program:event.id,qr:qr.trim()},
      result => result.name + (result.already ? ' sudah check-in.' : ' berjaya check-in.'));
    const video = node('video');
    video.hidden = true;
    video.muted = true;
    video.playsInline = true;
    const actions = node('div',undefined,'actions');
    if ('BarcodeDetector' in window && navigator.mediaDevices) {
      actions.append(button('Imbas QR',() => { if (!stream) scan(box,video,check); }),
        button('Henti kamera',() => { stopCamera(); video.hidden = true; },'soft'));
    }
    actions.append(button('Senarai peserta',() => showRoster(event),'soft'));
    box.append(form([['qr','Kod tiket 24 aksara','text']],'Check-in', values => check(values.qr)),actions,video);
    list.append(box);
  }
}
function adminView(list) {
  const creation = card('Program baharu','Program bermula dengan pendaftaran ditutup.');
  creation.append(form([['program','ID program','text'],['name','Nama program','text'],['date','Tarikh program','date'],
    ['fee','Yuran dalam sen','number']], 'Cipta program', values =>
    run({action:'createProgram',...values,fee:Number(values.fee)},'Program dicipta.')));
  list.append(creation);
  for (const event of dashboard.programs) {
    const box = card(event.name,event.date + ' · ' + money(event.fee));
    box.append(button(event.open ? 'Tutup pendaftaran' : 'Buka pendaftaran', () =>
      run({action:'setOpen',program:event.id,open:!event.open},'Status pendaftaran dikemas kini.')),
      button('Senarai peserta',() => showRoster(event),'soft'));
    const accessFields = [['subject','ID akaun urusetia','text','']];
    for (const grant of [true,false]) {
      box.append(form(accessFields,grant ? 'Berikan akses' : 'Tarik akses', values =>
        run({action:'setStaff',program:event.id,grant,...values},'Akses urusetia dikemas kini.')));
    }
    list.append(box);
  }
  const log = card('Jejak audit');
  if (!dashboard.audit.length) log.append(node('p','Belum ada tindakan direkodkan.'));
  const entries = node('ul');
  for (const row of dashboard.audit) entries.append(node('li',row.time + ' · ' + row.event + ' · ' + row.program));
  log.append(entries);
  list.append(log);
}
function render() {
  stopCamera();
  portals.hidden = false;
  for (const item of portals.querySelectorAll('button')) {
    item.hidden = (dashboard.admin && item.dataset.portal === 'participant') || (item.dataset.portal === 'admin' && !dashboard.admin) ||
      (item.dataset.portal === 'staff' && !dashboard.staffPrograms.length);
    item.setAttribute('aria-current',String(item.dataset.portal === active));
  }
  const list = node('div',undefined,'cards');
  content.replaceChildren(dashboardStats(), list);
  if (!dashboard.admin && dashboard.subject) content.prepend(node('p','ID akaun untuk urusetia: ' + dashboard.subject,'muted'));
  ({participant:participantView,staff:staffView,admin:adminView})[active](list);
  if (!list.children.length) list.append(node('p','Tiada program tersedia.'));
}
portals.addEventListener('click', event => {
  const key = event.target.dataset.portal;
  if (key) {
    active = key;
    render();
  }
});
get('#feedback-close').addEventListener('click', () => feedback.close());
get('#close').addEventListener('click',() => modal.close());
get('#print').addEventListener('click',() => window.print());
window.addEventListener('pagehide',stopCamera);
function armIdleTimer() {
  clearTimeout(idleTimer);
  if (credential) idleTimer = setTimeout(() => endSession(true), idleMs);
}

function endSession(expired = false) {
  generation++;
  clearTimeout(idleTimer);
  stopCamera();
  credential = undefined;
  dashboard = undefined;
  portals.hidden = true;
  if (modal.open) modal.close();
  if (feedback.open) feedback.close();
  content.setAttribute('aria-busy','false');
  renderLogin();
  announce(expired ? 'Sesi tamat. Sila log masuk semula.' : '');
}

function enterSession(result) {
  credential = result.token;
  idleMs = result.idleMs;
  active = loginPortal === 'admin' ? 'admin' : 'participant';
  identity.replaceChildren(button('Log keluar', () => {
    const token = credential;
    endSession();
    server({action:'logout'},token).catch(() => {});
  },'soft'));
  armIdleTimer();
  return run(null);
}

function renderLogin() {
  identity.replaceChildren();
  const panel = card(loginPortal === 'admin' ? 'Log masuk Admin' : 'Log masuk Peserta');
  panel.classList.add('login-panel');
  content.replaceChildren(panel);
  const actions = node('div',undefined,'actions');
  const switchPortal = button(loginPortal === 'admin' ? 'Portal Peserta' : 'Portal Admin', () => {
    loginPortal = loginPortal === 'admin' ? 'participant' : 'admin';
    announce('');
    renderLogin();
  },'soft');
  actions.append(switchPortal);
  panel.append(actions);
  const googleButton = node('div');
  panel.append(googleButton);
  if (window.google?.accounts?.id) {
    google.accounts.id.renderButton(googleButton,{type:'standard',text:'signin_with',theme:'outline'});
  } else {
    googleButton.textContent = 'Google Sign-In belum tersedia.';
  }

  if (loginPortal === 'admin') return;
  let email = '';
  let resendAt = 0;
  let expiresAt = 0;
  const timer = node('p',undefined,'otp-timer');
  const otp = form([['code','Kod OTP 6 digit','text']], 'Sahkan OTP', values =>
    submitAuth({action:'verifyOtp',portal:'participant',email,code:values.code},enterSession));
  const field = otp.elements.code;
  field.maxLength = 6;
  field.pattern = '[0-9]{6}';
  field.inputMode = 'numeric';
  field.autocomplete = 'one-time-code';
  otp.hidden = true;
  const request = form([['email','E-mel peserta','email']], 'Hantar OTP', values =>
    submitAuth({action:'requestOtp',portal:'participant',email:values.email}, result => {
      email = values.email;
      otp.hidden = false;
      field.value = '';
      resendAt = Date.now() + result.resendIn * 1000;
      expiresAt = Date.now() + result.expiresIn * 1000;
      request.elements.email.readOnly = true;
      tick();
      showFeedback('Kod dihantar. Semak peti masuk e-mel anda.');
    }));
  const resend = request.querySelector('button');
  const verify = otp.querySelector('button');
  function tick() {
    if (!panel.isConnected || !expiresAt) return;
    const now = Date.now();
    const left = Math.max(0,Math.ceil((expiresAt - now) / 1000));
    const cooldown = Math.max(0,Math.ceil((resendAt - now) / 1000));
    timer.textContent = left ? 'Kod tamat dalam ' + Math.floor(left / 60) + ':' + String(left % 60).padStart(2,'0') : 'Kod sudah tamat.';
    resend.disabled = cooldown > 0;
    resend.textContent = cooldown ? 'Hantar semula (' + cooldown + 's)' : 'Hantar semula OTP';
    verify.disabled = left === 0;
    clearTimeout(tick.timeout);
    if (left || cooldown) tick.timeout = setTimeout(tick,250);
  }
  panel.append(request,timer,otp);
}

async function submitAuth(input, onSuccess, token) {
  if (busy || content.getAttribute('aria-busy') === 'true') return;
  content.inert = true;
  loading('Mengesahkan identiti…');
  try {
    const result = await server(input,token);
    content.inert = false;
    content.setAttribute('aria-busy','false');
    announce('');
    await onSuccess(result);
  } catch (error) {
    showFeedback(error.message,true);
  } finally {
    content.inert = false;
    content.setAttribute('aria-busy','false');
  }
}

function startGoogle() {
  const loader = node('script');
  loader.src = 'https://accounts.google.com/gsi/client';
  loader.onload = () => {
    google.accounts.id.initialize({client_id:config.clientId,callback:response => {
      submitAuth({action:'googleLogin',portal:loginPortal},enterSession,response.credential);
    },auto_select:false});
    renderLogin();
    content.setAttribute('aria-busy','false');
    announce('');
  };
  loader.onerror = () => {
    renderLogin();
    content.setAttribute('aria-busy','false');
    announce('Google Sign-In gagal dimuatkan.',true);
  };
  document.head.append(loader);
}
async function init() {
  loading('Memuatkan portal…');
  try {
    const response = await fetch('./staging-config.json',{cache:'no-store'});
    if (response.ok) {
      const value = await response.json();
      if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(value.endpoint) ||
          !/^[\w-]+\.apps\.googleusercontent\.com$/.test(value.clientId)) throw new Error('Konfigurasi SL EventHub tidak sah.');
      config = value;
    } else {
      throw new Error('Konfigurasi SL EventHub tidak dapat dimuatkan.');
    }
  } catch (error) {
    content.replaceChildren(button('Cuba lagi', () => window.location.reload(), 'soft'));
    content.setAttribute('aria-busy', 'false');
    announce(error.message, true);
    return;
  }
  startGoogle();
}
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
init();
