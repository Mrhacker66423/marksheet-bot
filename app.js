// Class grading rules used throughout the dashboard.
const totalMarks = 200;
const PASS_PERCENTAGE = 40;

let students = [
  { name: "Ali", scienceMarks: 90, englishMarks: 70 },
  { name: "Huzaifa", scienceMarks: 10, englishMarks: 40 },
  { name: "Asim", scienceMarks: 40, englishMarks: 60 }
];

function calculateMarks(student) {
  const total = student.scienceMarks + student.englishMarks;
  const percentage = (total / totalMarks) * 100;
  return { percentage, total };
}

const tableBody = document.getElementById("studentTableBody");
const modal = document.getElementById("studentModal");
const studentForm = document.getElementById("studentForm");
const formError = document.getElementById("formError");
const toast = document.getElementById("toast");

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  })[char]);
}

function getInitials(name) {
  return name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase();
}

function renderStudents(searchTerm = "") {
  const filteredStudents = students
    .map((student, index) => ({ ...student, originalIndex: index }))
    .filter(student => student.name.toLowerCase().includes(searchTerm.toLowerCase()));

  tableBody.innerHTML = filteredStudents.map(student => {
    const result = calculateMarks(student);
    const passed = result.percentage >= PASS_PERCENTAGE;
    return `
      <tr>
        <td><div class="student-cell">
          <div class="student-avatar">${escapeHTML(getInitials(student.name))}</div>
          <div><div class="student-name">${escapeHTML(student.name)}</div><div class="student-sub">Student ID #${String(student.originalIndex + 1).padStart(3, "0")}</div></div>
        </div></td>
        <td>${student.scienceMarks}<span class="student-sub"> / 100</span></td>
        <td>${student.englishMarks}<span class="student-sub"> / 100</span></td>
        <td class="total-cell">${result.total}<span class="student-sub"> / 200</span></td>
        <td><span class="status ${passed ? "pass" : "fail"}">${passed ? "PASSED" : "FAILED"}</span><div class="student-sub">${result.percentage.toFixed(1)}%</div></td>
        <td><button class="delete-btn" data-delete="${student.originalIndex}" title="Remove ${escapeHTML(student.name)}" aria-label="Remove ${escapeHTML(student.name)}">×</button></td>
      </tr>`;
  }).join("");

  document.getElementById("emptyState").classList.toggle("hidden", filteredStudents.length !== 0);
  document.getElementById("resultCount").textContent =
    `${filteredStudents.length} student${filteredStudents.length === 1 ? "" : "s"}`;
}


function animateMetric(elementId, targetValue, decimals = 0, suffix = "") {
  const element = document.getElementById(elementId);
  const startValue = Number(element.dataset.value || 0);
  const endValue = Number(targetValue) || 0;
  const duration = 520;
  const startTime = performance.now();
  element.dataset.value = String(endValue);

  function frame(now) {
    const progress = Math.min((now - startTime) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    const current = startValue + (endValue - startValue) * eased;
    const formatted = current.toFixed(decimals);
    if (suffix) element.innerHTML = `${formatted}<span class="number-unit">${suffix}</span>`;
    else element.textContent = decimals ? formatted : Math.round(current);
    if (progress < 1) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

function updateDashboard() {
  const results = students.map(student => calculateMarks(student));
  const passed = results.filter(result => result.percentage >= PASS_PERCENTAGE).length;
  const average = results.length
    ? results.reduce((sum, result) => sum + result.percentage, 0) / results.length
    : 0;

  animateMetric("totalStudents", students.length, 0);
  animateMetric("passedStudents", passed, 0);
  animateMetric("failedStudents", students.length - passed, 0);
  animateMetric("classAverage", average, 1, "%");
  renderStudents(document.getElementById("studentSearch").value);
}

function openModal() {
  studentForm.reset();
  formError.textContent = "";
  modal.classList.remove("hidden");
  document.getElementById("studentName").focus();
}
function closeModal() { modal.classList.add("hidden"); }

document.getElementById("openAddStudent").addEventListener("click", openModal);
document.getElementById("addStudentSmall").addEventListener("click", openModal);
document.getElementById("closeModal").addEventListener("click", closeModal);
document.getElementById("cancelModal").addEventListener("click", closeModal);
modal.addEventListener("click", event => { if (event.target === modal) closeModal(); });
document.addEventListener("keydown", event => { if (event.key === "Escape") closeModal(); });

studentForm.addEventListener("submit", event => {
  event.preventDefault();
  const name = document.getElementById("studentName").value.trim();
  const scienceMarks = Number(document.getElementById("scienceMarks").value);
  const englishMarks = Number(document.getElementById("englishMarks").value);

  if (!name) { formError.textContent = "Please enter the student's name."; return; }
  if (!Number.isInteger(scienceMarks) || scienceMarks < 0 || scienceMarks > 100 ||
      !Number.isInteger(englishMarks) || englishMarks < 0 || englishMarks > 100) {
    formError.textContent = "Please enter whole-number marks between 0 and 100 for both subjects.";
    return;
  }
  if (students.some(student => student.name.toLowerCase() === name.toLowerCase())) {
    formError.textContent = "A student with this name already exists. Please use a different name.";
    return;
  }

  students.push({ name, scienceMarks, englishMarks });
  saveStudents();
  updateDashboard();
  closeModal();
  showToast(`${name} has been added successfully.`);
});

tableBody.addEventListener("click", event => {
  const button = event.target.closest("[data-delete]");
  if (!button) return;
  const index = Number(button.dataset.delete);
  const removed = students[index];
  if (!removed) return;
  students.splice(index, 1);
  saveStudents();
  updateDashboard();
  showToast(`${removed.name} has been removed.`);
});

document.getElementById("studentSearch").addEventListener("input", event => {
  renderStudents(event.target.value);
});

let toastTimer;
function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2400);
}

const STORAGE_KEY = "marksheetPro.students.v2";
try {
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
  if (Array.isArray(saved) && saved.every(s => s && typeof s.name === "string" &&
      Number.isInteger(s.scienceMarks) && s.scienceMarks >= 0 && s.scienceMarks <= 100 &&
      Number.isInteger(s.englishMarks) && s.englishMarks >= 0 && s.englishMarks <= 100)) {
    students = saved;
  }
} catch (_) {  }
function saveStudents() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(students)); } catch (_) {}
}

function normalizeText(value) {
  return String(value).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[’']/g, "").replace(/[^a-z0-9.\-+\s]/g, " ").replace(/\s+/g, " ").trim();
}
function levenshtein(a, b) {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0]; row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const old = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = old;
    }
  }
  return row[b.length];
}
const WORD_ALIASES = {
  science: ["science", "sci", "sciens", "scince", "sience"],
  english: ["english", "eng", "englsh", "inglish", "englis"],
  marks: ["marks", "mark", "score", "scores", "scored", "number", "numbers", "numbars"],
  percentage: ["percentage", "percent", "percnt", "persent", "pct"],
  highest: ["highest", "topper", "top", "best", "maximum", "max", "sabse zyada", "zyada"],
  lowest: ["lowest", "least", "minimum", "min", "weakest", "sabse kam", "kam"],
  pass: ["pass", "passed", "passing", "clear", "successful", "kamyaab"],
  fail: ["fail", "failed", "failing", "unsuccessful", "naakam"],
  average: ["average", "avg", "mean", "ausat"],
  subtract: ["minus", "subtract", "subtracting", "difference", "less", "minus kar", "minus karo", "ghata", "ghatao", "farq", "me se", "main se", "mein se"],
  add: ["plus", "add", "addition", "sum", "jama", "jore", "total"],
  count: ["count", "how many", "kitne", "kitni", "number of", "total students", "student count"],
  all: ["all", "list", "show", "display", "everyone", "every", "sab", "sare", "tamam"]
};
function tokenMatches(token, candidate) {
  if (token === candidate) return true;
  if (token.length < 4 || candidate.length < 4) return false;
  return levenshtein(token, candidate) <= (Math.max(token.length, candidate.length) >= 8 ? 2 : 1);
}
function hasAlias(text, group) {
  const aliases = WORD_ALIASES[group] || [group];
  const normalized = normalizeText(text);
  const tokens = normalized.split(" ").filter(Boolean);
  return aliases.some(alias => {
    const a = normalizeText(alias);
    if (a.includes(" ")) return normalized.includes(a);
    return tokens.some(token => tokenMatches(token, a));
  });
}
function findStudentInQuestion(question) {
  const tokens = normalizeText(question).split(" ").filter(Boolean);
  let best = null, bestScore = 0;
  students.forEach(student => {
    const parts = normalizeText(student.name).split(" ");
    let score = 0;
    parts.forEach(part => {
      if (tokens.some(token => token === part)) score += 100 + part.length;
      else if (tokens.some(token => tokenMatches(token, part))) score += 10 + part.length;
    });
    if (score > bestScore) { best = student; bestScore = score; }
  });
  return bestScore ? best : null;
}
function studentResult(student) {
  const r = calculateMarks(student);
  return `${student.name} scored ${r.total}/200 (${r.percentage.toFixed(1)}%). Science: ${student.scienceMarks}/100 · English: ${student.englishMarks}/100. Result: ${r.percentage >= PASS_PERCENTAGE ? "PASSED" : "FAILED"}.`;
}
function arithmeticFromQuestion(question) {
  const q = normalizeText(question);
  const numbers = (q.match(/\d+(?:\.\d+)?/g) || []).map(Number);
  const minus = hasAlias(q, "subtract") || /\d\s*-\s*\d/.test(q) || /\b(nikal|nikal do|ghata|ghatao)\b/.test(q);
  const plus = hasAlias(q, "add") || /\d\s*\+\s*\d/.test(q);
  if (numbers.length >= 2 && (minus || plus)) {
    const [a, b] = numbers;
    const value = minus ? a - b : a + b;
    return `${a} ${minus ? "−" : "+"} ${b} = ${Number.isInteger(value) ? value : value.toFixed(2)}.`;
  }
  return null;
}

// Handle subject-to-subject calculations before general student questions.
function subjectCalculation(question, student) {
  if (!student) return null;

  const q = normalizeText(question);
  const subjectPattern = "(science|sci|sciens|scince|sience|english|eng|englsh|inglish|englis)";
  const subjectName = value => value.startsWith("eng") || value.startsWith("ing") ? "english" : "science";
  const subjectMarks = value => value === "english" ? student.englishMarks : student.scienceMarks;
  const subjectLabel = value => value === "english" ? "English" : "Science";
  const hasScience = hasAlias(q, "science");
  const hasEnglish = hasAlias(q, "english");
  if (!hasScience || !hasEnglish) return null;

  const subtractIntent = hasAlias(q, "subtract") || /\b(nikal|nikalo|nikalna|ghata|ghatao|minus|subtract|difference|farq|kam karo)\b/.test(q);
  const addIntent = hasAlias(q, "add") || /\b(jama|jamaa|jod|jore|plus|add)\b/.test(q);
  if (!subtractIntent && !addIntent) return null;

  let firstSubject;
  let secondSubject;
  let match;

  const koSePattern = new RegExp(subjectPattern + "\\s+(?:ke\\s+)?(?:marks?\\s+)?ko\\s+" + subjectPattern + "\\s+(?:ke\\s+)?(?:marks?\\s+)?se\\s+(?:minus|subtract|nikal|ghata)");
  match = q.match(koSePattern);
  if (match) {
    firstSubject = subjectName(match[2]);
    secondSubject = subjectName(match[1]);
  }

  if (!firstSubject) {
    const objectFromPattern = new RegExp(subjectPattern + "\\s+(?:ke\\s+)?marks?\\s+" + subjectPattern + "\\s+(?:ke\\s+)?marks?\\s+se\\s+(?:minus|subtract|nikal|nikalo|ghata|ghatao)");
    match = q.match(objectFromPattern);
    if (match) {
      firstSubject = subjectName(match[2]);
      secondSubject = subjectName(match[1]);
    }
  }

  // English is the starting value in phrases like "English marks se Science marks nikal do".
  if (!firstSubject) {
    const sePattern = new RegExp(subjectPattern + "\\s+(?:ke\\s+)?marks?\\s+se\\s+(?:agar\\s+)?" + subjectPattern + "\\s+(?:ke\\s+)?marks?\\s+(?:ko\\s+)?(?:minus|subtract|nikal|nikalo|ghata|ghatao|kam)");
    match = q.match(sePattern);
    if (match) {
      firstSubject = subjectName(match[1]);
      secondSubject = subjectName(match[2]);
    }
  }

  if (!firstSubject) {
    const directPattern = new RegExp(subjectPattern + "\\s+(?:ke\\s+)?marks?\\s+(?:minus|subtract|me se|mein se|se)\\s+" + subjectPattern);
    match = q.match(directPattern);
    if (match) {
      firstSubject = subjectName(match[1]);
      secondSubject = subjectName(match[2]);
    }
  }

  if (!firstSubject) {
    const subjects = [...q.matchAll(new RegExp(subjectPattern, "g"))].map(item => subjectName(item[0]));
    if (subjects.length >= 2) [firstSubject, secondSubject] = subjects;
  }

  if (!firstSubject || !secondSubject || firstSubject === secondSubject) return null;

  const first = subjectMarks(firstSubject);
  const second = subjectMarks(secondSubject);
  const value = subtractIntent ? first - second : first + second;
  const symbol = subtractIntent ? "−" : "+";
  const result = Number.isInteger(value) ? value : value.toFixed(2);

  return `${student.name} · ${subjectLabel(firstSubject)} ${symbol} ${subjectLabel(secondSubject)}\n${first} ${symbol} ${second} = ${result}`;
}
// Keep Marki focused on answers that can be verified from this marksheet.
function markiReply(question) {
  const q = normalizeText(question);
  if (!q) return "Type a question and I'll help you explore your marksheet.";
  if (!students.length) return "Your marksheet is currently empty. Add a student first, then I can analyse the results.";
  if (/^(hi|hello|hey|salam|assalamualaikum|aoa)(\s|$)/.test(q))
    return "Hello! I'm Marki. I can calculate marks, compare students, find toppers, check results and analyse class performance. What would you like to know?";

  const student = findStudentInQuestion(question);
  const calculation = subjectCalculation(question, student);
  if (calculation) return calculation;

  const directCalculation = arithmeticFromQuestion(question);
  if (directCalculation && !student) return directCalculation;

  const all = students.map(student => ({ student, ...calculateMarks(student) }));
  const passed = all.filter(item => item.percentage >= PASS_PERCENTAGE);
  const failed = all.filter(item => item.percentage < PASS_PERCENTAGE);
  const science = hasAlias(q, "science");
  const english = hasAlias(q, "english");
  const percent = hasAlias(q, "percentage");
  const passIntent = hasAlias(q, "pass");
  const failIntent = hasAlias(q, "fail");
  const highest = hasAlias(q, "highest");
  const lowest = hasAlias(q, "lowest");
  const average = hasAlias(q, "average");
  const asksCount = /how many|count|kitne|kitni|number of|student count/.test(q);
  const asksList = hasAlias(q, "all") || /who|which|kon|kaun|batao|dikhao|list|show/.test(q);

  if (student) {
    const result = calculateMarks(student);
    if (science && english) return studentResult(student);
    if (science) return `${student.name} scored ${student.scienceMarks} out of 100 in Science.`;
    if (english) return `${student.name} scored ${student.englishMarks} out of 100 in English.`;
    if (percent) return `${student.name}'s percentage is ${result.percentage.toFixed(1)}%.`;
    if (/\b(total|overall|combined|kul|majmooi)\b/.test(q))
      return `${student.name} scored ${result.total} out of ${totalMarks} marks (${result.percentage.toFixed(1)}%).`;
    if (passIntent || failIntent || /status|result|pass hai|fail hai/.test(q))
      return `${student.name} has ${result.percentage >= PASS_PERCENTAGE ? "PASSED" : "FAILED"} with ${result.percentage.toFixed(1)}%. The passing requirement is ${PASS_PERCENTAGE}% or above.`;
    if (average) return `${student.name}'s average across both subjects is ${(result.total / 2).toFixed(1)} out of 100. Overall percentage: ${result.percentage.toFixed(1)}%.`;
    if (hasAlias(q, "subtract") || hasAlias(q, "add"))
      return `I can calculate that for ${student.name}. Please mention both subjects, for example: English marks minus Science marks.`;
    return studentResult(student);
  }

  if (highest || lowest) {
    const key = science && !english ? "scienceMarks" : english && !science ? "englishMarks" : "total";
    const values = all.map(item => key === "total" ? item.total : item.student[key]);
    const target = highest ? Math.max(...values) : Math.min(...values);
    const matches = all.filter(item => (key === "total" ? item.total : item.student[key]) === target);
    const label = key === "scienceMarks" ? "Science" : key === "englishMarks" ? "English" : "overall total";
    return `${highest ? "Highest" : "Lowest"} ${label} scorer${matches.length > 1 ? "s" : ""}: ${matches.map(item => `${item.student.name} (${target}/${key === "total" ? 200 : 100})`).join(", ")}.`;
  }

  if (/passing|pass marks|pass percentage|passing criteria|pass hone|pass ke liye/.test(q))
    return `The passing percentage is ${PASS_PERCENTAGE}%. A student needs at least ${totalMarks * PASS_PERCENTAGE / 100} out of ${totalMarks} total marks to pass.`;
  if (/maximum marks|full marks|total marks|paper marks/.test(q))
    return `The maximum is ${totalMarks} marks: 100 in Science and 100 in English.`;
  if (science && average)
    return `Class Science average: ${(students.reduce((sum, student) => sum + student.scienceMarks, 0) / students.length).toFixed(1)}/100.`;
  if (english && average)
    return `Class English average: ${(students.reduce((sum, student) => sum + student.englishMarks, 0) / students.length).toFixed(1)}/100.`;
  if (average)
    return `The class average is ${(all.reduce((sum, item) => sum + item.percentage, 0) / all.length).toFixed(1)}%. Average total marks: ${(all.reduce((sum, item) => sum + item.total, 0) / all.length).toFixed(1)}/200.`;
  if (passIntent && !failIntent) {
    if (asksCount) return `${passed.length} out of ${students.length} students passed.`;
    return passed.length ? `Passed students (${passed.length}): ${passed.map(item => `${item.student.name} — ${item.percentage.toFixed(1)}%`).join("; ")}.` : "No students have passed yet.";
  }
  if (failIntent) {
    if (asksCount) return `${failed.length} out of ${students.length} students failed.`;
    return failed.length ? `Failed students (${failed.length}): ${failed.map(item => `${item.student.name} — ${item.percentage.toFixed(1)}%`).join("; ")}.` : "Excellent! No students have failed.";
  }
  if (asksCount || /student count|total students|class strength/.test(q))
    return `There are ${students.length} students in total: ${passed.length} passed and ${failed.length} failed.`;
  if (/all students|every student|student list|class results|sab students|sare students|tamam students|sab ke marks/.test(q))
    return all.map(item => studentResult(item.student)).join("\n");
  if (/help|what can you do|examples|sample questions/.test(q))
    return "Try asking: “Ali ke total marks?”, “Huzaifa pass hai?”, “Science mein topper kaun hai?”, “Failed students dikhao”, “Class average kya hai?”, or “Usama ke English marks se Science marks nikal do”. I can answer only from this marksheet.";

  if (directCalculation) return directCalculation;
  return "I can help with this marksheet only. Ask me about student marks, subject scores, totals, percentages, pass/fail results, toppers, class averages or calculations between Science and English marks.";
}
function addChatMessage(message, sender) {
  const row = document.createElement("div");
  row.className = `chat-message ${sender === "user" ? "user-message" : "bot-message"}`;
  if (sender === "bot") {
    const icon = document.createElement("div"); icon.className = "mini-marki"; icon.textContent = "✳"; row.appendChild(icon);
  }
  const stack = document.createElement("div"); stack.className = "message-stack";
  const author = document.createElement("div"); author.className = "message-author";
  author.textContent = sender === "bot" ? "Marki · just now" : "You · just now";
  const bubble = document.createElement("div"); bubble.className = "message-bubble"; bubble.textContent = message;
  stack.append(author, bubble); row.appendChild(stack);
  const chat = document.getElementById("chatMessages"); chat.appendChild(row); chat.scrollTop = chat.scrollHeight;
}
function sendToMarki(message) {
  const clean = message.trim(); if (!clean) return;
  addChatMessage(clean, "user");
  const chat = document.getElementById("chatMessages");
  const typing = document.createElement("div"); typing.className = "chat-message bot-message typing-row";
  typing.innerHTML = '<div class="mini-marki">✳</div><div class="message-stack"><div class="message-author">Marki is thinking</div><div class="typing-bubble"><i></i><i></i><i></i></div></div>';
  chat.appendChild(typing); chat.scrollTop = chat.scrollHeight;
  const reply = markiReply(clean);
  window.setTimeout(() => { typing.remove(); addChatMessage(reply, "bot"); }, 420);
}
document.getElementById("chatForm").addEventListener("submit", event => {
  event.preventDefault(); const input = document.getElementById("chatInput");
  sendToMarki(input.value); input.value = ""; input.focus();
});
document.querySelectorAll(".suggestion").forEach(button =>
  button.addEventListener("click", () => sendToMarki(button.dataset.question))
);
document.getElementById("clearChat").addEventListener("click", () => {
  document.getElementById("chatMessages").innerHTML = `<div class="chat-message bot-message"><div class="mini-marki">✳</div><div class="message-stack"><div class="message-author">Marki · just now</div><div class="message-bubble">Conversation cleared. I'm ready for your next question.</div></div></div>`;
});

updateDashboard();


const themeToggle = document.getElementById("themeToggle");
const themeIcon = document.getElementById("themeIcon");
const themeLabel = document.getElementById("themeLabel");
const themeMeta = document.querySelector('meta[name="theme-color"]');

function applyTheme(theme) {
  const isDark = theme === "dark";
  document.documentElement.dataset.theme = isDark ? "dark" : "light";
  themeIcon.textContent = isDark ? "☀" : "☾";
  themeLabel.textContent = isDark ? "Light mode" : "Dark mode";
  themeToggle.setAttribute("aria-label", isDark ? "Switch to light theme" : "Switch to dark theme");
  themeToggle.title = isDark ? "Switch to light theme" : "Switch to dark theme";
  if (themeMeta) themeMeta.setAttribute("content", isDark ? "#0d1420" : "#101827");
}

let savedTheme = "light";
try { savedTheme = localStorage.getItem("marksheet-theme") || "light"; } catch (error) {  }
applyTheme(savedTheme === "dark" ? "dark" : "light");

themeToggle.addEventListener("click", () => {
  const nextTheme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  applyTheme(nextTheme);
  try { localStorage.setItem("marksheet-theme", nextTheme); } catch (error) {  }
});
