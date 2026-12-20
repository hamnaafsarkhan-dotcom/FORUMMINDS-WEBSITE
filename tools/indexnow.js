/* IndexNow: tell Bing (and the other IndexNow search engines, which feed
   ChatGPT search and Perplexity) that pages changed, instead of waiting for
   them to recrawl.

   Run AFTER a change is live on forumminds.com (after "go live" and the
   Netlify deploy has finished):
       node tools/indexnow.js                 -> submits every address in sitemap.xml
       node tools/indexnow.js /insights /about -> submits only these addresses

   The key below must match the file 0a5b43574f9f18757ef9dc00796717c6.txt at the site root.
   Do not delete or rename that file: IndexNow checks it on every submission.
   Needs network access to api.indexnow.org. */
const fs = require('fs');
const path = require('path');
const https = require('https');

const HOST = 'forumminds.com';
const KEY = '0a5b43574f9f18757ef9dc00796717c6';
const root = path.join(__dirname, '..');

let urls = process.argv.slice(2).map(u => u.startsWith('http') ? u : 'https://' + HOST + (u.startsWith('/') ? u : '/' + u));
if (!urls.length) {
  const sm = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8');
  urls = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1].trim());
}
if (!fs.existsSync(path.join(root, KEY + '.txt'))) { console.error('Key file ' + KEY + '.txt is missing.'); process.exit(1); }

const body = JSON.stringify({ host: HOST, key: KEY, keyLocation: 'https://' + HOST + '/' + KEY + '.txt', urlList: urls });
const req = https.request({ hostname: 'api.indexnow.org', path: '/indexnow', method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': Buffer.byteLength(body) } }, res => {
  let out = ''; res.on('data', d => out += d);
  res.on('end', () => {
    // 200 = accepted, 202 = accepted, key check pending. Anything else is a problem.
    console.log('IndexNow answered ' + res.statusCode + ' for ' + urls.length + ' address(es). ' + (res.statusCode === 200 || res.statusCode === 202 ? 'OK.' : out));
    process.exit(res.statusCode === 200 || res.statusCode === 202 ? 0 : 1);
  });
});
req.on('error', e => { console.error('Could not reach api.indexnow.org: ' + e.message); process.exit(1); });
req.end(body);
