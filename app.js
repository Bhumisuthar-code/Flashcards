const DATA = window.FLASHCARD_DATA;
const cards = DATA.cards;
const quotes = DATA.quotes;
const sourceLibrary = DATA.sourceLibrary;

const $ = id => document.getElementById(id);
const stateKey = "mdAnaesthesiaFlashcardsV3";
let saved = JSON.parse(localStorage.getItem(stateKey) || "{}");
if (!saved.stars) saved.stars = {};
if (!saved.notes) saved.notes = {};
if (!saved.ratings) saved.ratings = {};
if (!saved.seen) saved.seen = {};
let filtered = [];
let index = 0;
let answerVisible = false;
let dueQuote = false;
let studiedSinceQuote = 0;

function persist(){ localStorage.setItem(stateKey, JSON.stringify(saved)); }
function unique(arr){ return [...new Set(arr)].sort(); }

function populateFilters(){
  unique(cards.map(c=>c.paper)).forEach(p => $("paperFilter").insertAdjacentHTML("beforeend", `<option>${p}</option>`));
  refreshTopicOptions();
}
function refreshTopicOptions(){
  const paper = $("paperFilter").value;
  const topics = unique(cards.filter(c => paper==="all" || c.paper===paper).map(c=>c.topic));
  $("topicFilter").innerHTML = `<option value="all">All topics</option>` + topics.map(t=>`<option>${t}</option>`).join("");
}

function applyFilters(){
  const paper = $("paperFilter").value;
  const topic = $("topicFilter").value;
  const mode = $("modeFilter").value;
  const q = $("searchBox").value.trim().toLowerCase();
  filtered = cards.filter(c => {
    if (paper !== "all" && c.paper !== paper) return false;
    if (topic !== "all" && c.topic !== topic) return false;
    if (mode === "starred" && !saved.stars[c.id]) return false;
    if (mode === "weak" && saved.ratings[c.id] !== "again") return false;
    if (mode === "unseen" && saved.seen[c.id]) return false;
    if (q){
      const blob = [c.paper,c.topic,c.subtopic,c.question,c.source,...c.answer].join(" ").toLowerCase();
      if (!blob.includes(q)) return false;
    }
    return true;
  });
  if (!filtered.length) index = 0;
  else index = Math.min(index, filtered.length-1);
  answerVisible = false;
  dueQuote = false;
  render();
  renderAllCards();
}

function current(){ return filtered[index]; }

function render(){
  $("totalCards").textContent = cards.length;
  $("seenCards").textContent = Object.keys(saved.seen).length;
  $("starCount").textContent = Object.keys(saved.stars).filter(k=>saved.stars[k]).length;
  $("progressText").textContent = filtered.length ? `Card ${index+1} of ${filtered.length} visible cards` : "No cards match this filter.";
  $("progressBar").style.width = filtered.length ? `${((index+1)/filtered.length)*100}%` : "0%";
  if (!filtered.length){
    $("studyCard").classList.remove("hidden"); $("quoteCard").classList.add("hidden");
    $("cardPaper").textContent = "No cards";
    $("cardTopic").textContent = "Change filters";
    $("cardSubtopic").textContent = "";
    $("question").textContent = "No flashcards match the selected filters.";
    $("answerBox").innerHTML = ""; $("answerBox").classList.add("hidden");
    $("sourceBox").textContent = "";
    $("starBtn").classList.remove("active"); $("noteBox").value = "";
    return;
  }
  if (dueQuote){
    $("studyCard").classList.add("hidden");
    $("quoteCard").classList.remove("hidden");
    $("quoteText").textContent = quotes[Math.floor(Math.random()*quotes.length)];
    $("cardPaper").textContent = "Motivation";
    $("cardTopic").textContent = "Love break";
    $("starBtn").classList.remove("active");
    $("noteBox").value = "";
    return;
  }
  const c = current();
  saved.seen[c.id] = true; persist();
  $("studyCard").classList.remove("hidden"); $("quoteCard").classList.add("hidden");
  $("cardPaper").textContent = c.paper;
  $("cardTopic").textContent = c.topic;
  $("cardSubtopic").textContent = c.subtopic;
  $("question").textContent = c.question;
  $("answerBox").innerHTML = `<ul>${c.answer.map(a=>`<li>${escapeHtml(a)}</li>`).join("")}</ul>`;
  $("answerBox").classList.toggle("hidden", !answerVisible);
  $("showAnswerBtn").textContent = answerVisible ? "Hide answer" : "Show answer";
  $("sourceBox").textContent = `Source label: ${c.source}`;
  $("starBtn").textContent = saved.stars[c.id] ? "★" : "☆";
  $("starBtn").classList.toggle("active", !!saved.stars[c.id]);
  $("noteBox").value = saved.notes[c.id] || "";
  document.querySelectorAll(".rate").forEach(b => b.classList.toggle("selected", saved.ratings[c.id] === b.dataset.rating));
  $("seenCards").textContent = Object.keys(saved.seen).length;
}
function escapeHtml(s){ return s.replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[m])); }

function nextCard(){
  if (!filtered.length) return;
  if (!dueQuote){
    studiedSinceQuote++;
    if (studiedSinceQuote >= 3){
      dueQuote = true;
      render();
      return;
    }
  }
  dueQuote = false;
  index = (index + 1) % filtered.length;
  answerVisible = false;
  render();
}
function prevCard(){
  if (!filtered.length) return;
  dueQuote = false;
  index = (index - 1 + filtered.length) % filtered.length;
  answerVisible = false;
  render();
}

$("paperFilter").addEventListener("change", () => { refreshTopicOptions(); index=0; applyFilters(); });
$("topicFilter").addEventListener("change", () => { index=0; applyFilters(); });
$("modeFilter").addEventListener("change", () => { index=0; applyFilters(); });
$("searchBox").addEventListener("input", () => { index=0; applyFilters(); });
$("resetBtn").addEventListener("click", () => { $("paperFilter").value="all"; refreshTopicOptions(); $("topicFilter").value="all"; $("modeFilter").value="all"; $("searchBox").value=""; index=0; applyFilters(); });
$("showAnswerBtn").addEventListener("click", () => { answerVisible = !answerVisible; render(); });
$("nextBtn").addEventListener("click", nextCard);
$("heartContinueBtn").addEventListener("click", () => { dueQuote=false; studiedSinceQuote=0; index=(index+1)%filtered.length; answerVisible=false; render(); });
$("prevBtn").addEventListener("click", prevCard);
$("shuffleBtn").addEventListener("click", () => { if(filtered.length){ index = Math.floor(Math.random()*filtered.length); answerVisible=false; dueQuote=false; render(); }});
$("starBtn").addEventListener("click", () => { const c=current(); if(!c) return; saved.stars[c.id]=!saved.stars[c.id]; if(!saved.stars[c.id]) delete saved.stars[c.id]; persist(); render(); renderAllCards(); });
$("noteBox").addEventListener("input", () => { const c=current(); if(!c) return; saved.notes[c.id]=$("noteBox").value; persist(); });
document.querySelectorAll(".rate").forEach(btn => btn.addEventListener("click", () => { const c=current(); if(!c) return; saved.ratings[c.id]=btn.dataset.rating; persist(); render(); }));

$("allCardsBtn").addEventListener("click", () => { renderAllCards(); $("allCardsView").classList.remove("hidden"); $("sourceView").classList.add("hidden"); window.scrollTo({top:document.body.scrollHeight, behavior:"smooth"}); });
$("closeAllBtn").addEventListener("click", () => $("allCardsView").classList.add("hidden"));
$("sourceBtn").addEventListener("click", () => { renderSources(); $("sourceView").classList.remove("hidden"); $("allCardsView").classList.add("hidden"); window.scrollTo({top:document.body.scrollHeight, behavior:"smooth"}); });
$("closeSourceBtn").addEventListener("click", () => $("sourceView").classList.add("hidden"));

function renderAllCards(){
  const list = $("allCardsList");
  if (!list) return;
  list.innerHTML = filtered.map(c => `<article class="miniCard">
    <div class="miniMeta">${c.id} · ${c.paper} · ${c.topic} · ${saved.stars[c.id] ? "★ Starred" : "☆"}</div>
    <h3>${escapeHtml(c.subtopic)}</h3>
    <p><b>Q:</b> ${escapeHtml(c.question)}</p>
    <ul>${c.answer.map(a=>`<li>${escapeHtml(a)}</li>`).join("")}</ul>
    <p class="tiny"><b>Source:</b> ${escapeHtml(c.source)} ${saved.notes[c.id] ? " · Note: " + escapeHtml(saved.notes[c.id]) : ""}</p>
  </article>`).join("");
}
function renderSources(){
  $("sourceList").innerHTML = Object.entries(sourceLibrary).map(([k,v]) => `<div class="sourceItem"><b>${escapeHtml(k)}</b><br>${escapeHtml(v)}</div>`).join("");
}

populateFilters();
applyFilters();