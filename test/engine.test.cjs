const {test} = require('node:test');
const assert = require('node:assert/strict');
const {initial, execute} = require('../site/engine.js');
const ticketMatrix = require('../site/qr.js');

const participant = {sub:'111111111',admin:false};
const other = {sub:'222222222',admin:false};
const admin = {sub:'333333333',admin:true};
const program = 'legasi-akhir-2027';
function setup() {
  const state = initial();
  let seq = 0;
  const services = {
    environment:'staging',now:'2027-01-23T01:00:00Z',
    id:() => (++seq).toString(16).padStart(24,'a')
  };
  const call = (actor,action,extra={}) => execute(state,actor,{action,program,...extra},services);
  return {state,call,services};
}

test('Legasi Akhir has the approved date and price in sen', () => {
  assert.deepEqual(initial().programs[0], {id:program,name:'Legasi Akhir 2027',date:'2027-01-23',fee:7000,open:true});
});
test('registration → mock success → receipt and ticket → check-in → certificate', () => {
  const {state,call} = setup();
  const {registration} = call(participant,'register',{name:'Peserta Ujian',fee:1});
  assert.equal(registration.fee,7000);
  assert.equal(call(participant,'register',{name:'Nama kedua'}).registration.id,registration.id);
  assert.equal(call(participant,'simulate',{id:registration.id,outcome:'failure'}).registration.receipt,undefined);
  assert.throws(() => call(other,'simulate',{id:registration.id,outcome:'success'}),/tidak ditemui/);
  const paid = call(participant,'simulate',{id:registration.id,outcome:'success'}).registration;
  assert.match(paid.receipt,/^SIM-R-/);
  assert.match(paid.qr,/^[0-9a-f]{24}$/);
  assert.equal(paid.certificate,undefined);
  assert.equal(call(participant,'simulate',{id:registration.id,outcome:'success'}).registration.receipt,paid.receipt);
  assert.throws(() => call(other,'checkIn',{qr:paid.qr}),/urusetia/);
  call(admin,'setStaff',{subject:other.sub,grant:true});
  assert.equal(call(other,'checkIn',{qr:paid.qr}).name,'Peserta Ujian');
  assert.equal(call(other,'checkIn',{qr:paid.qr}).already,true);
  assert.match(call(participant,'dashboard').registrations[0].certificate,/^SIM-S-/);
  assert.deepEqual(call(other,'dashboard').registrations,[]);
  assert.deepEqual(state.audit.map(entry => entry.event),['register','mockFailure','mockSuccess','setStaff','checkIn']);
});
test('staff access is scoped and revoked immediately', () => {
  const {call} = setup();
  const second = {program:'event-two',name:'Program Ujian Kedua',date:'2027-02-01',fee:1234};
  assert.throws(() => call(other,'createProgram',second),/Master Admin/);
  call(admin,'createProgram',second);
  assert.throws(() => call(other,'register',{...second,name:'Peserta'}),/ditutup/);
  call(admin,'setOpen',{program:second.program,open:true});
  const {registration} = call(participant,'register',{program:second.program,name:'Peserta'});
  const paid = call(participant,'simulate',{program:second.program,id:registration.id,outcome:'success'}).registration;
  call(admin,'setStaff',{subject:other.sub,grant:true});
  assert.throws(() => call(other,'checkIn',{program:second.program,qr:paid.qr}),/urusetia/);
  assert.throws(() => call(other,'checkIn',{qr:paid.qr}),/tidak ditemui/);
  call(admin,'setStaff',{subject:other.sub,grant:false});
  assert.deepEqual(call(other,'dashboard').staffPrograms,[]);
});
test('staging boundary rejects unauthenticated and non-staging callers', () => {
  const {call,services} = setup();
  assert.throws(() => call(null,'dashboard'),/Akses staging/);
  services.environment = 'production';
  assert.throws(() => call(admin,'dashboard'),/Akses staging/);
});
test('program validation rejects impossible dates and fractional sen', () => {
  const {call} = setup();
  const payload = {program:'event-two',name:'Program Ujian',date:'2027-02-30',fee:7000};
  assert.throws(() => call(admin,'createProgram',payload),/Tarikh/);
  assert.throws(() => call(admin,'createProgram',{...payload,date:'2027-02-28',fee:2.5}),/sen/);
});
test('ticket matrix has the expected size and accepts only staging ticket identifiers', () => {
  const qr = ticketMatrix('0123456789abcdef01234567');
  assert.equal(qr.length,25);
  assert.ok(qr.every(row => row.length === 25 && row.every(value => typeof value === 'boolean')));
  assert.deepEqual(qr[0].slice(0,8),[true,true,true,true,true,true,true,false]);
  assert.throws(() => ticketMatrix('https://example.test'),/tidak sah/);
});
test('roster is limited to staff of the program and hides owners and tickets', () => {
  const {call} = setup();
  const {registration} = call(participant,'register',{name:'Peserta Ujian'});
  call(participant,'register',{name:'Anak Ujian',dependant:'b'.repeat(24)});
  call(participant,'simulate',{id:registration.id,outcome:'success'});
  assert.throws(() => call(other,'roster'),/urusetia/);
  assert.throws(() => call(participant,'roster'),/urusetia/);
  call(admin,'setStaff',{subject:other.sub,grant:true});
  const rows = call(other,'roster').registrations;
  assert.equal(rows.length,2);
  assert.deepEqual(rows.map(row => row.dependant),[false,true]);
  assert.match(rows[0].receipt,/^SIM-R-/);
  assert.ok(rows.every(row => !('owner' in row) && !('qr' in row)));
  assert.equal(call(admin,'roster').registrations.length,2);
});
