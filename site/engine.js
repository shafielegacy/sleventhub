/* Shared staging domain logic. Every caller supplies an authenticated actor. */
const EventHub = (() => {
  const initial = () => ({
    programs: [{id:'legasi-akhir-2027', name:'Legasi Akhir 2027', date:'2027-01-23', fee:7000, open:true}],
    staff: [], registrations: [], audit: []
  });
  const reject = message => { throw new Error(message); };
  const clean = (input, limit) => {
    if (typeof input !== 'string' || !input.trim() || input.trim().length > limit ||
        /[\u0000-\u001f\u007f]/u.test(input)) reject('Maklumat tidak sah.');
    return input.trim();
  };
  const admin = actor => { if (!actor.admin) reject('Akses Master Admin diperlukan.'); };
  const allowed = (state, actor, program) => actor.admin ||
    state.staff.some(item => item.subject === (actor.googleSub || actor.sub) && item.program === program);
  const find = (items, predicate) => items.find(predicate) || reject('Rekod tidak ditemui.');
  const summary = ({id, name, program, fee, simulatedAt, receipt, attendedAt, certificate, qr}) =>
    ({id, name, program, fee, simulatedAt, receipt, attendedAt, certificate, qr});
  const providers = {
    mock: { settle(outcome, now, id) {
      if (outcome !== 'success' && outcome !== 'failure') reject('Keputusan simulasi tidak sah.');
      return outcome === 'success' ? {simulatedAt:now, receipt:'SIM-R-' + id()} : {};
    }}
  };
  function execute(state, actor, input, services) {
    if (services.environment !== 'staging' || !actor?.sub) reject('Akses staging diperlukan.');
    const {now, id} = services;
    const {action, program} = input;
    const audit = (event, scope, record) => {
      state.audit.push({time:now, actor:actor.sub, event, program:scope, record});
    };
    if (action === 'dashboard') return {
      programs:state.programs.filter(item => item.open || actor.admin || allowed(state, actor, item.id) ||
        state.registrations.some(row => row.owner === actor.sub && row.program === item.id)),
      registrations:state.registrations.filter(row => row.owner === actor.sub).map(summary),
      staffPrograms:state.programs.filter(item => allowed(state, actor, item.id)).map(item => item.id),
      admin:actor.admin, subject:actor.googleSub || '',
      audit:actor.admin ? state.audit.slice(-50).reverse().map(({time,event,program,record}) => ({time,event,program,record})) : []
    };
    if (action === 'createProgram') {
      admin(actor);
      const key = clean(program, 60);
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(key) || state.programs.some(item => item.id === key)) reject('ID program tidak sah atau sudah digunakan.');
      const date = clean(input.date, 10);
      const when = new Date(date);
      if (!/^20\d{2}-\d\d-\d\d$/.test(date) || Number.isNaN(+when) || when.toISOString().slice(0,10) !== date) reject('Tarikh program tidak sah.');
      if (!Number.isSafeInteger(input.fee) || input.fee < 0 || input.fee > 10000000) reject('Yuran dalam sen tidak sah.');
      state.programs.push({id:key, name:clean(input.name,120), date, fee:input.fee, open:false});
      audit(action,key,key);
      return {changed:true};
    }
    const event = find(state.programs, item => item.id === program);
    if (action === 'setOpen') {
      admin(actor);
      if (typeof input.open !== 'boolean') reject('Status pendaftaran tidak sah.');
      if (event.open === input.open) return {};
      event.open = input.open;
      audit(action,program,program);
      return {changed:true};
    }
    if (action === 'setStaff') {
      admin(actor);
      const subject = clean(input.subject, 128);
      if (!/^(?:[0-9]{8,128}|demo-staff)$/.test(subject) || typeof input.grant !== 'boolean') reject('ID Google atau pilihan akses tidak sah.');
      const previous = state.staff.some(item => item.subject === subject && item.program === program);
      if (previous === input.grant) return {};
      state.staff = state.staff.filter(item => item.subject !== subject || item.program !== program);
      if (input.grant) state.staff.push({subject,program});
      audit(action,program,subject);
      return {changed:true};
    }
    if (action === 'register') {
      const dependant = input.dependant;
      if (dependant !== undefined && !/^[a-f0-9]{24}$/.test(dependant)) reject('ID tanggungan tidak sah.');
      const existing = state.registrations.find(row => row.owner === actor.sub && row.program === program && row.dependant === dependant);
      if (existing) return {registration:summary(existing)};
      if (!event.open) reject('Pendaftaran ditutup.');
      const row = {id:id(), owner:actor.sub, program, dependant, name:clean(input.name,120), fee:event.fee};
      state.registrations.push(row);
      audit(action,program,row.id);
      return {changed:true, registration:summary(row)};
    }
    if (action === 'simulate') {
      const row = find(state.registrations, item => item.program === program && item.id === input.id && item.owner === actor.sub);
      if (row.simulatedAt) return {registration:summary(row)};
      const result = providers.mock.settle(input.outcome, now, id);
      Object.assign(row, result);
      if (result.simulatedAt) row.qr = id();
      audit(result.simulatedAt ? 'mockSuccess' : 'mockFailure',program,row.id);
      return {changed:true, registration:summary(row)};
    }
    if (action === 'roster') {
      if (!allowed(state,actor,program)) reject('Akses urusetia program diperlukan.');
      return {registrations:state.registrations.filter(row => row.program === program)
        .map(({id, name, fee, dependant, simulatedAt, receipt, attendedAt, certificate}) =>
          ({id, name, fee, dependant:Boolean(dependant), simulatedAt, receipt, attendedAt, certificate}))};
    }
    if (action === 'checkIn') {
      if (!allowed(state,actor,program)) reject('Akses urusetia program diperlukan.');
      const row = find(state.registrations, item => item.program === program && item.qr && item.qr === input.qr);
      if (row.attendedAt) return {name:row.name, already:true};
      row.attendedAt = now;
      row.certificate = 'SIM-S-' + id();
      audit(action,program,row.id);
      return {changed:true, name:row.name};
    }
    reject('Tindakan tidak sah.');
  }
  return {initial,execute};
})();
if (typeof module !== 'undefined') module.exports = EventHub;
