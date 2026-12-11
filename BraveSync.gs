/**
 * HDRezka Tracker — authenticated Brave -> Google Edition endpoint.
 * Add this file to the existing main Apps Script project.
 * Configure Script Property BRAVE_SYNC_TOKEN with a random secret (32+ chars).
 */
function doPost(e) {
  try {
    var raw = e && e.postData && e.postData.contents ? e.postData.contents : "";
    if (!raw || raw.length > 1500000) return braveJson_({ok:false,error:"INVALID_PAYLOAD"});
    var body = JSON.parse(raw);
    var expected = PropertiesService.getScriptProperties().getProperty("BRAVE_SYNC_TOKEN");
    if (!expected || typeof body.token !== "string" || !braveConstantTimeEqual_(body.token, expected)) {
      return braveJson_({ok:false,error:"UNAUTHORIZED"});
    }
    if (body.action !== "sync" || !Array.isArray(body.records) || !body.records.length || body.records.length > 2000) {
      return braveJson_({ok:false,error:"INVALID_RECORDS"});
    }
    var result = commitHtmlImport(body.records);
    return braveJson_(Object.assign({ok:true}, result));
  } catch (err) {
    return braveJson_({ok:false,error:safeMessage_(err)});
  }
}
function braveJson_(value) {
  return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON);
}
function braveConstantTimeEqual_(a,b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  var diff=0;
  for (var i=0;i<a.length;i++) diff |= a.charCodeAt(i)^b.charCodeAt(i);
  return diff===0;
}
