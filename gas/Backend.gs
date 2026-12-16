const ADMIN_EMAIL = 'shafielegacykelasmengaji@gmail.com';
const MINUTE = 60000;
const OTP_ERROR = 'Kod OTP tidak sah atau sudah tamat.';

function doGet() {
  return reply_({ok:true, mode:'simulation', service:'SL EventHub'});
}

function reply_(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(ContentService.MimeType.JSON);
}

function settings_() {
  const props = PropertiesService.getScriptProperties();
  const config = {
    environment:props.getProperty('ENVIRONMENT'),
    sheetId:props.getProperty('STAGING_SHEET_ID'),
    clientId:props.getProperty('GOOGLE_CLIENT_ID'),
    adminSub:props.getProperty('MASTER_ADMIN_SUB'),
    authKey:props.getProperty('AUTH_HMAC_KEY')
  };
  if (config.environment !== 'staging' || !config.sheetId || !config.clientId ||
      !config.authKey || !/^[a-f0-9]{64}$/.test(config.authKey)) {
    throw new Error('Konfigurasi pelayan belum lengkap.');
  }
  return config;
}

function email_(value) {
  const email = typeof value === 'string' ? value.trim().toLowerCase() : '';
  if (email.length > 254 || !/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(email)) return '';
  const [local, domain] = email.split('@');
  if (domain === 'gmail.com' || domain === 'googlemail.com') {
    const name = local.split('+')[0].replace(/\./g,'');
    return name ? name + '@gmail.com' : '';
  }
  return email;
}

function googleClaims_(token, config) {
  if (typeof token !== 'string' || token.length > 4096 || !/^[\w.-]+$/.test(token)) return null;
  const response = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(token), {muteHttpExceptions:true});
  if (response.getResponseCode() !== 200) return null;
  const claims = JSON.parse(response.getContentText());
  if (claims.aud !== config.clientId || !['accounts.google.com','https://accounts.google.com'].includes(claims.iss) ||
      !(Number(claims.exp) * 1000 > Date.now()) || !/^\d{8,128}$/.test(claims.sub || '') ||
      String(claims.email_verified) !== 'true' || !email_(claims.email)) return null;
  return claims;
}

function mac_(config, value) {
  return Utilities.computeHmacSha256Signature(value, config.authKey)
    .map(byte => (byte & 255).toString(16).padStart(2,'0')).join('');
}

function secret_(config, purpose) {
  return mac_(config, purpose + ':' + Utilities.getUuid() + ':' + Utilities.getUuid());
}

function equal_(first, second) {
  if (first.length !== second.length) return false;
  let difference = 0;
  for (let i = 0; i < first.length; i++) difference |= first.charCodeAt(i) ^ second.charCodeAt(i);
  return difference === 0;
}

function otpCode_(config) {
  let value;
  do { value = parseInt(secret_(config, 'otp').slice(0,8),16); } while (value >= 4294000000);
  return String(value % 1000000).padStart(6,'0');
}

function startSession_(auth, config, actor, now) {
  const token = secret_(config,'session');
  const idleMs = (actor.admin ? 30 : 60) * MINUTE;
  auth.sessions[mac_(config,'session:' + token)] = {...actor, expires:now + idleMs};
  return {result:{token, idleMs}};
}

function authenticateGoogle_(state, auth, config, claims, input, now) {
  if (!claims) return {error:'Identiti Google tidak dapat disahkan.'};
  const googleEmail = claims.email.toLowerCase();
  if (input.portal === 'admin') {
    if (googleEmail !== ADMIN_EMAIL || !config.adminSub || config.adminSub !== claims.sub) {
      return {error:'Akses admin tidak dibenarkan.'};
    }
    state.audit.push({time:new Date(now).toISOString(), actor:claims.sub, event:'adminLogin'});
    return startSession_(auth,config,{sub:claims.sub, googleSub:claims.sub, admin:true},now);
  }
  if (input.portal !== 'participant') return {error:'Portal tidak sah.'};
  // Google is authoritative for Gmail and hosted Workspace addresses.
  // For other addresses require current mailbox possession via OTP.
  if (!/@gmail\.com$/.test(googleEmail) && !claims.hd) {
    return {error:'Gunakan OTP untuk mengesahkan peti masuk e-mel ini.'};
  }
  const sub = mac_(config,'account:' + email_(googleEmail));
  for (const row of state.registrations) {
    if (row.owner === claims.sub) row.owner = sub;
  }
  return startSession_(auth,config,{sub, googleSub:claims.sub, admin:false},now);
}

function requestOtp_(auth, config, input, now) {
  const email = email_(input.email);
  if (!email || input.portal !== 'participant') return {error:'E-mel peserta tidak sah.'};
  const key = mac_(config,'account:' + email);
  const history = auth.otp[key]?.sends || [];
  if (history.length >= 3 || (history.length && now - history[history.length - 1] < MINUTE) ||
      auth.sent.length >= 25) return {error:'Had penghantaran OTP dicapai. Cuba lagi kemudian.'};
  const code = otpCode_(config);
  const salt = secret_(config,'salt');
  auth.otp[key] = {digest:mac_(config,'otp:' + key + ':' + salt + ':' + code),
    salt, expires:now + 5 * MINUTE, attempts:0, sends:[...history,now]};
  auth.sent.push(now);
  return {result:{expiresIn:300,resendIn:60}, mail:{email,code}};
}

function verifyOtp_(auth, config, input, now) {
  if (input.portal !== 'participant' || typeof input.code !== 'string' || !/^\d{6}$/.test(input.code)) return {error:OTP_ERROR};
  const email = email_(input.email);
  if (!email) return {error:OTP_ERROR};
  const key = mac_(config,'account:' + email);
  const entry = auth.otp[key];
  if (!entry?.digest || entry.expires <= now || entry.attempts >= 5) return {error:OTP_ERROR};
  entry.attempts++;
  const actual = mac_(config,'otp:' + key + ':' + entry.salt + ':' + input.code);
  if (!equal_(entry.digest,actual)) return {error:OTP_ERROR};
  delete entry.digest;
  delete entry.salt;
  return startSession_(auth,config,{sub:key,admin:false},now);
}

function dispatch_(state, config, token, input, claims, now) {
  if (!state.auth) state.auth = {sessions:{},otp:{},sent:[]};
  const auth = state.auth;
  for (const key of Object.keys(auth.sessions)) {
    if (auth.sessions[key].expires <= now) delete auth.sessions[key];
  }
  for (const [key, entry] of Object.entries(auth.otp)) {
    entry.sends = entry.sends.filter(sent => sent > now - 15 * MINUTE);
    if (!entry.sends.length) delete auth.otp[key];
  }
  auth.sent = auth.sent.filter(sent => sent > now - 15 * MINUTE);
  if (input.action === 'googleLogin') return authenticateGoogle_(state,auth,config,claims,input,now);
  if (input.action === 'requestOtp') return requestOtp_(auth,config,input,now);
  if (input.action === 'verifyOtp') return verifyOtp_(auth,config,input,now);

  if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) return {error:'Sesi tamat. Sila log masuk semula.',sessionExpired:true};
  const key = mac_(config,'session:' + token);
  const actor = auth.sessions[key];
  if (!actor || (actor.admin && actor.googleSub !== config.adminSub)) {
    return {error:'Sesi tamat. Sila log masuk semula.',sessionExpired:true};
  }
  const timestamp = new Date(now).toISOString();
  if (actor.admin) state.audit.push({time:timestamp,actor:actor.sub,event:'adminRequest',program:String(input.program || '').slice(0,60),
    record:['dashboard','logout','createProgram','setOpen','setStaff','checkIn'].includes(input.action) ? input.action : 'other'});
  if (input.action === 'logout') {
    delete auth.sessions[key];
    return {result:{}};
  }
  if (actor.admin && ['register','simulate'].includes(input.action)) return {error:'Gunakan Portal Peserta.'};
  try {
    const result = EventHub.execute(state,actor,input,{
      environment:'staging',now:timestamp,
      id:() => Utilities.getUuid().replace(/-/g,'').slice(0,24)
    });
    actor.expires = now + (actor.admin ? 30 : 60) * MINUTE;
    return {result};
  } catch (error) {
    return {error:error.message};
  }
}

function doPost(e) {
  try {
    if (!e.postData || e.postData.length > 8192) return reply_({ok:false,error:'Permintaan tidak sah.'});
    const config = settings_();
    const {token,input} = JSON.parse(e.postData.contents);
    if (!input || typeof input.action !== 'string') return reply_({ok:false,error:'Permintaan tidak sah.'});
    const lock = LockService.getScriptLock();
    const claims = input.action === 'googleLogin' ? googleClaims_(token,config) : null;
    if (!lock.tryLock(8000)) return reply_({ok:false,error:'Sistem sibuk. Cuba lagi.'});
    let outcome;
    try {
      const sheet = SpreadsheetApp.openById(config.sheetId).getSheetByName('State');
      if (!sheet || sheet.getRange('A1').getValue() !== 'SL_EVENTHUB_STAGING_V1') {
        return reply_({ok:false,error:'Pangkalan data belum disediakan.'});
      }
      const range = sheet.getRange('A2:J2');
      const stored = range.getValues()[0].join('');
      const state = stored ? JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(stored)).getDataAsString('UTF-8')) : EventHub.initial();
      const before = JSON.stringify(state);
      outcome = dispatch_(state,config,token,input,claims,Date.now());
      const snapshot = JSON.stringify(state);
      if (snapshot !== before) {
        const encoded = Utilities.base64EncodeWebSafe(snapshot,Utilities.Charset.UTF_8);
        if (encoded.length > 200000) return reply_({ok:false,error:'Had storan dicapai.'});
        range.setValues([Array.from({length:10},(_,index) => encoded.slice(index * 20000,(index + 1) * 20000))]);
        SpreadsheetApp.flush();
      }
    } finally {
      lock.releaseLock();
    }
    if (outcome.mail) {
      const {email,code} = outcome.mail;
      MailApp.sendEmail(email,'Kod log masuk SL EventHub',
        'Kod SL EventHub anda ialah ' + code + '. Kod tamat selepas 5 minit. Abaikan e-mel ini jika anda tidak memintanya.');
    }
    return reply_({ok:!outcome.error,error:outcome.error,sessionExpired:outcome.sessionExpired,result:outcome.result});
  } catch (_) {
    return reply_({ok:false,error:'SL EventHub tidak dapat memproses permintaan. Cuba lagi kemudian.'});
  }
}
