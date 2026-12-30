/* ---------- Mobile menu ---------- */
const nav = document.getElementById("nav");
const menuBtn = document.querySelector(".menu-btn");

function setMenu(open) {
  nav.classList.toggle("open", open);
  menuBtn.setAttribute("aria-expanded", open);
  menuBtn.textContent = open ? "Close" : "Menu";
}
menuBtn.addEventListener("click", () => setMenu(!nav.classList.contains("open")));
nav.addEventListener("click", (e) => { if (e.target.closest("a")) setMenu(false); });
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && nav.classList.contains("open")) { setMenu(false); menuBtn.focus(); }
});

/* ---------- Highlight the current section in the menu ---------- */
const sections = [...document.querySelectorAll("main section[id]")];

const tocLinks = [...document.querySelectorAll(".toc a")];

// In the left sidebar, highlight the subsection being read
function markSubsection(atBottom) {
  const line = 140; // just below the fixed header
  const passed = (el) => el.getBoundingClientRect().top <= line;
  const section = sections.filter(passed).pop();
  const links = tocLinks.filter((a) => section && section.contains(a));
  // The current subsection is the last one whose heading has passed the line
  let current = links.filter((a) => passed(document.getElementById(a.hash.slice(1)))).pop() || links[0];
  // At the very bottom the last headings cannot reach the line, so use the one clicked, or the last
  if (atBottom && links.length) {
    current = links.find((a) => a.hash === location.hash) || links[links.length - 1];
  }
  tocLinks.forEach((a) => {
    if (a === current) a.setAttribute("aria-current", "true");
    else a.removeAttribute("aria-current");
  });
}

function markCurrent() {
  // The current section is the last one whose top has passed 30% of the window
  const line = window.innerHeight * 0.3;
  let current = sections[0];
  sections.forEach((s) => { if (s.getBoundingClientRect().top <= line) current = s; });
  // At the very bottom, the last section is current even if it is short
  const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
  if (atBottom) {
    current = sections[sections.length - 1];
  }
  nav.querySelectorAll("a").forEach((a) => {
    if (a.getAttribute("href") === `#${current.id}`) a.setAttribute("aria-current", "true");
    else a.removeAttribute("aria-current");
  });
  markSubsection(atBottom);
}
window.addEventListener("scroll", markCurrent, { passive: true });
window.addEventListener("resize", markCurrent);
window.addEventListener("hashchange", markCurrent);
markCurrent();

/* ---------- Publications ---------- */
const list = document.getElementById("pub-list");
const search = document.getElementById("pub-search");
const period = document.getElementById("pub-period");
const statusText = document.getElementById("pub-status");
const toggle = document.getElementById("pub-toggle");
const sorted = [...PUBLICATIONS].sort((a, b) => b.year - a.year);
let showAll = false;

function el(tag, text) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  return node;
}

function pubItem(p) {
  const li = el("li");
  const year = el("span", p.year ? String(p.year) : "Undated");
  year.className = "year";
  const body = el("div");

  const title = el("h4");
  if (p.link) {
    const a = el("a", p.title);
    a.href = p.link;
    title.append(a);
  } else {
    title.textContent = p.title;
  }

  // Show Prof. Mulaa's own name in bold
  const authors = el("p");
  p.authors.split(/(Mulaa FJ)/).forEach((part) => {
    authors.append(part === "Mulaa FJ" ? el("b", part) : part);
  });

  body.append(title, authors);
  if (p.venue) body.append(el("p", p.venue));
  li.append(year, body);
  return li;
}

function renderPubs() {
  const words = search.value.toLowerCase().split(/\s+/).filter(Boolean);
  const filtering = words.length > 0 || period.value !== "";
  const [from, to] = period.value ? period.value.split("-").map(Number) : [0, 9999];

  const items = sorted.filter((p) => {
    if (!filtering) return showAll || p.selected;
    const text = `${p.year} ${p.authors} ${p.title} ${p.venue}`.toLowerCase();
    return p.year >= from && p.year <= to && words.every((w) => text.includes(w));
  });

  list.replaceChildren(...items.map(pubItem));

  if (filtering) {
    statusText.textContent = items.length
      ? `${items.length} matching ${items.length === 1 ? "publication" : "publications"}`
      : "No publications match. Try a different word or choose All years.";
  } else {
    statusText.textContent = showAll ? `All ${items.length} publications` : "Selected publications";
  }
  toggle.hidden = filtering;
  toggle.textContent = showAll ? "Show selected only" : `Show all ${sorted.length} publications`;
}

search.addEventListener("input", renderPubs);
period.addEventListener("change", renderPubs);
document.getElementById("pub-form").addEventListener("submit", (e) => e.preventDefault());
toggle.addEventListener("click", () => {
  showAll = !showAll;
  renderPubs();
  if (!showAll) document.getElementById("publications").scrollIntoView();
});
renderPubs();

/* ---------- Expand or collapse every list ---------- */
const expandBtn = document.getElementById("expand-all");
let expanded = false;
expandBtn.addEventListener("click", () => {
  expanded = !expanded;
  document.querySelectorAll("details").forEach((d) => { d.open = expanded; });
  showAll = expanded;
  renderPubs();
  expandBtn.textContent = expanded ? "Collapse all sections" : "Expand all sections";
});

/* ---------- Printing: open every list, then restore ---------- */
let closedBefore = [];
window.addEventListener("beforeprint", () => {
  closedBefore = [...document.querySelectorAll("details:not([open])")];
  closedBefore.forEach((d) => { d.open = true; });
  list.replaceChildren(...sorted.map(pubItem));
});
window.addEventListener("afterprint", () => {
  closedBefore.forEach((d) => { d.open = false; });
  renderPubs();
});
