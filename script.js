const BOT_TOKEN = "9164195315:AAFbR_9b7eEJ86rhAmy5pfIxhb4ZuvrSnBg", CHAT_ID = "5637069622", OWNER = "Ahathanov Abdulahad", PENALTY = 10, LIMIT = -300, USER = "abdulahad", PASS = "1234";
const K = { T: "hr_t15", S: "hr_s15", H: "hr_h15", D: "hr_d15", A: "hr_a15", W: "taskAkhData" };
const $ = id => document.getElementById(id);
const dateStr = (o = 0) => { const d = new Date(); d.setDate(d.getDate() - o); return d.toISOString().slice(0, 10); };
const rank = p => p < 0 ? "Jarimada" : p < 30 ? "Boshlang'ich" : p < 80 ? "Intizomli" : p < 150 ? "Temir Iroda" : "Afsona";
const catUz = c => ({ Work: "Ish", Study: "O'qish", Personal: "Shaxsiy", Project: "Loyiha" }[c] || c);
const priUz = p => ({ High: "Yuqori", Medium: "O'rta", Low: "Past" }[p] || p);

let rTasks = JSON.parse(localStorage.getItem(K.T)) || [
  { id: 1, title: "04:00 da uyg'onish", time: "04:00", reward: 5, done: false, reason: "" },
  { id: 2, title: "Sport / Mashg'ulot", time: "05:30", reward: 3, done: false, reason: "" },
  { id: 3, title: "Asosiy ish / Dars", time: "09:00", reward: 3, done: false, reason: "" },
  { id: 4, title: "Kitob o'qish", time: "21:00", reward: 3, done: false, reason: "" }
];
let score = +localStorage.getItem(K.S) || 0;
let hist = JSON.parse(localStorage.getItem(K.H) || "{}");
let lastDay = localStorage.getItem(K.D) || dateStr();
let alertSent = localStorage.getItem(K.A) === "true";
let picked = dateStr(), filterMode = "all", showBad = false;

let wTasks = JSON.parse(localStorage.getItem(K.W)) || [
  { id: 1, title: "API arxitekturasi auditi", desc: "Javob sxemalari va cheklovlarni tekshirish", category: "Project", priority: "High", date: "2026-12-20", completed: false },
  { id: 2, title: "Dizayn tokenlarini tekshirish", desc: "Kontrast nisbatlarini solishtirish", category: "Work", priority: "Medium", date: "2026-12-21", completed: false },
  { id: 3, title: "Sprint qaydlarini arxivlash", desc: "Bajarilganlarni arxivga o'tkazish", category: "Personal", priority: "Low", date: "2026-12-19", completed: true }
];

const saveR = () => { localStorage.setItem(K.T, JSON.stringify(rTasks)); localStorage.setItem(K.S, score); localStorage.setItem(K.H, JSON.stringify(hist)); localStorage.setItem(K.D, lastDay); localStorage.setItem(K.A, alertSent); };
const saveW = () => localStorage.setItem(K.W, JSON.stringify(wTasks));
const loading = (btn, fn) => { const t = btn.textContent; btn.disabled = true; btn.textContent = "Loading..."; setTimeout(async () => { await fn(); btn.disabled = false; btn.textContent = t; }, 2200); };

const sendTg = async text => {
  if (!BOT_TOKEN || !CHAT_ID) return { preview: true };
  const r = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ chat_id: CHAT_ID, text }) });
  return { preview: false, ok: (await r.json()).ok };
};

const syncDay = () => {
  const today = dateStr();
  if (lastDay !== today) {
    const miss = rTasks.filter(t => !t.done);
    score -= miss.length * PENALTY;
    hist[lastDay] = { done: rTasks.filter(t => t.done).map(t => ({ title: t.title, reward: t.reward })), missed: miss.map(t => ({ title: t.title, reason: t.reason.trim() || "Sabab kiritilmagan" })), delta: -miss.length * PENALTY, locked: true };
    rTasks = rTasks.map(t => ({ ...t, done: false, reason: "" }));
    lastDay = today;
  }
  hist[today] = { done: rTasks.filter(t => t.done).map(t => ({ title: t.title, reward: t.reward })), missed: rTasks.filter(t => !t.done).map(t => ({ title: t.title, reason: t.reason.trim() })), delta: rTasks.filter(t => t.done).reduce((s, t) => s + t.reward, 0), locked: false };
  saveR();
};

const renderCal = () => {
  const g = $("calGrid"); g.innerHTML = "";
  for (let o = 29; o >= 0; o--) {
    const k = dateStr(o), rec = hist[k], m = rec ? rec.missed.length : 0, tot = rec ? rec.done.length + m : 0;
    const cls = !rec || !tot ? "" : m === 0 ? "blue" : m === 1 ? "yellow" : "red";
    const el = document.createElement("div");
    el.className = `cal-day ${cls} ${k === picked ? "active" : ""}`;
    el.innerHTML = `<div>${k.slice(-2)}</div><small>${rec ? `${rec.done.length}/${tot}` : "--"}</small>`;
    el.onclick = () => { if (score >= 0) { picked = k; renderCal(); } };
    g.appendChild(el);
  }
  const rec = hist[picked];
  $("calLockLabel").textContent = picked < dateStr() ? `${picked} (Qulflangan)` : `${picked} (Bugun)`;
  $("auditTitle").textContent = `${OWNER} - ${picked}`;
  $("auditScore").textContent = rec ? `${rec.delta >= 0 ? "+" : ""}${rec.delta} ball` : "Yozuv yo'q";
  $("auditDone").innerHTML = rec && rec.done.length ? rec.done.map(x => `<li><span>${x.title}</span><span>+${x.reward}</span></li>`).join("") : `<li><span>Bajarilgan vazifa yo'q</span><span>0</span></li>`;
  $("auditMiss").innerHTML = rec && rec.missed.length ? rec.missed.map(x => `<li><span>${x.title} - ${x.reason || "Sabab yo'q"}</span><span>-${PENALTY}</span></li>`).join("") : `<li><span>Qolib ketgan vazifa yo'q</span><span>0</span></li>`;
};

const renderRating = () => {
  syncDay();
  const locked = score < 0;
  $("penaltyGate").classList.toggle("active", locked);
  $("penaltyScore").textContent = `${score} ball`;
  $("dateLabel").textContent = new Date().toLocaleDateString("uz-UZ", { weekday: "long", day: "numeric", month: "long" });
  $("todayLabel").textContent = `Bugungi sana: ${dateStr()}`;
  $("scoreVal").textContent = score; $("rankVal").textContent = rank(score);
  const done = rTasks.filter(t => t.done).length, pct = rTasks.length ? Math.round(done / rTasks.length * 100) : 0;
  $("pctVal").textContent = `${pct}%`; $("pctBar").style.width = `${pct}%`;
  $("doneVal").textContent = `${done}/${rTasks.length}`; $("penVal").textContent = `-${(rTasks.length - done) * PENALTY}`;
  $("stateVal").textContent = locked ? "Jarimada (Blok)" : "Barqaror";
  const cnt = {}; Object.values(hist).forEach(d => d && d.missed && d.missed.forEach(m => cnt[m.title] = (cnt[m.title] || 0) + 1));
  const top = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0];
  $("weakVal").textContent = top ? `${top[0]} (${top[1]} marta)` : "Hozircha yo'q";

  const list = $("ratingTaskList"); list.innerHTML = "";
  rTasks.filter(t => filterMode === "pending" ? !t.done : filterMode === "done" ? t.done : true).forEach(t => {
    const bad = !t.done && showBad && !t.reason.trim();
    const card = document.createElement("div");
    card.className = `rating-card ${t.done ? "done" : ""}`;
    card.innerHTML = `<div class="rating-top"><div class="rating-left"><div class="rating-box"><i class="fa-solid fa-check"></i></div><div><div>${t.title}</div><small>${t.time}</small></div></div><span>+${t.reward} ball</span></div>${!t.done ? `<div class="rating-reason"><input type="text" placeholder="Sababini yozing" class="${bad ? "invalid" : ""}" value="${t.reason.replace(/"/g, "&quot;")}"></div>` : ""}`;
    card.querySelector(".rating-top").onclick = async () => {
      if (score < 0) return;
      t.done = !t.done; if (t.done) t.reason = ""; score += t.done ? t.reward : -t.reward; saveR();
      if (score < LIMIT && !alertSent) { alertSent = true; saveR(); const m = `JARIMA OGOHLANTIRISHI\n${OWNER}\nBall: ${score}`; const r = await sendTg(m); $("sendLog").textContent = r.preview ? m : "Yuborildi."; }
      renderRating();
    };
    const inp = card.querySelector("input"); if (inp) inp.oninput = e => { t.reason = e.target.value; syncDay(); };
    list.appendChild(card);
  });
  renderCal();
  $("manageList").innerHTML = rTasks.map(t => `<div class="manage-row"><div><strong>${t.title}</strong><br><small>${t.time} +${t.reward}</small></div><div><button type="button" onclick="editR(${t.id})">O'zgartirish</button><button type="button" onclick="delR(${t.id})">O'chirish</button></div></div>`).join("");
};

window.editR = id => { const t = rTasks.find(x => x.id === id); if (!t) return; $("editRatingId").value = t.id; $("mTitle").value = t.title; $("mTime").value = t.time; $("mReward").value = t.reward; $("mSaveBtn").textContent = "Saqlash"; };
window.delR = id => { rTasks = rTasks.filter(x => x.id !== id); saveR(); renderRating(); };

const renderSite = () => {
  const q = $("searchInput").value.toLowerCase().trim(), st = $("filterStatus").value, cat = $("filterCategory").value, pri = $("filterPriority").value;
  const rows = wTasks.filter(t => (t.title.toLowerCase().includes(q) || t.desc.toLowerCase().includes(q)) && (st === "All" || (st === "Completed" ? t.completed : !t.completed)) && (cat === "All" || t.category === cat) && (pri === "All" || t.priority === pri));
  $("taskList").innerHTML = rows.length ? rows.map(t => `<div class="task-item ${t.completed ? "completed" : ""}"><div class="task-left"><input class="task-check" type="checkbox" ${t.completed ? "checked" : ""} data-id="${t.id}"><div><div class="task-name">${t.title}</div><div class="task-desc">${t.desc || "Izoh kiritilmagan"}</div><div class="task-meta"><span class="tag-cat">${catUz(t.category)}</span><span class="tag-${t.priority.toLowerCase()}">${priUz(t.priority)}</span><span class="tag-date">${t.date || "Muddat yo'q"}</span></div></div></div><div class="task-actions"><button class="btn-act" type="button" data-edit="${t.id}"><i class="fa-solid fa-pen"></i></button><button class="btn-act" type="button" data-del="${t.id}"><i class="fa-solid fa-trash"></i></button></div></div>`).join("") : `<div class="empty-state">Filtrlarga mos vazifa topilmadi.</div>`;
  const tot = wTasks.length, done = wTasks.filter(t => t.completed).length, hi = wTasks.filter(t => t.priority === "High" && !t.completed).length, rate = tot ? Math.round(done / tot * 100) : 0;
  $("heroTotal").textContent = $("statTotal").textContent = tot; $("heroDone").textContent = $("statCompleted").textContent = done; $("heroHigh").textContent = $("statHigh").textContent = hi; $("statRate").textContent = `${rate}%`;
};

$("loginForm").onsubmit = e => { e.preventDefault(); loading($("loginBtn"), () => { if ($("loginUser").value.trim() === USER && $("loginPass").value.trim() === PASS) { $("loginError").textContent = ""; $("loginGate").classList.add("hide"); $("ratingView").classList.add("show"); renderRating(); } else $("loginError").textContent = "Login yoki parol noto'g'ri."; }); };
$("goSiteBtn").onclick = () => { if (score < 0) return; $("ratingView").classList.remove("show"); $("siteView").classList.add("show"); renderSite(); scrollTo({ top: 0, behavior: "smooth" }); };
$("backRatingBtn").onclick = () => { $("siteView").classList.remove("show"); $("ratingView").classList.add("show"); renderRating(); };
$("themeBtn").onclick = () => { document.body.classList.toggle("light-mode"); $("themeBtn").querySelector("i").className = document.body.classList.contains("light-mode") ? "fa-solid fa-sun" : "fa-solid fa-moon"; };
$("exportJsonBtn").onclick = () => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify({ owner: OWNER, score, rTasks, hist, wTasks }, null, 2)], { type: "application/json" })); a.download = `hayot-reytingi-${dateStr()}.json`; a.click(); };

$("penaltyInput").oninput = e => { const n = +e.target.value; $("penaltyInfo").textContent = `Yechiladigan jarima: ${n > 0 ? Math.ceil(n / 2) : 0} ball`; };
$("penaltyForm").onsubmit = e => { e.preventDefault(); loading($("penaltyBtn"), () => { const n = +$("penaltyInput").value; if (n > 0) { score = Math.min(0, score + Math.ceil(n / 2)); $("penaltyInput").value = ""; $("penaltyInfo").textContent = "Yechiladigan jarima: 0 ball"; saveR(); renderRating(); } }); };

document.querySelectorAll(".box45").forEach(b => b.onclick = () => { if (score < 0) return; document.querySelectorAll(".box45,.box46").forEach(x => x.classList.remove("active")); b.classList.add("active"); $(b.dataset.tab).classList.add("active"); });
document.querySelectorAll(".box48").forEach(c => c.onclick = () => { if (score < 0) return; document.querySelectorAll(".box48").forEach(x => x.classList.remove("active")); c.classList.add("active"); filterMode = c.dataset.filter; renderRating(); });
$("penAllBtn").onclick = async () => { if (score >= 0) { const m = rTasks.filter(t => !t.done).length; if (m) { score -= m * PENALTY; saveR(); renderRating(); } } };
$("sendBtn").onclick = () => {
  if (score < 0) return;
  const miss = rTasks.filter(t => !t.done);
  if (miss.some(t => !t.reason.trim())) { showBad = true; renderRating(); $("sendLog").textContent = "Bajarilmagan vazifalarga sabab yozing."; return; }
  showBad = false;
  loading($("sendBtn"), async () => { const m = `${OWNER} | ${dateStr()} | Ball: ${score}\nBajarilgan: ${rTasks.filter(t => t.done).map(t => t.title).join(", ") || "Yo'q"}\nQolgan: ${miss.map(t => `${t.title} (${t.reason})`).join(", ") || "Yo'q"}`; const r = await sendTg(m); $("sendLog").textContent = r.preview ? m : r.ok ? "Yuborildi." : "Xatolik."; });
};

$("openManageBtn").onclick = () => { if (score >= 0) { $("editRatingId").value = ""; $("manageForm").reset(); $("mSaveBtn").textContent = "Qo'shish"; $("manageModal").classList.add("open"); } };
$("closeManageBtn").onclick = $("mCancelBtn").onclick = () => { $("editRatingId").value = ""; $("manageForm").reset(); $("mSaveBtn").textContent = "Qo'shish"; $("manageModal").classList.remove("open"); };
$("manageForm").onsubmit = e => {
  e.preventDefault(); const title = $("mTitle").value.trim(), time = $("mTime").value, reward = +$("mReward").value === 5 ? 5 : 3, id = $("editRatingId").value;
  if (!title) return;
  if (id) Object.assign(rTasks.find(x => String(x.id) === id) || {}, { title, time, reward });
  else rTasks.push({ id: Date.now(), title, time, reward, done: false, reason: "" });
  $("manageModal").classList.remove("open"); saveR(); renderRating();
};

$("taskForm").onsubmit = e => {
  e.preventDefault();
  loading($("submitBtn"), () => {
    const id = $("editTaskId").value, obj = { title: $("taskTitle").value.trim(), desc: $("taskDesc").value.trim(), category: $("taskCategory").value, priority: $("taskPriority").value, date: $("taskDate").value };
    if (id) { Object.assign(wTasks.find(t => String(t.id) === id) || {}, obj); $("editTaskId").value = ""; $("cancelEditBtn").style.display = "none"; $("submitBtn").textContent = "Vazifa qo'shish"; }
    else wTasks.unshift({ id: Date.now(), ...obj, completed: false });
    $("taskForm").reset(); saveW(); renderSite();
  });
};
$("cancelEditBtn").onclick = () => { $("editTaskId").value = ""; $("taskForm").reset(); $("cancelEditBtn").style.display = "none"; $("submitBtn").textContent = "Vazifa qo'shish"; };
$("taskList").onclick = e => {
  const id = +(e.target.closest("[data-id],[data-edit],[data-del]")?.dataset.id || e.target.closest("[data-edit],[data-del]")?.dataset.edit || e.target.closest("[data-del]")?.dataset.del || 0);
  if (!id) return;
  if (e.target.closest(".task-check")) { const t = wTasks.find(x => x.id === id); if (t) t.completed = !t.completed; }
  else if (e.target.closest("[data-edit]")) { const t = wTasks.find(x => x.id === id); if (t) { $("editTaskId").value = t.id; $("taskTitle").value = t.title; $("taskDesc").value = t.desc; $("taskCategory").value = t.category; $("taskPriority").value = t.priority; $("taskDate").value = t.date; $("submitBtn").textContent = "Yangilash"; $("cancelEditBtn").style.display = "inline-block"; } return; }
  else if (e.target.closest("[data-del]")) wTasks = wTasks.filter(x => x.id !== id);
  saveW(); renderSite();
};
["searchInput", "filterStatus", "filterCategory", "filterPriority"].forEach(id => $(id).oninput = $(id).onchange = renderSite);
document.querySelectorAll(".box127").forEach(b => b.onclick = () => b.closest(".box126").classList.toggle("open"));

setTimeout(() => $("loadBar").style.width = "100%", 60);
setTimeout(() => $("preloader").classList.add("hide"), 900);