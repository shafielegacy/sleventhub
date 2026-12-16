'use strict';
const get = selector => document.querySelector(selector);
const identity = get('#identity');
const content = get('#content');
const status = get('#status');
const portals = get('#portals');
const modal = get('#document');
const participant = {sub:'demo-participant',admin:false};
const demoAccounts = {
  participant, staff:{sub:'demo-staff',admin:false}, admin:{sub:'demo-admin',admin:true}
};
let demo = EventHub.initial();
demo.staff.push({subject:'demo-staff',program:'legasi-akhir-2027'});
let config, credential, actor, active = 'participant', dashboard, busy = false, stream;
let generation = 0;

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
  if (!config) {
    return EventHub.execute(demo,actor,input,{environment:'staging',now:new Date().toISOString(),id:newId});
  }
  const response = await fetch(config.endpoint,{
    method:'POST', credentials:'omit', redirect:'follow',
    headers:{'Content-Type':'text/plain;charset=utf-8'}, body:JSON.stringify({token:credential,input})
  });
  if (!response.ok) throw new Error('Staging tidak dapat dihubungi.');
  const payload = await response.json();
  if (!payload.ok) throw new Error(payload.error);
  return payload.result;
}
async function run(input, message) {
  if (busy) return;
  const session = generation;
  busy = true;
  portals.inert = true;
  content.inert = true;
  announce('Sedang memproses…');
  try {
    const result = input ? await api(input) : {};
    if (session !== generation) return;
    dashboard = await api({action:'dashboard'});
    if (session !== generation) return;
    render();
    announce(typeof message === 'function' ? message(result) : message || '');
  } catch (error) {
    if (session === generation) announce(error.message,true);
  } finally {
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
  body.replaceChildren(node('p','SL EVENTHUB · DOKUMEN SIMULASI','tag'),node('h2',title),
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
function participantView(list) {
  for (const event of dashboard.programs) {
    const row = dashboard.registrations.find(item => item.program === event.id);
    const box = card(event.name,event.date + ' · ' + money(event.fee));
    list.append(box);
    if (!row) {
      if (event.open) box.append(form([['name','Nama peserta ujian','text']], 'Daftar', values =>
        run({action:'register',program:event.id,...values},'Pendaftaran ujian diterima.')));
      else box.append(node('p','Pendaftaran ditutup.'));
      continue;
    }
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
      run({action:'setOpen',program:event.id,open:!event.open},'Status pendaftaran dikemas kini.')));
    const accessFields = [['subject','ID akaun urusetia','text',config ? '' : 'demo-staff']];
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
    item.hidden = (item.dataset.portal === 'admin' && !dashboard.admin) ||
      (item.dataset.portal === 'staff' && !dashboard.staffPrograms.length);
    item.setAttribute('aria-current',String(item.dataset.portal === active));
  }
  const list = node('div',undefined,'cards');
  content.replaceChildren(list);
  if (config) content.prepend(node('p','ID akaun untuk urusetia: ' + dashboard.subject,'muted'));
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
get('#close').addEventListener('click',() => modal.close());
get('#print').addEventListener('click',() => window.print());
window.addEventListener('pagehide',stopCamera);
function startDemo() {
  get('#environment').textContent = 'DEMO STAGING · DATA SINTETIK';
  const switcher = node('select');
  switcher.setAttribute('aria-label','Akaun demo');
  for (const [id,label] of [['participant','Peserta demo'],['staff','Urusetia demo'],['admin','Master Admin demo']]) {
    const option = node('option',label);
    option.value = id;
    switcher.append(option);
  }
  function select() {
    actor = demoAccounts[switcher.value];
    active = switcher.value;
    if (active === 'staff' && !demo.staff.some(row => row.subject === actor.sub)) active = 'participant';
    run(null);
  }
  identity.replaceChildren(switcher);
  switcher.addEventListener('change',select);
  select();
}
function startGoogle() {
  const loader = node('script');
  loader.src = 'https://accounts.google.com/gsi/client';
  loader.onload = () => {
    google.accounts.id.initialize({client_id:config.clientId,callback:response => {
      credential = response.credential;
      active = 'participant';
      const signOut = button('Log keluar',() => {
        generation++;
        stopCamera();
        credential = undefined;
        dashboard = undefined;
        portals.hidden = true;
        content.replaceChildren();
        announce('');
        identity.replaceChildren(signIn);
        google.accounts.id.disableAutoSelect();
      },'soft');
      identity.replaceChildren(signOut);
      run(null);
    },auto_select:false});
    const signIn = node('div');
    google.accounts.id.renderButton(signIn,{type:'standard',text:'signin_with',theme:'outline'});
    identity.replaceChildren(signIn);
  };
  loader.onerror = () => announce('Google Sign-In gagal dimuatkan.',true);
  document.head.append(loader);
}
async function init() {
  try {
    const response = await fetch('./staging-config.json',{cache:'no-store'});
    if (response.ok) {
      const value = await response.json();
      if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(value.endpoint) ||
          !/^[\w-]+\.apps\.googleusercontent\.com$/.test(value.clientId)) throw new Error('Konfigurasi staging tidak sah.');
      config = value;
    } else if (response.status !== 404) {
      throw new Error('Konfigurasi staging tidak dapat dimuatkan.');
    }
  } catch (error) {
    announce(error.message,true);
    return;
  }
  if (config) startGoogle();
  else startDemo();
}
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
init();
