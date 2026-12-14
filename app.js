const API = "https://api.github.com";
const $ = (id) => document.getElementById(id);
const form = $("search-form");
const input = $("repo-input");
const button = $("analyze-btn");
const results = $("results");
const emptyState = $("empty-state");
const errorBox = $("error-message");
const number = (value) => new Intl.NumberFormat("en-US", { notation: value >= 10000 ? "compact" : "standard", maximumFractionDigits: 1 }).format(value ?? 0);
const date = (value) => value ? new Date(value).toLocaleDateString(undefined,{year:"numeric",month:"short",day:"numeric"}) : "Unknown";
const escapeHTML = (value="") => String(value).replace(/[&<>"']/g, (c) => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const setHTML = (id, html) => { $(id).innerHTML = html; };

function parseRepository(value) {
  const raw = value.trim();
  let path = raw;
  if (/^https?:\\/\\//i.test(raw) || /^(www\\.)?github\\.com\\//i.test(raw)) {
    let url;
    try { url = new URL(/^https?:\\/\\//i.test(raw) ? raw : "https://" + raw); }
    catch { throw new Error("Enter a valid GitHub URL or owner/repository, for example vercel/next.js."); }
    if (url.hostname.toLowerCase() !== "github.com" && url.hostname.toLowerCase() !== "www.github.com") {
      throw new Error("Please enter a URL from github.com or use owner/repository format.");
    }
    path = url.pathname.replace(/^\\/+|\\/+$/g, "");
  }
  path = path.replace(/\\.git$/i, "");
  const parts = path.split("/");
  if (parts.length !== 2 || !/^[a-zA-Z0-9-]{1,39}$/.test(parts[0]) || !/^[a-zA-Z0-9_.-]+$/.test(parts[1])) {
    throw new Error("Enter a valid GitHub URL or owner/repository, for example vercel/next.js.");
  }
  return { owner: parts[0], repo: parts[1] };
}

async function github(path) {
  const response = await fetch(API + path, { headers: { Accept:"application/vnd.github+json", "X-GitHub-Api-Version":"2022-11-28" } });
  if (!response.ok) {
    if (response.status === 404) throw new Error("Repository not found, or it is private. Try a public repository.");
    if (response.status === 403 || response.status === 429) throw new Error("GitHub API rate limit reached. Wait a little and try again.");
    throw new Error("GitHub returned an error (" + response.status + "). Please try again.");
  }
  return response.json();
}

function renderLanguages(languages) {
  const entries = Object.entries(languages || {}).sort((a,b)=>b[1]-a[1]);
  const total = entries.reduce((sum,item)=>sum+item[1],0);
  if (!total) return '<p class="muted">No language data is available for this repository.</p>';
  return entries.slice(0,8).map(([name,bytes]) => {
    const pct = bytes / total * 100;
    return '<div class="language-row"><span class="language-name">'+escapeHTML(name)+'</span><div class="language-track"><div class="language-fill" style="width:'+pct.toFixed(2)+'%"></div></div><span class="language-percent">'+pct.toFixed(1)+'%</span></div>';
  }).join("");
}

function renderFiles(files) {
  if (!files.length) return '<p class="muted">No root files found.</p>';
  return files.slice(0,12).map(file => {
    const folder = file.type === "dir";
    return '<div class="file-row"><span class="file-icon">'+(folder?"▰":"▤")+'</span><span class="file-name">'+escapeHTML(file.name)+'</span><span class="file-type">'+(folder?"FOLDER":(file.name.includes(".")?escapeHTML(file.name.split(".").pop().toUpperCase()):"FILE"))+'</span></div>';
  }).join("");
}

function renderCommits(commits) {
  if (!commits.length) return '<p class="muted">No recent commits found.</p>';
  return commits.slice(0,5).map(commit => {
    const message = commit.commit?.message?.split("\n")[0] || "Commit";
    const author = commit.commit?.author?.name || commit.author?.login || "Unknown author";
    return '<div class="commit-row"><span class="commit-dot"></span><div class="commit-text"><span class="commit-message" title="'+escapeHTML(message)+'">'+escapeHTML(message)+'</span><span class="commit-meta">'+escapeHTML(author)+' · '+date(commit.commit?.author?.date)+'</span></div></div>';
  }).join("");
}

function renderContributors(contributors) {
  if (!contributors.length) return '<p class="muted">Contributor data is not available.</p>';
  return contributors.slice(0,5).map(person => '<div class="contributor-row"><img src="'+escapeHTML(person.avatar_url)+'" alt="" loading="lazy"><span class="contributor-name">'+escapeHTML(person.login)+'</span><span class="contributor-count">'+number(person.contributions)+' commits</span></div>').join("");
}

function buildInsights(repo, languages, commits, files) {
  const insights = [];
  const languageNames = Object.keys(languages || {});
  const hasReadme = files.some(f => f.name.toLowerCase().startsWith("readme"));
  const hasLicense = Boolean(repo.license);
  const daysSincePush = repo.pushed_at ? Math.floor((Date.now()-new Date(repo.pushed_at).getTime())/86400000) : null;
  if (daysSincePush === null) insights.push(["!", "No push activity timestamp is available."]);
  else if (daysSincePush <= 30) insights.push(["↗", "Recently updated: latest push was "+daysSincePush+" day"+(daysSincePush===1?"":"s")+" ago."]);
  else if (daysSincePush > 180) insights.push(["◷", "No recent push detected: latest push was "+daysSincePush+" days ago."]);
  else insights.push(["·", "Last recorded push was "+daysSincePush+" days ago."]);
  insights.push([hasReadme?"✓":"!", hasReadme?"A README file is present at the repository root.":"No root README detected. Consider adding setup and usage instructions."]);
  insights.push([hasLicense?"✓":"!", hasLicense?"A "+repo.license.spdx_id+" license is declared.":"No license detected. Clarify how others may use the project."]);
  if (languageNames.length) insights.push(["⌘", "The repository uses "+languageNames.slice(0,3).join(", ")+(languageNames.length>3?" and "+(languageNames.length-3)+" more":"")+"."]);
  if (repo.open_issues_count > 0) insights.push(["◎", number(repo.open_issues_count)+" open issues are listed. Review labels and response activity to understand project maintenance."]);
  if (!commits.length) insights.push(["◷","No recent commit entries were returned by the API."]);
  return insights.slice(0,5).map(([mark,text])=>'<div class="insight"><span class="insight-mark">'+mark+'</span><span>'+escapeHTML(text)+'</span></div>').join("");
}

function renderDetails(repo) {
  const rows = [
    ["Default branch",repo.default_branch],
    ["Created",date(repo.created_at)],
    ["Last updated",date(repo.updated_at)],
    ["Last push",date(repo.pushed_at)],
    ["Size",number(repo.size)+" KB"],
    ["Homepage",repo.homepage || "Not specified"],
    ["Owner",repo.owner?.login || "Unknown"]
  ];
  return rows.map(([label,value])=>'<div class="detail-row"><span>'+escapeHTML(label)+'</span><span>'+escapeHTML(value)+'</span></div>').join("");
}

async function analyze(value) {
  errorBox.textContent = "";
  let owner, repoName;
  try { ({owner,repo:repoName}=parseRepository(value)); }
  catch (error) { errorBox.textContent=error.message; return; }
  button.disabled = true;
  button.innerHTML = '<span>Analyzing…</span><span class="button-arrow">◌</span>';
  results.hidden = true;
  emptyState.hidden = false;
  emptyState.querySelector("p").textContent = "Analyzing "+owner+"/"+repoName+"…";
  emptyState.querySelector("span").textContent = "Fetching public repository data from GitHub.";
  try {
    const base = "/repos/"+encodeURIComponent(owner)+"/"+encodeURIComponent(repoName);
    const repo = await github(base);
    const [languages,files,commits,contributors] = await Promise.all([
      github(base+"/languages").catch(()=>({})),
      github(base+"/contents").catch(()=>[]),
      github(base+"/commits?per_page=5").catch(()=>[]),
      github(base+"/contributors?per_page=5").catch(()=>[])
    ]);
    $("repo-avatar").textContent = (repo.name || "R").charAt(0).toUpperCase();
    $("repo-owner").textContent = repo.owner.login+" /";
    $("repo-name").textContent = repo.name;
    $("repo-description").textContent = repo.description || "No repository description has been added.";
    $("repo-link").href = repo.html_url;
    $("repo-visibility").textContent = repo.private ? "PRIVATE" : "PUBLIC";
    $("repo-language").textContent = repo.language || "Language not specified";
    $("repo-license").textContent = repo.license?.spdx_id || "License not specified";
    $("stat-stars").textContent = number(repo.stargazers_count);
    $("stat-forks").textContent = number(repo.forks_count);
    $("stat-issues").textContent = number(repo.open_issues_count);
    $("stat-watchers").textContent = number(repo.subscribers_count);
    setHTML("language-content",renderLanguages(languages));
    setHTML("files-content",renderFiles(Array.isArray(files)?files:[]));
    setHTML("commits-content",renderCommits(Array.isArray(commits)?commits:[]));
    setHTML("contributors-content",renderContributors(Array.isArray(contributors)?contributors:[]));
    setHTML("insights-content",buildInsights(repo,languages,Array.isArray(commits)?commits:[],Array.isArray(files)?files:[]));
    setHTML("details-content",renderDetails(repo));
    $("updated-label").textContent = "FETCHED "+new Date().toLocaleTimeString();
    results.hidden = false;
    emptyState.hidden = true;
    results.scrollIntoView({behavior:"smooth",block:"start"});
  } catch (error) {
    errorBox.textContent = error.message || "Something went wrong.";
    emptyState.hidden = false;
    emptyState.querySelector("p").textContent = "We couldn't generate this report.";
    emptyState.querySelector("span").textContent = "Check the repository name and try again.";
  } finally {
    button.disabled = false;
    button.innerHTML = '<span>Analyze repository</span><span class="button-arrow">↗</span>';
  }
}

form.addEventListener("submit",(event)=>{event.preventDefault();analyze(input.value);});
document.querySelectorAll(".example").forEach((item)=>item.addEventListener("click",()=>{input.value=item.dataset.repo;analyze(input.value);}));
analyze(input.value);