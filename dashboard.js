let tabsData = [];
let protectedUrls = new Set();
let activeType = "all";
let visibleItems = [];
const closedSections = new Set();

const isPdf = (url, title = "") => {
  try { return /\.pdf$/i.test(new URL(url).pathname) || /\.pdf($| - )/i.test(title); } catch { return false; }
};
const TYPE_RULES = [
  ["Google Sheets", /^https:\/\/docs\.google\.com\/spreadsheets\//i],
  ["Google Docs", /^https:\/\/docs\.google\.com\/document\//i],
  ["Google Slides", /^https:\/\/docs\.google\.com\/presentation\//i],
  ["Google Forms", /^https:\/\/docs\.google\.com\/forms\//i],
  ["Google Drive", /^https:\/\/drive\.google\.com\//i],
  ["Gmail", /^https:\/\/mail\.google\.com\//i],
  ["Google Colab", /^https:\/\/colab\.research\.google\.com\//i],
  ["YouTube", /^https?:\/\/([\w-]+\.)?(youtube\.com|youtu\.be)\//i],
  ["GitHub", /^https?:\/\/([\w-]+\.)?github\.com\//i],
  ["LinkedIn", /^https?:\/\/([\w-]+\.)?linkedin\.com\//i],
  ["ChatGPT", /^https?:\/\/(chatgpt\.com|chat\.openai\.com)\//i]
];
function knownType(url, title) {
  if (isPdf(url, title)) return "PDF files";
  const rule = TYPE_RULES.find(([, pattern]) => pattern.test(url));
  return rule ? rule[0] : null;
}
// Unlisted websites get their own category once 2 or more of their tabs are open.
function assignTypes() {
  const counts = new Map();
  for (const t of tabsData) if (!knownType(t.url, t.title)) counts.set(t.domain, (counts.get(t.domain) || 0) + 1);
  for (const t of tabsData) t.type = knownType(t.url, t.title) || (counts.get(t.domain) > 1 ? t.domain : "Other links");
}

const $ = id => document.getElementById(id);
const isSheet = url => /^https:\/\/docs\.google\.com\/spreadsheets\//i.test(url);

function canonical(url) {
  try {
    const u = new URL(url);
    ["utm_source","utm_medium","utm_campaign","utm_term","utm_content"].forEach(k => u.searchParams.delete(k));
    return u.href;
  } catch { return url; }
}
function domain(url) {
  try { return new URL(url).hostname.replace(/^www\./,""); } catch { return ""; }
}
function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
async function load() {
  $("status").textContent = "Scanning all Chrome windows…";
  const [tabs, saved] = await Promise.all([
    chrome.tabs.query({}),
    chrome.storage.local.get(["protectedUrls"])
  ]);
  protectedUrls = new Set(saved.protectedUrls || []);
  tabsData = tabs.filter(t => t.url && (/^https?:/i.test(t.url) || (/^file:/i.test(t.url) && isPdf(t.url)))).map(t => ({
    id:t.id, windowId:t.windowId, index:t.index, title:t.title || "(Untitled)",
    url:t.url, key:canonical(t.url), domain:domain(t.url), sheet:isSheet(t.url),
    protected:protectedUrls.has(canonical(t.url))
  }));
  assignTypes();
  render();
  $("status").textContent = `Loaded ${tabsData.length} tabs from ${new Set(tabsData.map(t=>t.windowId)).size} windows.`;
}
function groups() {
  const m = new Map();
  for (const t of tabsData) {
    if (!m.has(t.key)) m.set(t.key,{key:t.key,title:t.title,url:t.url,domain:t.domain,sheet:t.sheet,type:t.type,tabs:[]});
    m.get(t.key).tabs.push(t);
  }
  return [...m.values()];
}
function render() {
  const gs = groups();
  $("total").textContent = tabsData.length;
  $("sheets").textContent = tabsData.filter(t=>t.sheet).length;
  $("dups").textContent = gs.filter(g=>g.tabs.length>1).length;
  $("protected").textContent = tabsData.filter(t=>t.protected).length;
  $("windows").textContent = new Set(tabsData.map(t=>t.windowId)).size;
  const duplicateGroups = gs.filter(g=>g.tabs.length>1);
  const extraCopies = duplicateGroups.reduce((sum,g)=>sum+g.tabs.length-1,0);
  $("dupGroupsLive").textContent = duplicateGroups.length;
  if ($("sideDupCount")) $("sideDupCount").textContent = duplicateGroups.length;
  $("dupCopiesLive").textContent = extraCopies;
  $("uniqueLinksLive").textContent = gs.length;

  const query = $("search").value.toLowerCase();
  let items = $("layout").value === "grouped" ? gs : tabsData.map(t=>({...t,tabs:[t]}));
  items = items.filter(g => {
    const matches = `${g.title} ${g.url} ${g.domain} ${g.tabs.map(t=>t.windowId).join(" ")}`.toLowerCase().includes(query);
    if (!matches) return false;
    if ($("view").value==="sheets") return g.sheet;
    if ($("view").value==="duplicates") return g.tabs.length>1;
    if ($("view").value==="protected") return g.tabs.some(t=>t.protected);
    return true;
  });
  // Chips count what the search and view filters leave; clicking one narrows the list.
  const typeCounts = new Map();
  for (const g of items) typeCounts.set(g.type, (typeCounts.get(g.type) || 0) + g.tabs.length);
  if (activeType !== "all" && !typeCounts.has(activeType)) activeType = "all";
  const rank = name => name === "Other links" ? 1 : 0;
  const types = [...typeCounts].sort((a,b)=>rank(a[0])-rank(b[0]) || b[1]-a[1] || a[0].localeCompare(b[0]));
  $("chips").innerHTML = types.map(([name,count])=>`<button class="nav-item${name===activeType?" active":""}" data-type="${esc(name)}" aria-pressed="${name===activeType}">${esc(name)} <span class="nav-badge">${count}</span></button>`).join("");
  $("chips").querySelectorAll("[data-type]").forEach(b=>b.onclick=()=>{activeType=b.dataset.type;render();$("results").scrollIntoView({behavior:"smooth",block:"start"});});
  if (activeType !== "all") items = items.filter(g=>g.type===activeType);
  visibleItems = items;
  $("navOverview").classList.toggle("active", activeType === "all");

  const s = $("sort").value;
  if(s==="title") items.sort((a,b)=>a.title.localeCompare(b.title));
  if(s==="domain") items.sort((a,b)=>a.domain.localeCompare(b.domain));
  if(s==="window") items.sort((a,b)=>(a.tabs[0].windowId||0)-(b.tabs[0].windowId||0));
  if(s==="duplicates") items.sort((a,b)=>b.tabs.length-a.tabs.length);

  $("results").innerHTML = "";
  if(!items.length){$("results").innerHTML='<div class="empty">No tabs match your search.</div>';return;}
  const sections = new Map();
  for (const [name,count] of types) {
    if (activeType !== "all" && name !== activeType) continue;
    const section = document.createElement("details");
    section.className = "category";
    section.open = !closedSections.has(name);
    section.innerHTML = `<summary>${esc(name)} <span class="pill">${count} tab${count===1?"":"s"}</span></summary>`;
    section.ontoggle = () => section.open ? closedSections.delete(name) : closedSections.add(name);
    sections.set(name, section);
    $("results").appendChild(section);
  }
  for(const g of items){
    const wrap=document.createElement("section");wrap.className="group"+(g.tabs.length>1?" duplicate-group":" unique-group");
    const head=document.createElement("div");head.className="group-head";
    head.innerHTML=`<h3>${g.tabs.length>1?"⚡ ":"↗ "}${esc(g.title)} <span class="pill ${g.tabs.length>1?"dup-pill":""}">${g.tabs.length} tab${g.tabs.length===1?"":"s"}${g.sheet?" · Google Sheet":""}</span></h3><div>${esc(g.domain)} · ${g.tabs.length>1?"⚠ DUPLICATE LINK GROUP":"UNIQUE LINK"}</div>`;
    wrap.appendChild(head);
    for(const t of g.tabs){
      const row=document.createElement("div");row.className="tab";
      row.innerHTML=`<div>${t.protected?"🔒":"📄"}</div><div class="tab-title">${esc(t.title)}</div><div class="url">${esc(t.url)}</div><div class="meta">Window ${t.windowId}<br>Tab ${t.index+1}</div><div class="actions"><button class="open" data-open="${t.id}">Open</button><button class="protect" data-protect="${t.id}">${t.protected?"Unprotect":"Protect"}</button><button class="close" data-close="${t.id}">Close</button></div>`;
      wrap.appendChild(row);
    }
    sections.get(g.type).appendChild(wrap);
  }
  $("results").querySelectorAll("[data-open]").forEach(b=>b.onclick=()=>chrome.tabs.update(Number(b.dataset.open),{active:true}));
  $("results").querySelectorAll("[data-protect]").forEach(b=>b.onclick=async()=>{
    const t=tabsData.find(x=>x.id===Number(b.dataset.protect)); if(!t)return;
    if(t.protected) protectedUrls.delete(t.key); else protectedUrls.add(t.key);
    await chrome.storage.local.set({protectedUrls:[...protectedUrls]}); await load();
  });
  $("results").querySelectorAll("[data-close]").forEach(b=>b.onclick=async()=>{
    const t=tabsData.find(x=>x.id===Number(b.dataset.close)); if(!t)return;
    if(t.protected && !confirm("This tab is protected. Close it anyway?")) return;
    if(confirm(`Close this tab?\n\n${t.title}`)){await chrome.tabs.remove(t.id);await load();}
  });
}
async function closeDuplicates() {
  const duplicates=groups().filter(g=>g.tabs.length>1);
  const closeList=[];
  for(const g of duplicates){
    const protectedTabs=g.tabs.filter(t=>t.protected);
    const keep=protectedTabs[0] || g.tabs[0];
    for(const t of g.tabs) if(t.id!==keep.id && !t.protected) closeList.push(t);
  }
  if(!closeList.length){alert("No unprotected duplicate tabs to close.");return;}
  if(!confirm(`Found ${duplicates.length} duplicate groups.\nClose ${closeList.length} duplicate tabs and keep one copy per link? Protected tabs will stay open.`))return;
  await chrome.tabs.remove(closeList.map(t=>t.id)); await load();
}
async function moveDuplicates() {
  const dup=groups().filter(g=>g.tabs.length>1);
  if(!dup.length){alert("No duplicate links found.");return;}
  const target=dup[0].tabs[0].windowId;
  let moved=0;
  for(const g of dup) for(const t of g.tabs.slice(1)){
    try{await chrome.tabs.move(t.id,{windowId:target,index:-1});moved++;}catch(e){console.warn(e);}
  }
  await load();$("status").textContent=`Moved ${moved} duplicate copies to Window ${target}.`;
}
async function groupByDomain() {
  const domains=[...new Set(tabsData.map(t=>t.domain).filter(Boolean))];
  if(!domains.length)return;
  const w=await chrome.windows.create({focused:true});
  const target=w.id;
  for(const d of domains){
    const matching=tabsData.filter(t=>t.domain===d);
    for(const t of matching){try{await chrome.tabs.move(t.id,{windowId:target,index:-1});}catch(e){}}
  }
  await load();$("status").textContent="Moved scanned tabs into one window (website groups remain searchable).";
}

function category(url) {
  const known = knownType(url);
  if (known && known.startsWith("Google ")) return known;
  const host = domain(url).toLowerCase();
  if (host.includes("youtube.com") || host === "youtu.be") return "YouTube";
  if (host.includes("scaler.com")) return "Scaler";
  if (host.includes("github.com") || host.includes("githubusercontent.com")) return "GitHub";
  if (host.includes("colab.research.google.com")) return "Google Colab";
  if (host.includes("docs.google.com/spreadsheets")) return "Google Sheets";
  if (host.includes("docs.google.com")) return "Google Docs";
  if (host.includes("drive.google.com")) return "Google Drive";
  if (host.includes("mail.google.com")) return "Gmail";
  if (host.includes("linkedin.com")) return "LinkedIn";
  if (host.includes("stackoverflow.com")) return "Stack Overflow";
  if (host.includes("powerbi.com")) return "Power BI";
  if (host.includes("microsoft.com") || host.includes("office.com")) return "Microsoft 365";
  if (host.includes("chatgpt.com") || host.includes("openai.com")) return "ChatGPT / OpenAI";
  return host || "Other";
}

async function organizeCategories() {
  const categories = new Map();
  for (const tab of tabsData) {
    const name = category(tab.url);
    if (!categories.has(name)) categories.set(name, []);
    categories.get(name).push(tab);
  }
  if (!categories.size) {
    alert("No web tabs found.");
    return;
  }

  // Categories with 2+ tabs get their own window. One-tab categories are
  // collected into a single shared window to avoid creating many tiny windows.
  const multi = [...categories.entries()].filter(([, tabs]) => tabs.length > 1);
  const single = [...categories.entries()].filter(([, tabs]) => tabs.length === 1);
  const summary = [
    ...multi.map(([name, tabs]) => `${name}: ${tabs.length} tabs → own window`),
    ...(single.length ? [`Single-tab websites: ${single.length} tabs → one shared window`, ...single.map(([name]) => `  • ${name}`)] : [])
  ].join("\n");
  if (!confirm(
    `Create separate windows for website categories with multiple tabs, and combine all single-tab websites in one shared window?\n\n${summary}\n\nNo tabs will be closed. Protected tabs will also be moved.`
  )) return;

  let created = 0, moved = 0;
  const groupsToMove = [...multi.map(([name, tabs]) => [name, tabs]), ...(single.length ? [["Single-tab websites (shared)", single.flatMap(([, tabs]) => tabs)]] : [])];
  for (const [name, tabs] of groupsToMove) {
    let targetWindow;
    try {
      const win = await chrome.windows.create({ url: "chrome://newtab/", focused: false });
      targetWindow = win.id;
      created++;
    } catch (e) {
      console.error("Could not create category window", name, e);
      continue;
    }

    // Sort by URL so exact duplicate links sit together within each window.
    tabs.sort((a, b) => canonical(a.url).localeCompare(canonical(b.url)));
    for (const tab of tabs) {
      try {
        await chrome.tabs.move(tab.id, { windowId: targetWindow, index: -1 });
        moved++;
      } catch (e) {
        console.warn("Could not move tab to category window:", tab.url, e);
      }
    }
    // Remove the unused new-tab page if real tabs were moved into this window.
    try {
      const current = await chrome.tabs.query({ windowId: targetWindow });
      const blank = current.find(t => t.url === "chrome://newtab/" || t.url === "chrome://new-tab-page/");
      if (blank && current.length > 1) await chrome.tabs.remove(blank.id);
    } catch (e) {}
  }
  await load();
  $("status").textContent = `Organized ${moved} tabs into ${created} windows: multi-tab categories separated, single-tab websites combined. Duplicate links are adjacent.`;
}

async function protectVisible(){
  visibleItems.flatMap(g=>g.tabs).forEach(t=>protectedUrls.add(t.key));
  await chrome.storage.local.set({protectedUrls:[...protectedUrls]});await load();
}
async function saveSession(){
  const urls=tabsData.map(t=>({url:t.url,title:t.title,windowId:t.windowId}));
  await chrome.storage.local.set({savedSession:urls});
  $("status").textContent=`Saved ${urls.length} tab URLs.`;
}
async function restoreSession(){
  const data=await chrome.storage.local.get(["savedSession"]);const saved=data.savedSession||[];
  if(!saved.length){alert("No saved session found yet.");return;}
  if(!confirm(`Restore ${saved.length} saved tabs? This will open them again and may create duplicates.`))return;
  for(const t of saved) await chrome.tabs.create({url:t.url,active:false});
  $("status").textContent=`Restored ${saved.length} saved tabs.`;
}
function exportCSV(){
  const rows=[["Title","URL","Domain","Window ID","Tab Index","Google Sheet","Protected","Duplicate Count","Category"]];
  for(const g of groups())for(const t of g.tabs)rows.push([t.title,t.url,t.domain,t.windowId,t.index,t.sheet?"Yes":"No",t.protected?"Yes":"No",g.tabs.length,t.type]);
  const csv=rows.map(r=>r.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(",")).join("\r\n");
  const blob=new Blob(["\uFEFF"+csv],{type:"text/csv;charset=utf-8"});
  const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="Chrome_Tab_Manager.csv";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
$("refresh").onclick=load;$("saveSession").onclick=saveSession;$("restoreSession").onclick=restoreSession;$("export").onclick=exportCSV;
$("closeDuplicates").onclick=closeDuplicates;
$("protectVisible").onclick=protectVisible;$("unprotectAll").onclick=async()=>{if(confirm("Remove protection from all tabs?")){protectedUrls.clear();await chrome.storage.local.set({protectedUrls:[]});await load();}};
$("showDuplicates").onclick=()=>{activeType="all";$("view").value="duplicates";render();};
$("search").oninput=render;$("view").onchange=render;$("sort").onchange=render;$("layout").onchange=render;
load();
// Dashboard navigation shortcuts
if ($("dupReview")) $("dupReview").onclick = () => { activeType="all"; $("view").value="duplicates"; render(); $("results").scrollIntoView({behavior:"smooth",block:"start"}); };
if ($("navOverview")) $("navOverview").onclick = () => { activeType="all"; $("view").value="all"; $("search").value=""; render(); window.scrollTo({top:0,behavior:"smooth"}); };
if ($("navSheets")) $("navSheets").onclick = () => { activeType="all"; $("view").value="sheets"; render(); $("results").scrollIntoView({behavior:"smooth",block:"start"}); };
if ($("navProtected")) $("navProtected").onclick = () => { activeType="all"; $("view").value="protected"; render(); $("results").scrollIntoView({behavior:"smooth",block:"start"}); };

// Organization actions are intentionally tucked into Settings to prevent accidental layout changes.
const settingsBackdrop = $("settingsBackdrop");
const openSettings = () => { settingsBackdrop.hidden = false; $("closeSettings").focus(); };
const closeSettings = () => { settingsBackdrop.hidden = true; $("openSettings").focus(); };
$("openSettings").onclick = openSettings;
$("closeSettings").onclick = closeSettings;
settingsBackdrop.addEventListener("click", e => { if (e.target === settingsBackdrop) closeSettings(); });
document.addEventListener("keydown", e => { if (e.key === "Escape" && !settingsBackdrop.hidden) closeSettings(); });
$("settingsGroupDomain").onclick = groupByDomain;
$("settingsOrganizeCategories").onclick = organizeCategories;
$("settingsMoveDuplicates").onclick = moveDuplicates;
