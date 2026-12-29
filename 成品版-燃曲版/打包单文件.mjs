// 把整个游戏打成一个 html，方便直接发给别人。用法：node 打包单文件.mjs
import { readFileSync as rd, writeFileSync, readdirSync } from 'node:fs';
const here = new URL('./', import.meta.url), b64 = (f) => rd(new URL(f, here)).toString('base64');
const imgs = Object.fromEntries(readdirSync(new URL('img/', here)).filter((f) => f.endsWith('.webp')).map((f) => [f.slice(0, -5), 'data:image/webp;base64,' + b64('img/' + f)]));
let h = rd(new URL('index.html', here), 'utf8').replace('url(font/ui.woff2)', () => `url(data:font/woff2;base64,${b64('font/ui.woff2')})`);
h = h.replace('<script src="js/meta.js">', () => `<script>window.IMGDATA=${JSON.stringify(imgs)};</script>\n<script src="js/meta.js">`);
h = h.replace(/<script src="(js\/[^"]+)"><\/script>/g, (_, f) => `<script>\n${rd(new URL(f, here), 'utf8').replace(/<\/script/g, '<\\/script')}\n</script>`);
writeFileSync(new URL('面不改色-单文件.html', here), h); console.log('面不改色-单文件.html', (h.length / 1048576).toFixed(1) + ' MB');
