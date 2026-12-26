(function () {
let ctx = {}, busy = false;
const chat = document.getElementById("chatMessages");
const style = document.createElement("style");
style.textContent = `.modal{max-height:calc(100vh - 36px);overflow-y:auto}
@media(max-width:650px){
.sidebar{display:flex;flex-direction:row;inset:auto 0 0 0;width:auto;padding:6px}
.brand,.side-label,.sidebar-bottom{display:none}
.nav-item{flex:1;justify-content:center;gap:6px;font-size:11px;padding:0 4px}
.nav-item:hover{padding-left:4px}
.app-shell{animation:none}
.main-content{padding-bottom:70px}
.chat-form input,.modal input,.search-box input{font-size:16px}
.message-bubble{font-size:13px}
.delete-btn{min-width:40px;min-height:40px}
.toast{bottom:80px}
}`;
document.head.appendChild(style);
const welcome = chat.querySelector(".message-bubble");
if (welcome) welcome.textContent = "Hi, I'm Marki, your marksheet assistant. Ask me about student marks, results, toppers or class performance.";
window.sendToMarki = async function (message) {
  const text = message.trim().slice(0, 300);
  if (!text || busy) return;
  busy = true;
  addChatMessage(text, "user");
  const typing = document.createElement("div");
  typing.className = "chat-message bot-message typing-row";
  typing.innerHTML = '<div class="mini-marki">✳</div><div class="message-stack"><div class="message-author">Marki is thinking</div><div class="typing-bubble"><i></i><i></i><i></i></div></div>';
  chat.appendChild(typing);
  chat.scrollTop = chat.scrollHeight;
  const before = ctx;
  await new Promise(done => setTimeout(done, 400));
  if (ctx === before) {
    const result = MarkiEngine.answer(text, students, ctx, { total: totalMarks, pass: PASS_PERCENTAGE });
    ctx = result.ctx;
    const unclear = { en: "I did not quite understand that. Try asking who the topper is, or ask about a student by name.", ro: "Thora wazeh poochein: student, subject, topper ya class result.", ur: "براہ کرم سوال دوبارہ واضح لکھیں۔" };
    addChatMessage(result.text || (/\d/.test(text) ? markiReply(text) : unclear[MarkiEngine.language(text)]), "bot");
  }
  typing.remove();
  busy = false;
};
document.getElementById("clearChat").addEventListener("click", () => { ctx = {}; });
})();