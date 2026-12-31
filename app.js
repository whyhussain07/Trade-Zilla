const storeKey = "tradezillaSystemV1";
let state = loadState();
let calendarDate = new Date();
calendarDate.setDate(1);

function loadState() {
  try {
    return JSON.parse(localStorage.getItem(storeKey)) || { trades: [], daily: [], payouts: [], customRules: "" };
  } catch {
    return { trades: [], daily: [], payouts: [], customRules: "" };
  }
}
function saveState() { localStorage.setItem(storeKey, JSON.stringify(state)); }
function money(value) { const n = Number(value || 0); return (n < 0 ? "-$" : "$") + Math.abs(n).toFixed(2); }
function esc(value) { return String(value ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
function sortedTrades() { return [...state.trades].sort((a, b) => String(a.date).localeCompare(String(b.date))); }

document.querySelectorAll(".tabs button").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tabs button").forEach(b => b.classList.remove("active"));
    document.querySelectorAll(".tab").forEach(t => t.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById(btn.dataset.tab).classList.add("active");
    render();
  });
});

document.getElementById("tradeForm").addEventListener("submit", event => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(event.target));
  data.risk = Number(data.risk || 0);
  data.result = Number(data.result || 0);
  if (data.id) {
    state.trades = state.trades.map(t => t.id === data.id ? data : t);
  } else {
    data.id = uid();
    state.trades.push(data);
  }
  saveState();
  event.target.reset();
  setToday();
  render();
});
document.getElementById("resetFormBtn").addEventListener("click", () => { document.getElementById("tradeForm").reset(); setToday(); });
document.getElementById("sampleBtn").addEventListener("click", () => {
  const today = new Date().toISOString().slice(0, 10);
  state.trades.push(
    { id: uid(), date: today, pair: "XAUUSD", direction: "Long", setup: "Breakout Retest", setupPresent: "Yes", risk: 10, result: 20, emotion: "Calm", followedRules: "Yes", mistake: "None", lesson: "Waited for confirmation" },
    { id: uid(), date: today, pair: "EURUSD", direction: "Short", setup: "Liquidity Sweep", setupPresent: "Yes", risk: 10, result: -10, emotion: "Fear", followedRules: "Yes", mistake: "Early entry", lesson: "Wait for candle close" }
  );
  saveState(); render();
});

["filterPair", "filterResult", "filterRules", "filterSearch"].forEach(id => document.getElementById(id).addEventListener("input", renderTrades));

document.getElementById("dailyForm").addEventListener("submit", event => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(event.target));
  data.id = uid();
  state.daily.push(data);
  saveState(); event.target.reset(); setToday(); render();
});
document.getElementById("payoutForm").addEventListener("submit", event => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(event.target));
  data.id = uid();
  if (!data.received && data.profit && data.split) data.received = (Number(data.profit) * Number(data.split) / 100).toFixed(2);
  state.payouts.push(data);
  saveState(); event.target.reset(); setToday(); render();
});
document.getElementById("saveRulesBtn").addEventListener("click", () => {
  state.customRules = document.getElementById("customRules").value;
  saveState(); alert("Rules saved");
});
document.getElementById("prevMonthBtn").addEventListener("click", () => { calendarDate.setMonth(calendarDate.getMonth() - 1); renderCalendar(); });
document.getElementById("nextMonthBtn").addEventListener("click", () => { calendarDate.setMonth(calendarDate.getMonth() + 1); renderCalendar(); });

function renderStats() {
  const trades = sortedTrades();
  const wins = trades.filter(t => Number(t.result) > 0);
  const losses = trades.filter(t => Number(t.result) < 0);
  const net = trades.reduce((sum, t) => sum + Number(t.result || 0), 0);
  const grossWin = wins.reduce((sum, t) => sum + Number(t.result), 0);
  const grossLoss = Math.abs(losses.reduce((sum, t) => sum + Number(t.result), 0));
  let streak = 0;
  for (let i = trades.length - 1; i >= 0; i--) {
    const r = Number(trades[i].result);
    if (i === trades.length - 1) streak = r > 0 ? 1 : r < 0 ? -1 : 0;
    else if ((streak > 0 && r > 0) || (streak < 0 && r < 0)) streak += streak > 0 ? 1 : -1;
    else break;
  }
  statTotal.textContent = trades.length;
  statWinRate.textContent = trades.length ? Math.round(wins.length / trades.length * 100) + "%" : "0%";
  statNet.textContent = money(net);
  statPf.textContent = grossLoss ? (grossWin / grossLoss).toFixed(2) : grossWin ? "Infinity" : "0";
  statBreaks.textContent = trades.filter(t => t.followedRules === "No" || t.setupPresent === "No").length;
  statBest.textContent = trades.length ? money(Math.max(...trades.map(t => Number(t.result)))) : "$0";
  statWorst.textContent = trades.length ? money(Math.min(...trades.map(t => Number(t.result)))) : "$0";
  statStreak.textContent = streak > 0 ? streak + " wins" : streak < 0 ? Math.abs(streak) + " losses" : "0";
}

function drawEquity() {
  const canvas = document.getElementById("equityChart");
  const ctx = canvas.getContext("2d");
  const trades = sortedTrades();
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#0f172a"; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#334155"; ctx.lineWidth = 1;
  for (let i = 1; i < 5; i++) { const y = canvas.height / 5 * i; ctx.beginPath(); ctx.moveTo(50, y); ctx.lineTo(canvas.width - 30, y); ctx.stroke(); }
  if (!trades.length) { ctx.fillStyle = "#94a3b8"; ctx.font = "22px Arial"; ctx.fillText("Add trades to see equity curve", 60, 160); return; }
  let balance = 0;
  const points = [0, ...trades.map(t => balance += Number(t.result || 0))];
  const min = Math.min(...points, 0), max = Math.max(...points, 0), range = max - min || 1;
  const xStep = (canvas.width - 90) / Math.max(points.length - 1, 1);
  ctx.strokeStyle = "#22c55e"; ctx.lineWidth = 4; ctx.beginPath();
  points.forEach((p, i) => {
    const x = 50 + i * xStep;
    const y = canvas.height - 40 - ((p - min) / range) * (canvas.height - 80);
    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  });
  ctx.stroke();
  ctx.fillStyle = "#e5e7eb"; ctx.font = "18px Arial";
  ctx.fillText("High " + money(max), 55, 30);
  ctx.fillText("Low " + money(min), 55, canvas.height - 12);
  ctx.fillText("Net " + money(points[points.length - 1]), canvas.width - 190, 30);
}

function renderTrades() {
  const pair = filterPair.value.toLowerCase();
  const result = filterResult.value;
  const rules = filterRules.value;
  const search = filterSearch.value.toLowerCase();
  const rows = sortedTrades().filter(t => {
    const r = Number(t.result);
    return (!pair || String(t.pair).toLowerCase().includes(pair)) &&
      (!result || (result === "win" && r > 0) || (result === "loss" && r < 0) || (result === "be" && r === 0)) &&
      (!rules || t.followedRules === rules) &&
      (!search || JSON.stringify(t).toLowerCase().includes(search));
  });
  tradeRows.innerHTML = rows.map(t => {
    const rMultiple = Number(t.risk) ? (Number(t.result) / Number(t.risk)).toFixed(2) + "R" : "-";
    return `<tr><td>${esc(t.date)}</td><td>${esc(t.pair)}</td><td>${esc(t.direction)}</td><td>${esc(t.setup)}</td><td>${money(t.risk)}</td><td class="${Number(t.result) >= 0 ? "positive" : "negative"}">${money(t.result)}</td><td>${rMultiple}</td><td>${esc(t.emotion)}</td><td><span class="badge ${t.followedRules === "Yes" ? "good" : "bad"}">${esc(t.followedRules)}</span></td><td>${esc(t.mistake)}</td><td>${esc(t.lesson)}</td><td><button onclick="editTrade('${t.id}')">Edit</button> <button onclick="deleteTrade('${t.id}')">Delete</button></td></tr>`;
  }).join("") || `<tr><td colspan="12">No trades found</td></tr>`;
}
window.editTrade = id => {
  const trade = state.trades.find(t => t.id === id);
  if (!trade) return;
  const form = document.getElementById("tradeForm");
  Object.entries(trade).forEach(([key, value]) => { if (form.elements[key]) form.elements[key].value = value; });
  document.querySelector('[data-tab="dashboard"]').click();
  window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" });
};
window.deleteTrade = id => { if (confirm("Delete this trade")) { state.trades = state.trades.filter(t => t.id !== id); saveState(); render(); } };

function renderCalendar() {
  const year = calendarDate.getFullYear(), month = calendarDate.getMonth();
  calendarTitle.textContent = calendarDate.toLocaleString("en", { month: "long", year: "numeric" });
  const first = new Date(year, month, 1);
  const startDay = first.getDay();
  const days = new Date(year, month + 1, 0).getDate();
  let html = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(d => `<div class="day muted"><strong>${d}</strong></div>`).join("");
  for (let i = 0; i < startDay; i++) html += `<div class="day muted"></div>`;
  for (let day = 1; day <= days; day++) {
    const date = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    const dayTrades = state.trades.filter(t => t.date === date);
    const net = dayTrades.reduce((sum, t) => sum + Number(t.result || 0), 0);
    html += `<div class="day"><strong>${day}</strong>${dayTrades.length ? `<div>${dayTrades.length} trades</div><div class="${net >= 0 ? "positive" : "negative"}">${money(net)}</div>` : `<div>No trades</div>`}</div>`;
  }
  calendarGrid.innerHTML = html;
}

function groupAnalytics(field, targetId) {
  const groups = {};
  state.trades.forEach(t => {
    const key = t[field] || "Unknown";
    groups[key] ||= { count: 0, wins: 0, net: 0 };
    groups[key].count++;
    if (Number(t.result) > 0) groups[key].wins++;
    groups[key].net += Number(t.result || 0);
  });
  document.getElementById(targetId).innerHTML = Object.entries(groups).sort((a, b) => b[1].net - a[1].net).map(([key, g]) =>
    `<div class="analyticsRow"><span><strong>${esc(key)}</strong><br>${g.count} trades · ${Math.round(g.wins / g.count * 100)}% win</span><span class="${g.net >= 0 ? "positive" : "negative"}">${money(g.net)}</span></div>`
  ).join("") || "<p>No data yet</p>";
}
function renderAnalytics() {
  groupAnalytics("pair", "analyticsPair");
  groupAnalytics("setup", "analyticsSetup");
  groupAnalytics("mistake", "analyticsMistake");
  groupAnalytics("emotion", "analyticsEmotion");
}
function renderDaily() {
  dailyRows.innerHTML = [...state.daily].sort((a, b) => String(a.date).localeCompare(String(b.date))).map(d => {
    const profit = Number(d.endBalance || 0) - Number(d.startBalance || 0);
    return `<tr><td>${esc(d.date)}</td><td>${money(d.startBalance)}</td><td>${money(d.endBalance)}</td><td class="${profit >= 0 ? "positive" : "negative"}">${money(profit)}</td><td>${money(d.lowestEquity)}</td><td>${esc(d.notes)}</td><td><button onclick="deleteDaily('${d.id}')">Delete</button></td></tr>`;
  }).join("") || `<tr><td colspan="7">No daily records</td></tr>`;
}
window.deleteDaily = id => { state.daily = state.daily.filter(d => d.id !== id); saveState(); render(); };
function renderPayouts() {
  payoutTotal.textContent = money(state.payouts.reduce((sum, p) => sum + Number(p.received || 0), 0));
  payoutRows.innerHTML = [...state.payouts].sort((a, b) => String(a.date).localeCompare(String(b.date))).map(p =>
    `<tr><td>${esc(p.date)}</td><td>${esc(p.account)}</td><td>${money(p.profit)}</td><td>${esc(p.split)}%</td><td class="positive">${money(p.received)}</td><td><button onclick="deletePayout('${p.id}')">Delete</button></td></tr>`
  ).join("") || `<tr><td colspan="6">No payouts yet</td></tr>`;
}
window.deletePayout = id => { state.payouts = state.payouts.filter(p => p.id !== id); saveState(); render(); };

function download(name, content, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = name; a.click();
  URL.revokeObjectURL(url);
}
document.getElementById("exportJsonBtn").addEventListener("click", () => download("tradezilla-backup.json", JSON.stringify(state, null, 2), "application/json"));
document.getElementById("exportCsvBtn").addEventListener("click", () => {
  const headers = ["id", "date", "pair", "direction", "setup", "setupPresent", "risk", "result", "emotion", "followedRules", "mistake", "lesson"];
  const csv = [headers.join(","), ...state.trades.map(t => headers.map(h => `"${String(t[h] ?? "").replaceAll('"', '""')}"`).join(","))].join("\n");
  download("tradezilla-trades.csv", csv, "text/csv");
});
document.getElementById("importInput").addEventListener("change", async event => {
  const file = event.target.files[0];
  if (!file) return;
  const text = await file.text();
  if (file.name.endsWith(".json")) {
    const imported = JSON.parse(text);
    state = { trades: imported.trades || [], daily: imported.daily || [], payouts: imported.payouts || [], customRules: imported.customRules || "" };
  } else {
    state.trades = parseCsv(text);
  }
  saveState(); render(); alert("Import complete");
});
function parseCsv(text) {
  const lines = text.trim().split(/\r?\n/);
  const headers = splitCsvLine(lines.shift());
  return lines.filter(Boolean).map(line => {
    const values = splitCsvLine(line);
    const obj = {};
    headers.forEach((h, i) => obj[h] = values[i] || "");
    obj.id = obj.id || uid();
    obj.risk = Number(obj.risk || 0);
    obj.result = Number(obj.result || 0);
    return obj;
  });
}
function splitCsvLine(line) {
  const out = []; let cur = ""; let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; }
    else if (ch === '"') quoted = !quoted;
    else if (ch === "," && !quoted) { out.push(cur); cur = ""; }
    else cur += ch;
  }
  out.push(cur);
  return out;
}
function setToday() {
  const today = new Date().toISOString().slice(0, 10);
  document.querySelectorAll('input[type="date"]').forEach(input => { if (!input.value) input.value = today; });
}
function render() {
  renderStats(); drawEquity(); renderTrades(); renderCalendar(); renderAnalytics(); renderDaily(); renderPayouts();
  document.getElementById("customRules").value = state.customRules || "";
}
setToday();
render();

// Extended system modules
state.notebook ||= [];
state.playbooks ||= [];
state.backtests ||= [];
state.propAccounts ||= [];

function renderExtended() {
  if (document.getElementById("statExpectancy")) {
    const trades = sortedTrades();
    const net = trades.reduce((s,t)=>s+Number(t.result||0),0);
    statExpectancy.textContent = money(trades.length ? net / trades.length : 0);
  }
  groupAnalytics("strategy", "analyticsStrategy");
  groupAnalytics("date", "analyticsDay");
  renderTagsAnalytics();
  renderDiscipline();
  renderNotebook();
  renderPlaybooks();
  renderReplayOptions();
  renderBacktests();
  renderPropAccounts();
}
function renderTagsAnalytics() {
  const groups = {};
  state.trades.forEach(t => String(t.tags || "untagged").split(",").map(x=>x.trim()).filter(Boolean).forEach(tag => {
    groups[tag] ||= {count:0,wins:0,net:0};
    groups[tag].count++;
    if (Number(t.result)>0) groups[tag].wins++;
    groups[tag].net += Number(t.result||0);
  }));
  analyticsTags.innerHTML = Object.entries(groups).sort((a,b)=>b[1].net-a[1].net).map(([k,g])=>`<div class="analyticsRow"><span><strong>${esc(k)}</strong><br>${g.count} trades · ${Math.round(g.wins/g.count*100)}% win</span><span class="${g.net>=0?"positive":"negative"}">${money(g.net)}</span></div>`).join("") || "<p>No tags yet</p>";
}
function renderDiscipline() {
  const total = state.trades.length || 1;
  const followed = state.trades.filter(t=>t.followedRules==="Yes").length;
  const setup = state.trades.filter(t=>t.setupPresent==="Yes").length;
  const revenge = state.trades.filter(t=>t.emotion==="Revenge" || String(t.tags||"").toLowerCase().includes("revenge")).length;
  disciplineReport.innerHTML = `<div class="analyticsRow"><span>Followed rules</span><strong>${Math.round(followed/total*100)}%</strong></div><div class="analyticsRow"><span>Valid setup</span><strong>${Math.round(setup/total*100)}%</strong></div><div class="analyticsRow"><span>Revenge trades</span><strong>${revenge}</strong></div><div class="analyticsRow"><span>Discipline score</span><strong>${Math.round((followed+setup)/(total*2)*100)}%</strong></div>`;
}
document.getElementById("notebookForm")?.addEventListener("submit", e => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(e.target)); data.id = uid();
  state.notebook.unshift(data); saveState(); e.target.reset(); setToday(); renderExtended();
});
function renderNotebook() {
  notebookList.innerHTML = state.notebook.map(n=>`<div class="panel"><strong>${esc(n.date)} · ${esc(n.type)}</strong><h3>${esc(n.title)}</h3><p>${esc(n.body)}</p><button onclick="deleteNotebook('${n.id}')">Delete</button></div>`).join("") || "<p>No notes yet</p>";
}
window.deleteNotebook = id => { state.notebook = state.notebook.filter(n=>n.id!==id); saveState(); renderExtended(); };

document.getElementById("playbookForm")?.addEventListener("submit", e => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(e.target)); data.id = uid();
  state.playbooks.unshift(data); saveState(); e.target.reset(); renderExtended();
});
function renderPlaybooks() {
  playbookList.innerHTML = state.playbooks.map(p=>{
    const linked = state.trades.filter(t=>String(t.strategy||"").toLowerCase()===String(p.name||"").toLowerCase());
    const net = linked.reduce((s,t)=>s+Number(t.result||0),0);
    const wins = linked.filter(t=>Number(t.result)>0).length;
    return `<div class="panel"><h3>${esc(p.name)}</h3><p>${esc(p.market)} · ${esc(p.session)} · ${esc(p.riskRule)}</p><p><strong>Entry</strong> ${esc(p.entryRules)}</p><p><strong>Exit</strong> ${esc(p.exitRules)}</p><p><strong>Invalidation</strong> ${esc(p.invalidation)}</p><p>${linked.length} linked trades · ${linked.length?Math.round(wins/linked.length*100):0}% win · <span class="${net>=0?"positive":"negative"}">${money(net)}</span></p><button onclick="deletePlaybook('${p.id}')">Delete</button></div>`;
  }).join("") || "<p>No playbooks yet</p>";
}
window.deletePlaybook = id => { state.playbooks = state.playbooks.filter(p=>p.id!==id); saveState(); renderExtended(); };

function renderReplayOptions() {
  const current = replaySelect.value;
  replaySelect.innerHTML = sortedTrades().map(t=>`<option value="${t.id}">${esc(t.date)} ${esc(t.pair)} ${esc(t.setup)} ${money(t.result)}</option>`).join("") || `<option value="">No trades yet</option>`;
  if (current) replaySelect.value = current;
  drawReplay(1);
}
let replayTimer = null;
document.getElementById("replayPlayBtn")?.addEventListener("click", () => {
  let progress = 0;
  clearInterval(replayTimer);
  replayTimer = setInterval(()=>{ progress += 0.04; drawReplay(Math.min(progress,1)); if(progress>=1) clearInterval(replayTimer); }, 80);
});
document.getElementById("replayResetBtn")?.addEventListener("click", ()=>drawReplay(0));
document.getElementById("replaySelect")?.addEventListener("change", ()=>drawReplay(1));
function drawReplay(progress) {
  const canvas = document.getElementById("replayChart"); if(!canvas) return;
  const ctx = canvas.getContext("2d");
  const trade = state.trades.find(t=>t.id===replaySelect.value);
  ctx.clearRect(0,0,canvas.width,canvas.height); ctx.fillStyle="#0f172a"; ctx.fillRect(0,0,canvas.width,canvas.height);
  if(!trade){ ctx.fillStyle="#94a3b8"; ctx.font="22px Arial"; ctx.fillText("Add a trade to replay",60,160); replayInfo.innerHTML=""; return; }
  const entry = Number(trade.entry||0), exit = Number(trade.exit||entry), sl = Number(trade.stopLoss||entry), tp = Number(trade.takeProfit||exit);
  const values = [entry, exit, sl, tp].filter(Boolean);
  const min = Math.min(...values), max = Math.max(...values), range = max-min || 1;
  const y = v => canvas.height-50-((v-min)/range)*(canvas.height-100);
  const drawLine = (value,color,label) => { if(!value) return; ctx.strokeStyle=color; ctx.lineWidth=2; ctx.beginPath(); ctx.moveTo(60,y(value)); ctx.lineTo(canvas.width-60,y(value)); ctx.stroke(); ctx.fillStyle=color; ctx.font="18px Arial"; ctx.fillText(label+" "+value,70,y(value)-8); };
  drawLine(tp,"#22c55e","TP"); drawLine(entry,"#60a5fa","Entry"); drawLine(sl,"#ef4444","SL"); drawLine(exit,"#facc15","Exit");
  ctx.strokeStyle="#e5e7eb"; ctx.lineWidth=4; ctx.beginPath();
  for(let i=0;i<=40;i++){
    const p=i/40; if(p>progress) break;
    const wave = Math.sin(p*Math.PI*4)*range*0.08;
    const price = entry + (exit-entry)*p + wave*(1-p);
    const x=80+p*(canvas.width-160);
    i===0?ctx.moveTo(x,y(price)):ctx.lineTo(x,y(price));
  }
  ctx.stroke();
  replayInfo.innerHTML = `<p><strong>${esc(trade.pair)}</strong> ${esc(trade.direction)} · ${esc(trade.setup)} · Result <span class="${Number(trade.result)>=0?"positive":"negative"}">${money(trade.result)}</span></p><p>Emotion ${esc(trade.emotion)} · Rules ${esc(trade.followedRules)} · Mistake ${esc(trade.mistake)} · Lesson ${esc(trade.lesson)}</p>`;
}

document.getElementById("backtestForm")?.addEventListener("submit", e => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(e.target)); data.id = uid();
  state.backtests.unshift(data); saveState(); e.target.reset(); setToday(); renderExtended();
});
function renderBacktests() {
  backtestRows.innerHTML = state.backtests.map(b=>{
    const trades=Number(b.trades||0), wins=Number(b.wins||0);
    return `<tr><td>${esc(b.date)}</td><td>${esc(b.strategy)}</td><td>${esc(b.pair)}</td><td>${trades}</td><td>${wins}</td><td>${trades?Math.round(wins/trades*100):0}%</td><td>${esc(b.netR)}R</td><td>${esc(b.notes)}</td><td><button onclick="deleteBacktest('${b.id}')">Delete</button></td></tr>`;
  }).join("") || `<tr><td colspan="9">No backtests yet</td></tr>`;
}
window.deleteBacktest = id => { state.backtests = state.backtests.filter(b=>b.id!==id); saveState(); renderExtended(); };

document.getElementById("propForm")?.addEventListener("submit", e => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(e.target)); data.id = uid();
  state.propAccounts.unshift(data); saveState(); e.target.reset(); renderExtended();
});
function renderPropAccounts() {
  let totalNet = 0;
  propRows.innerHTML = state.propAccounts.map(p=>{
    const fees = Number(p.fee||0)+Number(p.resetFee||0);
    const net = Number(p.payout||0)-fees; totalNet += net;
    return `<tr><td>${esc(p.firm)}</td><td>${money(p.size)}</td><td>${esc(p.status)}</td><td>${money(fees)}</td><td class="positive">${money(p.payout)}</td><td class="${net>=0?"positive":"negative"}">${money(net)}</td><td>${esc(p.ddLeft)}%</td><td>${esc(p.notes)}</td><td><button onclick="deleteProp('${p.id}')">Delete</button></td></tr>`;
  }).join("") || `<tr><td colspan="9">No prop accounts yet</td></tr>`;
  propNet.textContent = money(totalNet);
}
window.deleteProp = id => { state.propAccounts = state.propAccounts.filter(p=>p.id!==id); saveState(); renderExtended(); };

const originalRender = render;
render = function(){ originalRender(); renderExtended(); };
render();
