// בדיקת סנכרון: רשימת האנשים (P) שממנה נבנים מעגל הדורות, תצוגת העץ וכרטיס האדם.
// מריצים: node tools/check-people.js   (רץ גם אוטומטית בכל עדכון בגיטהאב)
const fs = require('fs'), vm = require('vm');
const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
const m = html.match(/var P=(\{[\s\S]*?\n  \});/);
if (!m) { console.error('לא נמצאה רשימת האנשים (var P) בקובץ'); process.exit(1); }
const P = vm.runInNewContext('(' + m[1] + ')');
const LV = ['g', 'y', 'o', 'd', 'n'], errs = [], warn = [];
const ids = Object.keys(P), seenAsParent = {};
for (const id of ids) {
  const p = P[id];
  if (!p.n) errs.push(id + ': חסר שם');
  if (!LV.includes(p.lv)) errs.push(id + ': רמת ביסוס לא תקינה (' + p.lv + ')');
  if (p.lk && !LV.includes(p.lk)) errs.push(id + ': רמת ביסוס של הקשר לא תקינה');
  if (!p.br) errs.push(id + ': חסר ענף');
  for (const k of ['f', 'm']) if (p[k]) {
    if (!P[p[k]]) errs.push(id + ': ' + (k === 'f' ? 'האב' : 'האם') + ' "' + p[k] + '" לא קיים ברשימה');
    else if (seenAsParent[p[k]]) errs.push(p[k] + ': רשום כהורה גם של ' + seenAsParent[p[k]] + ' וגם של ' + id);
    else seenAsParent[p[k]] = id;
  }
}
// כל אדם חייב להיות מחובר לנקודת המוצא (יצחק דוד או ימימה)
const reach = new Set(), depth = {};
(function walk(list, d) { for (const id of list) if (id && P[id] && !reach.has(id)) { reach.add(id); depth[id] = d; walk([P[id].f, P[id].m], d + 1); } })(['yd', 'ym'], 0);
for (const id of ids) if (!reach.has(id)) errs.push(id + ' (' + P[id].n + '): לא מחובר לאף אחד מהאבות, ולכן לא יופיע במעגל');
for (const id of ids) if (depth[id] > 10) warn.push(P[id].n + ': דור ' + depth[id] + ', מחוץ למעגל (המעגל מציג עד 10 דורות)');
// שמות הקו הישיר שמסומנים בעצים הגרפיים (class "me") חייבים להופיע ברשימה
const names = ids.map(i => P[i].n).join(' | ');
const re = /<span class="n[^"]*\bme\b[^"]*"[^>]*><b>([^<]+)<\/b>/g; let r;
while ((r = re.exec(html))) { const nm = r[1].replace(/^(ר'|הרב)\s+/, '').trim(); if (!names.includes(nm)) errs.push('"' + r[1] + '" מסומן בעץ הגרפי כקו ישיר אבל חסר ברשימת האנשים'); }
console.log('נבדקו ' + ids.length + ' אנשים.');
warn.forEach(w => console.log('הערה: ' + w));
if (errs.length) { console.error('נמצאו ' + errs.length + ' בעיות:\n- ' + errs.join('\n- ')); process.exit(1); }
console.log('הכול מסונכרן.');
