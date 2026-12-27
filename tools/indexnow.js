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
// curl, not Node's https module: in cloud sessions only curl goes through the network proxy.
const { execFileSync } = require('child_process');
const os = require('os');
const tmp = path.join(os.tmpdir(), 'indexnow-' + process.pid + '.json');
fs.writeFileSync(tmp, body);
let code = '000';
try {
  code = execFileSync('curl', ['-s', '-o', '/dev/null', '-w', '%{http_code}', '--max-time', '30', '-X', 'POST',
    '-H', 'Content-Type: application/json; charset=utf-8', '--data-binary', '@' + tmp,
    'https://api.indexnow.org/indexnow']).toString().trim();
} catch (e) { console.error('Could not reach api.indexnow.org: ' + e.message); }
fs.unlinkSync(tmp);
// 200 = accepted, 202 = accepted while the key file is being checked. Anything else is a problem.
const ok = code === '200' || code === '202';
console.log('IndexNow answered ' + code + ' for ' + urls.length + ' address(es). ' + (ok ? 'OK.' : 'Not accepted.'));
process.exit(ok ? 0 : 1);
