function doGet() {
  return reply_({ok:true, environment:'staging', service:'SL EventHub'});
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
    adminSub:props.getProperty('MASTER_ADMIN_SUB')
  };
  if (config.environment !== 'staging' || !config.sheetId || !config.clientId) throw new Error('Konfigurasi staging belum lengkap.');
  return config;
}

function authenticate_(token, config) {
  if (typeof token !== 'string' || token.length > 4096 || !/^[\w.-]+$/.test(token)) throw new Error('Log masuk Google diperlukan.');
  const response = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(token), {muteHttpExceptions:true});
  if (response.getResponseCode() !== 200) throw new Error('Sesi Google tamat atau tidak sah.');
  const claims = JSON.parse(response.getContentText());
  if (claims.aud !== config.clientId || !['accounts.google.com','https://accounts.google.com'].includes(claims.iss) ||
      !(Number(claims.exp) * 1000 > Date.now()) || !/^\d{8,128}$/.test(claims.sub || '') ||
      String(claims.email_verified) !== 'true') throw new Error('Sesi Google tidak sah.');
  return {sub:claims.sub, admin:claims.sub === config.adminSub};
}

function doPost(e) {
  try {
    if (!e.postData || e.postData.length > 8192) return reply_({ok:false,error:'Permintaan tidak sah.'});
    const config = settings_();
    const {token,input} = JSON.parse(e.postData.contents);
    if (!input || typeof input.action !== 'string') return reply_({ok:false,error:'Permintaan tidak sah.'});
    const actor = authenticate_(token,config);
    const lock = LockService.getScriptLock();
    if (!lock.tryLock(8000)) return reply_({ok:false,error:'Sistem sibuk. Cuba lagi.'});
    try {
      const sheet = SpreadsheetApp.openById(config.sheetId).getSheetByName('State');
      if (!sheet || sheet.getRange('A1').getValue() !== 'SL_EVENTHUB_STAGING_V1') {
        return reply_({ok:false,error:'Pangkalan data staging belum disediakan.'});
      }
      const range = sheet.getRange('A2:J2');
      const stored = range.getValues()[0].join('');
      const state = stored ? JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(stored)).getDataAsString('UTF-8')) : EventHub.initial();
      let result;
      try {
        result = EventHub.execute(state,actor,input,{
          environment:'staging',now:new Date().toISOString(),
          id:() => Utilities.getUuid().replace(/-/g,'').slice(0,24)
        });
      } catch (error) {
        return reply_({ok:false,error:error.message});
      }
      if (result.changed) {
        const encoded = Utilities.base64EncodeWebSafe(JSON.stringify(state), Utilities.Charset.UTF_8);
        if (encoded.length > 200000) return reply_({ok:false,error:'Had storan staging dicapai.'});
        const chunks = Array.from({length:10}, (_,index) => encoded.slice(index * 20000,(index + 1) * 20000));
        range.setValues([chunks]);
        SpreadsheetApp.flush();
      }
      return reply_({ok:true,result});
    } finally {
      lock.releaseLock();
    }
  } catch (_) {
    return reply_({ok:false,error:'Staging tidak dapat memproses permintaan. Semak sesi atau konfigurasi.'});
  }
}
