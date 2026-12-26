(function (root) {
const SUB = { science: /\b(science|sci|scince|sience)\b|سائنس/, english: /\b(english|eng|englsh|inglish|angrezi)\b|انگریزی|انگلش/ };
const LABEL = { science: ["Science", "سائنس"], english: ["English", "انگریزی"] };
const INTENTS = [
  ["passmark", /passing|pass marks|pass percentage|پاسنگ/],
  ["bestsubject", /(which|kis|kon ?sa|kaun ?sa) subject|subject.*(highest|best).*average|کس مضمون|کون سا مضمون/],
  ["compare", /compare|comparison|\bvs\b|versus|muqabla|موازنہ|مقابلہ/],
  ["difference", /deduct|subtract|remain|ghata|nikal|منفی|گھٹا|difference|how (many|much) more|minus|farq|kitne (zyada|ziada|kam)|فرق|کتنے (زیادہ|کم)/],
  ["failed", /\bfail|naakam|فیل|ناکام/],
  ["passed", /\bpass|kamyab|پاس|کامیاب/],
  ["average", /average|\bavg\b|ausat|اوسط/],
  ["lowest", /lowest|least|minimum|weakest|sabse kam|سب سے کم/],
  ["topper", /topper|highest|\btop\b|best|maximum score|sabse (zyada|ziada|acha)|اول|ٹاپر|سب سے زیادہ/],
  ["count", /how many students|student count|total students|kitne (students|bach)|کتنے طلبا|کتنے بچے/],
  ["greet", /^(hi|hello|hey|salam|aoa|assalam\w*)\b|السلام/],
  ["student", /marks?|score|total|percent|result|number|explain|نمبر|فیصد|کل|نتیجہ/]
];
const PRONOUN = /\b(he|she|his|her|him|they|their|that student|us|uske|uska|uski|iska|iske|iski|woh|wo)\b|اس (کے|کا|کی|نے)/;
const FILLER = new Set("and aur or what about how in mein main me ke ka ki marks mark score number total percentage percent result the is are hai hain kya kitne did does get got he she his her him us uske uska uski iska iske iski woh wo science sci english eng اور میں کے کا کی کتنے نمبر انگریزی انگلش سائنس ہیں ہے".split(" "));
const clean = q => String(q).toLowerCase().replace(/['’]s\b/g, "").replace(/[^a-z0-9\u0600-\u06ff\s]/g, " ").replace(/\s+/g, " ").trim();
const language = q => /[\u0600-\u06ff]/.test(q) ? "ur" : /\b(hai|hain|ke|ka|ki|kya|kitne|kon|kaun|mein|aur|uske|iska|batao|dikhao|sabse)\b/i.test(q) ? "ro" : "en";
const URDU = { ب:"b",پ:"p",ت:"t",ٹ:"t",ط:"t",ث:"s",س:"s",ص:"s",ج:"j",چ:"c",ح:"",ہ:"",ھ:"",خ:"k",ک:"k",ق:"k",د:"d",ڈ:"d",ذ:"z",ز:"z",ض:"z",ظ:"z",ر:"r",ڑ:"r",ش:"s",غ:"g",گ:"g",ف:"f",ل:"l",م:"m",ن:"n" };
function skeleton(word) {
  const urdu = /[\u0600-\u06ff]/.test(word);
  const end = (urdu ? /[اہیو]$/ : /[aeiou]$/).test(word) ? "+" : "";
  const body = urdu ? [...word].map(c => URDU[c] || "").join("") : word.replace(/[aeiouhyw]/g, "").replace(/q/g, "k");
  return body + end;
}
function distance(a, b) {
  const row = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0]; row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const old = row[j];
      row[j] = Math.min(old + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = old;
    }
  }
  return row[b.length];
}
function findNames(q, students) {
  const tokens = clean(q).split(" ").filter(t => !FILLER.has(t));
  const hits = new Map();
  tokens.forEach(token => {
    let best = 0, found = [];
    students.forEach(s => {
      const full = clean(s.name);
      const score = Math.max(...full.split(" ").map(part =>
        token === part ? 3 :
        /[\u0600-\u06ff]/.test(token) && token.length > 2 && skeleton(token) === skeleton(part) ? 2 :
        token.length > 3 && part.length > 3 && distance(token, part) === 1 ? 1 : 0));
      if (score > best) { best = score; found = [s.name]; }
      else if (score && score === best) found.push(s.name);
    });
    if (best) hits.set(found.join("|"), found);
  });
  const all = [...hits.values()];
  const sure = [...new Set(all.filter(f => f.length === 1).map(f => f[0]))];
  const unsure = all.find(f => f.length > 1 && !f.some(n => sure.includes(n)));
  return { sure, unsure };
}
function answer(question, students, ctx = {}, rules = { total: 200, pass: 40 }, ai = null) {
  const q = clean(question), lang = language(question);
  const say = (en, ro, ur) => ({ en, ro, ur })[lang];
  const reply = (text, names = ctx.names, subject = null, intent = null) => ({ text, ctx: { names, subject, intent } });
  const unknown = { text: null, ctx };
  if (!students.length) return reply(say("The marksheet is empty. Add a student first.", "Marksheet khali hai. Pehle student add karein.", "مارک شیٹ خالی ہے۔ پہلے طالب علم شامل کریں۔"), []);
  const title = n => n.replace(/(^|\s)([a-z])/g, (m, a, b) => a + b.toUpperCase());
  const rows = students.map(s => ({ name: s.name, label: title(s.name), science: s.scienceMarks, english: s.englishMarks, total: s.scienceMarks + s.englishMarks }));
  rows.forEach(r => { r.pct = r.total / rules.total * 100; r.ok = r.pct >= rules.pass; });
  const local = findNames(question, students);
  let names = ai ? ai.names.filter(n => rows.some(r => r.name === n)) : local.sure;
  if (!names.length) names = local.sure;
  const subject = (ai && ai.subject) || Object.keys(SUB).find(k => SUB[k].test(q)) || null;
  const both = SUB.science.test(q) && SUB.english.test(q);
  let intent = ai && ai.intent !== "unknown" ? ai.intent : (INTENTS.find(i => i[1].test(q)) || [])[0];
  if (!names.length && local.unsure) return reply(say("Which student do you mean: ", "Aap kis student ki baat kar rahe hain: ", "آپ کس طالب علم کی بات کر رہے ہیں: ") + local.unsure.join(", ") + "?", ctx.names, subject, intent);
  const followUp = PRONOUN.test(q) || (q && q.split(" ").every(t => FILLER.has(t)));
  const classWide = ["passmark","bestsubject","count","greet","topper","lowest","average","failed","passed"].includes(intent);
  if (!names.length && followUp && (!classWide || PRONOUN.test(q)) && ctx.names?.length) {
    if (ctx.names.length > 1) return reply(say("Which one: ", "Kaun sa student: ", "کون سا طالب علم: ") + ctx.names.join(", ") + "?");
    names = ctx.names;
    intent = intent || "student";
  }
  if (!intent && (names.length || subject)) intent = "student";
  const picked = names.map(n => rows.find(r => r.name === n)).filter(Boolean);
  const sl = k => LABEL[k][lang === "ur" ? 1 : 0];
  const max = k => k === "total" ? rules.total : 100;
  const status = r => r.ok ? say("Passed", "Pass", "پاس") : say("Failed", "Fail", "فیل");
  const card = r => `${r.label}\n• ${sl("science")}: ${r.science}/100\n• ${sl("english")}: ${r.english}/100\n• ${say("Total", "Total", "کل")}: ${r.total}/${rules.total} (${r.pct.toFixed(1)}%)\n• ${say("Result", "Result", "نتیجہ")}: ${status(r)}`;
  const key = subject && !both ? subject : "total";
  if (intent === "greet") return reply(say("Hello! Ask me about your class results.", "Salam! Class result ke baare mein poochein.", "السلام علیکم! نتائج کے بارے میں پوچھیں۔"));
  if (intent === "passmark") return reply(say(`Passing is ${rules.pass}% overall.`, `Pass hone ke liye kul ${rules.pass}% chahiye.`, `پاس ہونے کے لیے مجموعی ${rules.pass}% درکار ہیں۔`));
  if (intent === "compare" || (intent === "difference" && picked.length > 1)) {
    if (picked.length < 2) return reply(say("Which two students should I compare?", "Kin do students ka muqabla karun?", "کن دو طلبا کا موازنہ کروں؟"));
    const [a, b] = picked, d = Math.abs(a[key] - b[key]), lead = a[key] >= b[key] ? a : b;
    const tail = d ? say(`${lead.label} is ahead by ${d} marks`, `${lead.label} ${d} marks aage hai`, `${lead.label} ${d} نمبر آگے ہے`) : say("They are equal", "Dono barabar hain", "دونوں برابر ہیں");
    return reply(`${card(a)}\n${card(b)}\n${tail}${key === "total" ? "" : ` (${sl(key)})`}.`, names, subject, intent);
  }
  if (intent === "difference") {
    if (!picked.length) return reply(say("Which student?", "Kis student ka?", "کس طالب علم کا؟"), ctx.names, subject, intent);
    const r = picked[0], d = Math.abs(r.english - r.science), hi = r.english >= r.science ? "english" : "science";
    if (/deduct|subtract|minus|remain|ghata|nikal|منفی|گھٹا/.test(q)) {
      const from = q.match(/from (?:\w+ )?(science|english)/) || q.match(/(science|english) (?:ke |ki )?(?:marks |number )?(?:me |mein |main )?se\b/) || q.match(/(science|english) (?:marks )?minus/);
      const base = from ? from[1] : /انگریزی (?:کے )?(?:نمبر(?:وں)? )?(?:میں )?سے/.test(q) ? "english" : /سائنس (?:کے )?(?:نمبر(?:وں)? )?(?:میں )?سے/.test(q) ? "science" : hi;
      const other = base === "english" ? "science" : "english";
      const sum = `${r[base]} − ${r[other]} = ${r[base] - r[other]}`;
      return reply(say(`${r.label}: ${sl(base)} minus ${sl(other)}\n${sum} marks`, `${r.label}: ${sl(base)} mein se ${sl(other)} ghatane par\n${sum} marks`, `${r.label}: ${sl(base)} میں سے ${sl(other)} منفی کرنے پر\n${sum}`), names, null, intent);
    }
    return reply(say(`${r.label} scored ${d} more in ${sl(hi)}.`, `${r.label} ke ${sl(hi)} mein ${d} marks zyada hain.`, `${r.label} کے ${sl(hi)} میں ${d} نمبر زیادہ ہیں۔`), names, null, intent);
  }
  const low = /lowest|least|weak|worst|sabse kam|\bkam\b|kamzor|کم|کمزور/.test(q);
  const high = /highest|best|strong|more|higher|zyada|ziada|acha|achha|زیادہ|اچھ|بہتر/.test(q);
  if (picked.length === 1 && !subject && /subject|مضمون/.test(q) && (low || high)) {
    const r = picked[0];
    if (r.science === r.english) return reply(say(`${r.label} has equal marks in both subjects: ${r.science}/100.`, `${r.label} ke dono subjects mein barabar marks hain: ${r.science}/100.`, `${r.label} کے دونوں مضامین میں برابر نمبر ہیں: ${r.science}/100`), names, null, "student");
    const k = (r.science > r.english) !== low ? "science" : "english";
    return reply(say(`${r.label}'s ${low ? "weaker" : "stronger"} subject is ${sl(k)}: ${r[k]}/100.`, `${r.label} ke ${low ? "kam" : "zyada"} marks ${sl(k)} mein hain: ${r[k]}/100.`, `${r.label} کے ${low ? "کم" : "زیادہ"} نمبر ${sl(k)} میں ہیں: ${r[k]}/100`), names, k, "student");
  }
  if (picked.length) {
    const r = picked[0];
    if (picked.length === 1 && key !== "total") return reply(say(`${r.label} scored ${r[key]}/100 in ${sl(key)}.`, `${r.label} ke ${sl(key)} mein ${r[key]}/100 marks hain.`, `${r.label} کے ${sl(key)} میں ${r[key]}/100 نمبر ہیں۔`), names, key, "student");
    return reply(picked.map(card).join("\n\n"), names, null, "student");
  }
  if (intent === "topper" || intent === "lowest") {
    const value = Math[intent === "topper" ? "max" : "min"](...rows.map(r => r[key]));
    const found = rows.filter(r => r[key] === value).map(r => r.name);
    const what = key === "total" ? say("overall", "overall", "مجموعی") : sl(key);
    const word = intent === "topper" ? say("Highest", "Sabse zyada", "سب سے زیادہ") : say("Lowest", "Sabse kam", "سب سے کم");
    return reply(`${word} (${what}): ${found.map(title).join(", ")} — ${value}/${max(key)}`, found, subject, intent);
  }
  const mean = k => rows.reduce((t, r) => t + r[k], 0) / rows.length;
  if (intent === "average") return reply(`${say("Class average", "Class average", "کلاس اوسط")}${key === "total" ? "" : ` (${sl(key)})`}: ${key === "total" ? mean("pct").toFixed(1) + "%" : mean(key).toFixed(1) + "/100"}`, [], subject, intent);
  if (intent === "bestsubject") {
    const s = mean("science"), e = mean("english");
    return reply(`${sl("science")}: ${s.toFixed(1)}, ${sl("english")}: ${e.toFixed(1)}. ${s === e ? say("Both are equal.", "Dono barabar hain.", "دونوں برابر ہیں۔") : say("Higher average: ", "Zyada average: ", "زیادہ اوسط: ") + sl(s > e ? "science" : "english")}`, [], null, intent);
  }
  if (intent === "failed" || intent === "passed") {
    const list = rows.filter(r => r.ok === (intent === "passed"));
    const head = intent === "passed" ? say("Passed", "Pass", "پاس") : say("Failed", "Fail", "فیل");
    return reply(`${head}: ${list.length}/${rows.length}${list.length ? "\n" + list.map(r => `${r.label} (${r.pct.toFixed(1)}%)`).join(", ") : ""}`, list.map(r => r.name), null, intent);
  }
  if (intent === "count") return reply(`${say("Total students", "Kul students", "کل طلبا")}: ${rows.length}`, [], null, intent);
  return unknown;
}
root.MarkiEngine = { answer, language };
})(globalThis);