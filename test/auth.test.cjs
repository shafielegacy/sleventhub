const test = require('node:test');
const assert = require('node:assert/strict');
const {createContext,runInContext} = require('node:vm');
const {readFileSync} = require('node:fs');
const {createHmac,randomUUID} = require('node:crypto');

function fixture() {
  const context = createContext({
    Utilities:{
      getUuid:randomUUID,
      computeHmacSha256Signature:(message,key) => Array.from(createHmac('sha256',key).update(message).digest())
    }
  });
  for (const file of ['site/engine.js','gas/Backend.gs']) runInContext(readFileSync(file,'utf8'),context);
  const state = runInContext('EventHub.initial()',context);
  const config = {authKey:'a'.repeat(64),adminSub:'123456789'};
  const email = 'shafielegacykelasmengaji@gmail.com';
  const claims = {email,sub:config.adminSub};
  const at = 1_800_000_000_000;
  const cache = new Map();
  const store = {
    get:key => cache.has(key) ? JSON.parse(cache.get(key)) : null,
    put:(key,value) => { cache.set(key,JSON.stringify(value)); },
    remove:key => { cache.delete(key); }
  };
  function call(input,{token,google=null,offset=0} = {}) {
    return context.dispatch_(state,config,token,input,google,at + offset,store);
  }
  return {state,email,claims,call,cache,context};
}

test('OTP cooldown, expiry, limits, one-time verification and account linking', () => {
  const {email,claims,call,state,cache} = fixture();
  const request = {action:'requestOtp',portal:'participant',email};
  const verify = {action:'verifyOtp',portal:'participant',email};
  const first = call(request);
  assert.match(first.mail.code,/^\d{6}$/);
  assert.ok(call(request,{offset:59999}).error);
  const entry = JSON.parse([...cache].find(([key]) => key.startsWith('otp:') && key !== 'otp:sent')[1]);
  assert.equal(entry.digest.length,64);
  assert.ok(!Object.hasOwn(entry,'code'));
  assert.ok(call({...verify,code:first.mail.code},{offset:300000}).error);

  const second = call(request,{offset:300001});
  const wrong = second.mail.code === '123456' ? '654321' : '123456';
  for (let n = 0; n < 5; n++) assert.ok(call({...verify,code:wrong},{offset:300002}).error);
  assert.ok(call({...verify,code:second.mail.code},{offset:300003}).error);

  const third = call(request,{offset:360001});
  const matched = call({...verify,code:third.mail.code},{offset:360002});
  assert.ok(matched.result.token);
  assert.ok(call({...verify,code:third.mail.code},{offset:360003}).error);
  assert.ok(call(request,{offset:420001}).error);
  const program = 'legasi-akhir-2027';
  call({action:'register',program,name:'Peserta Sintetik'},{token:matched.result.token,offset:360004});
  const google = call({action:'googleLogin',portal:'participant'},{google:claims,offset:360005});
  assert.equal(call({action:'dashboard'},{token:google.result.token,offset:360006}).result.registrations.length,1);
  assert.ok(call({action:'dashboard'},{token:matched.result.token,offset:3600004 + 360000}).sessionExpired);
});

test('only the named Google subject and email get an admin session', () => {
  const {email,claims,call,state} = fixture();
  const login = {action:'googleLogin',portal:'admin'};
  assert.ok(call(login,{google:{...claims,email:'other@gmail.com'}}).error);
  assert.ok(call(login,{google:{...claims,sub:'987654321'}}).error);
  assert.ok(call({action:'requestOtp',portal:'admin',email}).error);
  const {token} = call(login,{google:claims}).result;
  assert.equal(call({action:'dashboard'},{token,offset:1}).result.admin,true);
  assert.ok(state.audit.some(row => row.event === 'adminRequest' && row.record === 'dashboard'));
  assert.ok(call({action:'register'},{token,offset:2}).error);
  assert.ok(call({action:'dashboard'},{token,offset:1800001}).sessionExpired);
});

test('dependants remain scoped to the participant; OTP never grants staff or admin', () => {
  const {email,claims,call} = fixture();
  const request = call({action:'requestOtp',portal:'participant',email});
  const first = call({action:'verifyOtp',portal:'participant',email,code:request.mail.code}).result.token;
  const second = call({action:'googleLogin',portal:'participant'},{
    google:{...claims,email:'second@gmail.com',sub:'111111111'}
  }).result.token;
  const program = 'legasi-akhir-2027';
  const input = {action:'register',program,name:'Tanggungan Sintetik',dependant:'a'.repeat(24)};
  const row = call(input,{token:first}).result.registration;
  assert.equal(call(input,{token:first}).result.registration.id,row.id);
  assert.equal(call({action:'dashboard'},{token:second}).result.registrations.length,0);
  assert.ok(call({action:'simulate',program,id:row.id,outcome:'success'},{token:second}).error);
  assert.ok(call({action:'setOpen',program,open:false},{token:first}).error);
  assert.ok(call({action:'checkIn',program,qr:'a'.repeat(24)},{token:first}).error);
  call({action:'logout'},{token:first});
  assert.ok(call({action:'dashboard'},{token:first}).sessionExpired);
});

test('sessions and OTP stay out of the snapshot; a participant dashboard does not change it', () => {
  const {email,call,state} = fixture();
  state.auth = {sessions:{},otp:{},sent:[]};
  const code = call({action:'requestOtp',portal:'participant',email}).mail.code;
  const {token} = call({action:'verifyOtp',portal:'participant',email,code}).result;
  assert.ok(!Object.hasOwn(state,'auth'));
  const before = JSON.stringify(state);
  call({action:'dashboard'},{token,offset:1});
  assert.equal(JSON.stringify(state),before);
});

test('audit is moved to the Audit tab and the snapshot keeps only the latest entries', () => {
  const {context,state} = fixture();
  for (let n = 0; n < 120; n++) state.audit.push({time:'t' + n,actor:'a',event:'adminRequest',program:'=HYPERLINK(1)',record:'dashboard'});
  const rows = context.takeAudit_(state,100);
  assert.equal(rows.length,20);
  assert.deepEqual([...rows[0]],['t100','a','adminRequest',"'=HYPERLINK(1)",'dashboard']);
  assert.equal(state.audit.length,50);
  assert.equal(state.audit.at(-1).time,'t119');
});
