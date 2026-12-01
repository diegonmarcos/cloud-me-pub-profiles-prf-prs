// #2005 parity: Social page opens in view only (no Edit/View tabs), photos[] = 6 (photo-7 reference dropped), nothing else lost.
const fs=require("fs"),assert=require("assert");
const html=fs.readFileSync(__dirname+"/src/social.html","utf8"),d=JSON.parse(fs.readFileSync(__dirname+"/src/data/social.json","utf8"));
assert(!/t-edit|t-view|role="tablist"/.test(html),"edit/view tabs must be gone");
assert(/header\(\);view\(\);/.test(html),"page must render view");
assert.deepStrictEqual(d.photos,[1,2,3,4,5,6].map(i=>`social-photo-${i}.jpg`));
for(const k of ["name","age","bio","facts","prompts","interests","travel","verified","completeness_fields"]) assert(k in d,"missing "+k);
assert(fs.existsSync(__dirname+"/dist/social-photo-7.jpg"),"jpg stays on disk");
assert.strictEqual(html,fs.readFileSync(__dirname+"/dist/social.html","utf8"));
console.log("social parity OK");
