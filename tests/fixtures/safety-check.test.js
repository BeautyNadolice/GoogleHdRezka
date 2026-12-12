const fs = require('fs');
const path = require('path');
const assert = require('assert');

const fixtureDir = __dirname;
const fixtures = fs.readdirSync(fixtureDir)
  .filter(name => name.endsWith('.html'));

assert(fixtures.length >= 2, 'Expected sanitized HTML fixtures.');

for (const name of fixtures) {
  const html = fs.readFileSync(path.join(fixtureDir, name), 'utf8');
  assert(!/member_user_(?:id|token)/i.test(html), name + ': account session field found');
  assert(!/\b(?:sessionid|session_token|auth_token|access_token|refresh_token|csrf_token)\b/i.test(html), name + ': session token field found');
  assert(!/logout|signout|личный кабинет/i.test(html), name + ': account navigation found');
  assert(!/<script\b/i.test(html), name + ': script content is not allowed in fixtures');
}

console.log('Sanitized fixture safety checks passed.');
