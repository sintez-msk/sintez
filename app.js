async function fileKey(value) {
  const buf = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(value));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

const view = document.getElementById("view");
const searchInput = document.getElementById("searchInput");
const searchPanel = document.getElementById("searchPanel");
const sideStats = document.getElementById("sideStats");
const menuBtn = document.getElementById("menuBtn");
const sidebar = document.querySelector(".sidebar");

let INDEX = null;
let graphTimer = null;

const HOME_CARDS = [
  { kicker: "Карта", title: "Старт", text: "Точка входа и главные разделы базы.", href: "#/note/" + encodeURIComponent("Файлы/_maps/MOC — Старт.md") },
  { kicker: "Учение", title: "Синтез", text: "Ядро учения и связанные понятия.", href: "#/note/" + encodeURIComponent("Тезаурус Синтеза/Синтез · понятие.md") },
  { kicker: "Практика", title: "Эталонная практика", text: "Образ и ежедневные практики.", href: "#/note/" + encodeURIComponent("Практикование/Практики/Эталонная практика.md") },
  { kicker: "64", title: "64 Части", text: "Сетка Частей, Частностей и Синтезов.", href: "#/64" },
  { kicker: "Словарь", title: "Тезаурус", text: "Карточки понятий и определений.", href: "#/thesaurus" },
  { kicker: "Связи", title: "Граф", text: "Как заметки держатся друг за друга.", href: "#/graph" },
  { kicker: "Холст", title: "Старт.canvas", text: "Визуальная карта входа.", href: "#/canvas/" + encodeURIComponent("Файлы/_maps/Старт.canvas") },
  { kicker: "Здания", title: "ИВДИВО-Здания", text: "Материалы по зданиям и разработке.", href: "#/folder/" + encodeURIComponent("ИВДИВО-Здания") },
];

function noteHref(path) {
  return "#/note/" + encodeURIComponent(path);
}

function setActiveNav() {
  const hash = location.hash || "#/";
  document.querySelectorAll(".nav a").forEach((a) => {
    const key = a.dataset.nav;
    const on =
      (key === "home" && (hash === "#/" || hash === "#")) ||
      (key !== "home" && hash.startsWith("#/" + key));
    a.classList.toggle("active", on);
  });
}

async function loadIndex() {
  const res = await fetch("./data/index.json?v=my5skfe4");
  INDEX = await res.json();
  sideStats.innerHTML = `
    <div>${INDEX.stats.notes} заметок</div>
    <div>${INDEX.stats.thesaurus} карточек тезауруса</div>
    <div>${INDEX.stats.canvases} холстов</div>
  `;
}

function seriesGrid(items) {
  const byN = new Map(items.map((x) => [x.n, x]));
  let html = '<div class="grid64">';
  for (let n = 1; n <= 64; n += 1) {
    const item = byN.get(n);
    if (!item || !item.path) {
      html += `<div class="cell empty"><b>${String(n).padStart(2, "0")}</b><span>—</span></div>`;
    } else {
      html += `<a class="cell" href="${noteHref(item.path)}"><b>${String(n).padStart(2, "0")}</b><span>${escapeHtml(item.name)}</span></a>`;
    }
  }
  return html + "</div>";
}

function escapeHtml(s) {
  return String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function renderHome() {
  document.title = "Учение Синтеза ИВО";
  view.innerHTML = `
    <section class="hero">
      <h1>Учение Синтеза ИВО</h1>
      <p>Визуальная карта хранилища: учение, практики, 64 ИВДИВО, тезаурус и связи между заметками. Можно ходить по карточкам, сеткам и графу.</p>
      <div class="stats">
        <div class="stat">${INDEX.stats.notes} заметок</div>
        <div class="stat">${INDEX.series.parts.length} Частей</div>
        <div class="stat">${INDEX.stats.thesaurus} терминов</div>
        <div class="stat">${INDEX.stats.canvases} холстов</div>
      </div>
    </section>
    <section class="cards">
      ${HOME_CARDS.map((c) => `<a class="card" href="${c.href}"><div class="kicker">${c.kicker}</div><h3>${c.title}</h3><p>${c.text}</p></a>`).join("")}
    </section>
    <section class="section">
      <h2>64 Части</h2>
      ${seriesGrid(INDEX.series.parts)}
    </section>
  `;
}

function renderMap() {
  const folders = Object.entries(INDEX.folders).sort((a, b) => b[1] - a[1]);
  view.innerHTML = `
    <section class="hero"><h1>Карта разделов</h1><p>Крупные папки хранилища и холсты связей.</p></section>
    <section class="cards">
      ${folders.map(([name, count]) => `<a class="card" href="#/folder/${encodeURIComponent(name)}"><div class="kicker">${count} заметок</div><h3>${escapeHtml(name)}</h3><p>Открыть раздел</p></a>`).join("")}
    </section>
    <section class="section">
      <h2>Холсты</h2>
      <div class="cards">
        ${INDEX.canvases.map((c) => `<a class="card" href="#/canvas/${encodeURIComponent(c.path)}"><div class="kicker">canvas</div><h3>${escapeHtml(c.title)}</h3><p>${escapeHtml(c.path)}</p></a>`).join("")}
      </div>
    </section>
  `;
}

function render64(tab = "parts") {
  const tabs = [
    ["parts", "Части"],
    ["particularities", "Частности"],
    ["syntheses", "Синтезы"],
    ["matter", "Виды материи"],
    ["evolutions", "Эволюции"],
    ["organizations", "Организации"],
  ];
  view.innerHTML = `
    <section class="hero">
      <h1>64 ИВДИВО</h1>
      <p>Номер — общий ключ. Часть, Частность и Синтез с одним номером стоят рядом.</p>
    </section>
    <div class="tabs">
      ${tabs.map(([id, label]) => `<button type="button" data-tab="${id}" class="${id === tab ? "active" : ""}">${label}</button>`).join("")}
    </div>
    ${seriesGrid(INDEX.series[tab] || [])}
    <p class="muted" style="margin-top:16px"><a href="#/canvas/${encodeURIComponent("64 ИВДИВО/64 ИВДИВО — связи.canvas")}">Открыть холст связей 64 ИВДИВО</a></p>
  `;
  view.querySelectorAll(".tabs button").forEach((btn) => {
    btn.addEventListener("click", () => {
      location.hash = "#/64/" + btn.dataset.tab;
    });
  });
}

function renderThesaurus(query = "") {
  const q = query.trim().toLowerCase();
  const terms = INDEX.notes
    .filter((n) => n.folder === "Тезаурус Синтеза")
    .filter((n) => !q || `${n.title} ${n.name} ${n.excerpt}`.toLowerCase().includes(q))
    .sort((a, b) => a.title.localeCompare(b.title, "ru"));
  view.innerHTML = `
    <section class="hero"><h1>Тезаурус Синтеза</h1><p>${terms.length} карточек. Нажмите термин, чтобы открыть определение.</p></section>
    <label class="search" style="display:block;margin-bottom:16px">
      <span>Фильтр</span>
      <input id="termFilter" type="search" value="${escapeHtml(query)}" placeholder="Найти понятие…" />
    </label>
    <div class="thesaurus-grid">
      ${terms.map((n) => `<a class="term" href="${noteHref(n.path)}"><b>${escapeHtml(n.title)}</b><span>${escapeHtml(n.excerpt || n.name)}</span></a>`).join("")}
    </div>
  `;
  const input = document.getElementById("termFilter");
  input.addEventListener("input", () => renderThesaurus(input.value));
  input.focus();
  input.setSelectionRange(input.value.length, input.value.length);
}

function renderLibrary(folder = "") {
  const notes = INDEX.notes
    .filter((n) => !folder || n.folder === folder || n.folder.startsWith(folder + "/"))
    .sort((a, b) => a.title.localeCompare(b.title, "ru"));
  view.innerHTML = `
    <section class="hero"><h1>${folder ? escapeHtml(folder) : "Все заметки"}</h1><p>${notes.length} заметок в этом виде.</p></section>
    <div class="library-list">
      ${notes.map((n) => `<a class="lib-item" href="${noteHref(n.path)}"><span>${escapeHtml(n.title)}<br><small>${escapeHtml(n.folder || "корень")}</small></span><small>${n.degree} связей</small></a>`).join("")}
    </div>
  `;
}

async function renderNote(path) {
  view.innerHTML = `<p class="muted">Открываю заметку…</p>`;
  const res = await fetch("./data/notes/" + await fileKey(path) + ".json?v=my5skfe4");
  if (!res.ok) {
    view.innerHTML = `<section class="hero"><h1>Заметка не найдена</h1><p>${escapeHtml(path)}</p></section>`;
    return;
  }
  const note = await res.json();
  view.innerHTML = `
    <div class="crumbs">${escapeHtml(note.folder || "корень")}</div>
    <div class="note-layout">
      <article class="article">
        <div class="tags">${(note.tags || []).map((t) => `<span class="tag">${escapeHtml(t)}</span>`).join("")}</div>
        ${note.html}
      </article>
      <aside>
        <div class="side-card">
          <h3>Исходящие связи</h3>
          ${note.out.length ? note.out.map((x) => `<a href="${noteHref(x.path)}">${escapeHtml(x.title)}</a>`).join("") : "<span class='muted'>нет</span>"}
        </div>
        <div class="side-card">
          <h3>Кто ссылается</h3>
          ${note.back.length ? note.back.slice(0, 40).map((x) => `<a href="${noteHref(x.path)}">${escapeHtml(x.title)}</a>`).join("") : "<span class='muted'>нет</span>"}
        </div>
        <div class="side-card">
          <h3>Рядом</h3>
          <a href="#/graph/${encodeURIComponent(note.path)}">Показать на графе</a>
        </div>
      </aside>
    </div>
  `;
  document.title = note.title + " · Учение Синтеза ИВО";
}

async function renderCanvas(path) {
  view.innerHTML = `<p class="muted">Открываю холст…</p>`;
  const res = await fetch("./data/canvases/" + await fileKey(path) + ".json?v=my5skfe4");
  if (!res.ok) {
    view.innerHTML = `<section class="hero"><h1>Холст не найден</h1></section>`;
    return;
  }
  const canvas = await res.json();
  const nodes = canvas.nodes || [];
  const edges = canvas.edges || [];
  const minX = Math.min(...nodes.map((n) => n.x), 0) - 40;
  const minY = Math.min(...nodes.map((n) => n.y), 0) - 40;
  const maxX = Math.max(...nodes.map((n) => n.x + n.width), 800);
  const maxY = Math.max(...nodes.map((n) => n.y + n.height), 600);
  const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));
  const lines = edges.map((e) => {
    const a = byId[e.fromNode];
    const b = byId[e.toNode];
    if (!a || !b) return "";
    const x1 = a.x + a.width / 2 - minX;
    const y1 = a.y + a.height / 2 - minY;
    const x2 = b.x + b.width / 2 - minX;
    const y2 = b.y + b.height / 2 - minY;
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="rgba(154,106,36,.5)" stroke-width="2" />`;
  }).join("");
  view.innerHTML = `
    <section class="hero"><h1>${escapeHtml(path.split("/").pop().replace(/\.canvas$/, ""))}</h1><p>Холст Obsidian. Карточка заметки открывается кликом.</p></section>
    <div class="canvas-wrap" style="height:${Math.max(640, maxY - minY + 40)}px">
      <svg width="${maxX - minX}" height="${maxY - minY}" style="position:absolute;inset:0">${lines}</svg>
      ${nodes.map((n) => {
        const left = n.x - minX;
        const top = n.y - minY;
        const meta = n.file ? INDEX.notes.find((note) => note.path === n.file) : null;
        const title = n.type === "file"
          ? (meta?.title || (n.file || "").split("/").pop().replace(/\.md$/, "").replace(/\.canvas$/, ""))
          : (n.text || "").replace(/^#+\s*/gm, "");
        const excerpt = meta?.excerpt ? `<small>${escapeHtml(meta.excerpt)}</small>` : "";
        const href = n.type === "file" && n.file?.endsWith(".md") ? noteHref(n.file) : n.type === "file" && n.file?.endsWith(".canvas") ? "#/canvas/" + encodeURIComponent(n.file) : "";
        const tag = href ? "a" : "div";
        return `<${tag} class="canvas-node ${n.type}" href="${href}" style="left:${left}px;top:${top}px;width:${n.width}px;height:${n.height}px"><strong>${escapeHtml(title).replaceAll("\n", "<br>")}</strong>${excerpt}</${tag}>`;
      }).join("")}
    </div>
  `;
}

const FOLDER_COLORS = {
  "64 ИВДИВО": "#b8862e",
  "Тезаурус Синтеза": "#6d5bb0",
  "Учение Синтеза": "#2f8a7c",
  "Практикование": "#c45d60",
  "Файлы": "#3f74b0",
  "Стандарты Синтеза": "#a57a32",
  "Глоссарий Синтеза": "#6f8a2e",
  "90 Источники": "#a15d98",
};

function folderColor(folder) {
  return FOLDER_COLORS[folder] || "#8a8174";
}

function shortGraphTitle(title, limit = 22) {
  const text = String(title || "").replace(/^MOC — /, "").replace(/\s+/g, " ").trim();
  return text.length > limit ? text.slice(0, limit - 1) + "…" : text;
}

function labelPlacement(node, mode) {
  if (mode === "local" && node.side !== "center") {
    if (node.side === "left") return { x: node.x - 16, y: node.y, anchor: "end", transform: "" };
    return { x: node.x + 16, y: node.y, anchor: "start", transform: "" };
  }
  if (node.side === "center") return { x: node.x, y: node.y + 40, anchor: "middle", transform: "" };
  return { x: node.x, y: node.y + 28, anchor: "middle", transform: "" };
}

async function renderGraph(focus = "") {
  document.title = "Граф · Учение Синтеза ИВО";
  view.innerHTML = `
    <section class="hero">
      <h1>Граф связей</h1>
      <p>${focus ? "Окрестность выбранной заметки. Клик по узлу открывает его связи." : "Карта разделов. Клик по узлу открывает окрестность этой карты."}</p>
    </section>
    <div class="graph-shell">
      <svg id="graphSvg" class="graph-box" viewBox="0 0 1000 720"></svg>
      <aside class="graph-side" id="graphSide"></aside>
    </div>
  `;
  const res = await fetch((focus ? "./data/graphs/" + await fileKey(focus) + ".json" : "./data/graph.json") + "?v=my5skfe4");
  let data = await res.json();
  if (data.mode === "local" && window.innerWidth < 760) {
    const keep = new Set([data.focus, ...data.nodes.filter((n) => n.path !== data.focus).slice(0, 12).map((n) => n.path)]);
    data = {
      ...data,
      nodes: data.nodes.filter((n) => keep.has(n.path)),
      edges: data.edges.filter((e) => keep.has(e.from) && keep.has(e.to)),
      truncated: data.totalNeighbors > 12,
    };
  }
  if (!res.ok) {
    view.innerHTML = `<section class="hero"><h1>Граф недоступен</h1><p>${escapeHtml(data.error || "Ошибка")}</p></section>`;
    return;
  }
  drawGraph(document.getElementById("graphSvg"), document.getElementById("graphSide"), data);
}

function layoutOverview(nodes) {
  if (window.innerWidth < 760) {
    const ordered = [...nodes].sort((a, b) => a.folder.localeCompare(b.folder, "ru") || a.title.localeCompare(b.title, "ru"));
    return ordered.map((n, i) => ({
      ...n,
      x: -40,
      y: (i - (ordered.length - 1) / 2) * 28,
      side: "right",
    }));
  }
  const start = nodes.find((n) => /старт/i.test(n.title)) || nodes[0];
  const outer = nodes.filter((n) => n.path !== start.path && n.folder === "64 ИВДИВО");
  const inner = nodes.filter((n) => n.path !== start.path && n.folder !== "64 ИВДИВО");
  const laid = [{ ...start, x: 0, y: 0 }];
  inner.forEach((n, i) => {
    const angle = (i / Math.max(inner.length, 1)) * Math.PI * 2 - Math.PI / 2;
    laid.push({ ...n, x: Math.cos(angle) * 230, y: Math.sin(angle) * 230 });
  });
  outer.forEach((n, i) => {
    const angle = (i / Math.max(outer.length, 1)) * Math.PI * 2 - Math.PI / 2;
    laid.push({ ...n, x: Math.cos(angle) * 430, y: Math.sin(angle) * 430 });
  });
  return laid;
}

function layoutLocal(nodes, focus) {
  const center = nodes.find((n) => n.path === focus) || nodes[0];
  const others = nodes.filter((n) => n.path !== center.path);
  const narrow = window.innerWidth < 760;
  const laid = [{ ...center, x: narrow ? -70 : 0, y: 0, side: "center" }];
  if (narrow) {
    others.forEach((n, i) => {
      const y = (i - (others.length - 1) / 2) * 34;
      laid.push({ ...n, x: 36, y, side: "right" });
    });
    return laid;
  }
  const half = Math.ceil(others.length / 2);
  const columns = [
    { side: "left", items: others.slice(0, half), x: -250 },
    { side: "right", items: others.slice(half), x: 250 },
  ];
  for (const column of columns) {
    column.items.forEach((n, i) => {
      const y = (i - (column.items.length - 1) / 2) * 42;
      laid.push({ ...n, x: column.x, y, side: column.side });
    });
  }
  return laid;
}

function drawGraph(svg, side, data) {
  const nodes = data.mode === "local" ? layoutLocal(data.nodes, data.focus) : layoutOverview(data.nodes);
  const labelMode = data.mode === "local" || window.innerWidth < 760 ? "local" : "overview";
  const byPath = Object.fromEntries(nodes.map((n) => [n.path, n]));
  const edges = data.edges.map((e) => ({ a: byPath[e.from], b: byPath[e.to] })).filter((e) => e.a && e.b);
  const folders = [...new Set(nodes.map((n) => n.folder).filter(Boolean))];
  let selected = data.focus || null;
  let viewBox = { x: -500, y: -360, w: 1000, h: 720 };
  let drag = null;

  const fit = () => {
    const xs = [];
    const ys = [];
    for (const n of nodes) {
      const label = labelPlacement(n, labelMode);
      const reach = shortGraphTitle(n.title, window.innerWidth < 760 ? 16 : 22).length * 6.6;
      xs.push(n.x);
      if (label.anchor === "end") xs.push(label.x - reach);
      else if (label.anchor === "start") xs.push(label.x + reach);
      else xs.push(label.x - reach / 2, label.x + reach / 2);
      ys.push(n.y - 18, n.y + 18, label.y + 12);
    }
    const minX = Math.min(...xs) - 28;
    const maxX = Math.max(...xs) + 28;
    const minY = Math.min(...ys) - 28;
    const maxY = Math.max(...ys) + 28;
    viewBox = { x: minX, y: minY, w: Math.max(280, maxX - minX), h: Math.max(240, maxY - minY) };
    svg.setAttribute("viewBox", `${viewBox.x} ${viewBox.y} ${viewBox.w} ${viewBox.h}`);
  };

  const paint = () => {
    const hot = selected;
    svg.innerHTML = `
      ${edges.map((e) => {
        const active = hot && (e.a.path === hot || e.b.path === hot);
        const dim = hot && !active;
        return `<line class="graph-edge${dim ? " dim" : ""}${active ? " hot" : ""}" x1="${e.a.x}" y1="${e.a.y}" x2="${e.b.x}" y2="${e.b.y}" />`;
      }).join("")}
      ${nodes.map((n) => {
        const r = n.path === data.focus ? 16 : n.moc ? 12 : 9;
        const dim = hot && n.path !== hot && !edges.some((e) => (e.a.path === hot && e.b.path === n.path) || (e.b.path === hot && e.a.path === n.path));
        const label = labelPlacement(n, labelMode);
        const title = shortGraphTitle(n.title, window.innerWidth < 760 ? 16 : 22);
        const plate = n.side === "center"
          ? `<rect x="${n.x - title.length * 3.6}" y="${label.y - 11}" width="${title.length * 7.2}" height="20" rx="6" fill="#efe6d6"></rect>`
          : "";
        return `<g class="graph-node${dim ? " dim" : ""}" data-path="${escapeHtml(n.path)}">
          <circle cx="${n.x}" cy="${n.y}" r="${r}" fill="${folderColor(n.folder)}"></circle>
          ${plate}
          <text x="${label.x}" y="${label.y}" text-anchor="${label.anchor}">${escapeHtml(title)}</text>
        </g>`;
      }).join("")}
    `;
  };

  const showSide = (path) => {
    const node = nodes.find((n) => n.path === path);
    if (!node) {
      side.innerHTML = `
        <div class="graph-legend">${folders.map((f) => `<span><i style="background:${folderColor(f)}"></i>${escapeHtml(f)}</span>`).join("")}</div>
        <h3>Как смотреть</h3>
        <p>Колесо мыши приближает, перетаскивание двигает карту. Клик по узлу показывает его связи.</p>
        <p>${data.mode === "overview" ? `${nodes.length} карт разделов` : `${nodes.length - 1} связей на схеме`}</p>
        ${data.mode === "overview" ? `<div class="graph-links">${nodes.map((item) => `<a href="#/graph/${encodeURIComponent(item.path)}">${escapeHtml(item.title)}</a>`).join("")}</div>` : ""}
      `;
      return;
    }
    side.innerHTML = `
      <div class="graph-legend">${folders.map((f) => `<span><i style="background:${folderColor(f)}"></i>${escapeHtml(f)}</span>`).join("")}</div>
      <h3>${escapeHtml(node.title)}</h3>
      <p>${escapeHtml(node.folder || "корень")} · ${node.degree} связей${data.truncated && node.path === data.focus ? ` · на схеме ${nodes.length - 1} из ${data.totalNeighbors}` : ""}</p>
      <a href="${noteHref(node.path)}">Открыть заметку</a>
      <a href="#/graph/${encodeURIComponent(node.path)}">Показать связи</a>
      <a href="#/graph">Карта разделов</a>
      ${node.path === data.focus && data.neighbors ? `<div class="graph-links">${data.neighbors.slice(0, 80).map((item) => `<a href="#/graph/${encodeURIComponent(item.path)}">${escapeHtml(item.title)}</a>`).join("")}</div>${data.neighbors.length > 80 ? `<p>Ещё ${data.neighbors.length - 80} связей можно найти поиском.</p>` : ""}` : ""}
    `;
  };

  fit();
  paint();
  showSide(selected);

  svg.addEventListener("wheel", (ev) => {
    ev.preventDefault();
    const scale = ev.deltaY > 0 ? 1.12 : 0.9;
    const rect = svg.getBoundingClientRect();
    const mx = viewBox.x + ((ev.clientX - rect.left) / rect.width) * viewBox.w;
    const my = viewBox.y + ((ev.clientY - rect.top) / rect.height) * viewBox.h;
    viewBox.w *= scale;
    viewBox.h *= scale;
    viewBox.x = mx - ((ev.clientX - rect.left) / rect.width) * viewBox.w;
    viewBox.y = my - ((ev.clientY - rect.top) / rect.height) * viewBox.h;
    svg.setAttribute("viewBox", `${viewBox.x} ${viewBox.y} ${viewBox.w} ${viewBox.h}`);
  }, { passive: false });

  svg.addEventListener("pointerdown", (ev) => {
    const node = ev.target.closest(".graph-node");
    if (node) return;
    drag = { x: ev.clientX, y: ev.clientY, vx: viewBox.x, vy: viewBox.y };
    svg.setPointerCapture(ev.pointerId);
  });
  svg.addEventListener("pointermove", (ev) => {
    if (!drag) return;
    const rect = svg.getBoundingClientRect();
    viewBox.x = drag.vx - ((ev.clientX - drag.x) / rect.width) * viewBox.w;
    viewBox.y = drag.vy - ((ev.clientY - drag.y) / rect.height) * viewBox.h;
    svg.setAttribute("viewBox", `${viewBox.x} ${viewBox.y} ${viewBox.w} ${viewBox.h}`);
  });
  svg.addEventListener("pointerup", () => { drag = null; });

  svg.addEventListener("click", (ev) => {
    const node = ev.target.closest(".graph-node");
    if (!node) {
      selected = data.focus || null;
      paint();
      showSide(selected);
      return;
    }
    location.hash = "#/graph/" + encodeURIComponent(node.dataset.path);
  });
}

async function route() {
  if (graphTimer) cancelAnimationFrame(graphTimer);
  setActiveNav();
  sidebar.classList.remove("open");
  const hash = decodeURIComponent(location.hash || "#/");
  if (hash === "#/" || hash === "#") return renderHome();
  if (hash === "#/map") return renderMap();
  if (hash === "#/64" || hash.startsWith("#/64/")) return render64(hash.split("/")[2] || "parts");
  if (hash === "#/thesaurus") return renderThesaurus();
  if (hash === "#/graph") return renderGraph();
  if (hash.startsWith("#/graph/")) return renderGraph(hash.slice(8));
  if (hash === "#/library") return renderLibrary();
  if (hash.startsWith("#/folder/")) return renderLibrary(hash.slice(9));
  if (hash.startsWith("#/note/")) return renderNote(hash.slice(7));
  if (hash.startsWith("#/canvas/")) return renderCanvas(hash.slice(9));
  renderHome();
}

let searchWait = null;
searchInput.addEventListener("input", () => {
  clearTimeout(searchWait);
  const q = searchInput.value.trim();
  if (!q) {
    searchPanel.hidden = true;
    return;
  }
  searchWait = setTimeout(async () => {
    const needle = q.toLowerCase();
    const hits = INDEX.notes
      .filter((note) => `${note.title} ${note.name} ${note.folder} ${note.excerpt} ${(note.tags || []).join(" ")}`.toLowerCase().includes(needle))
      .slice(0, 40)
      .map((note) => ({ path: note.path, title: note.title, folder: note.folder, excerpt: note.excerpt }));
    searchPanel.hidden = false;
    searchPanel.innerHTML = hits.length
      ? hits.map((h) => `<a class="search-hit" href="${noteHref(h.path)}"><strong>${escapeHtml(h.title)}</strong><br><small>${escapeHtml(h.folder)} · ${escapeHtml(h.excerpt || "")}</small></a>`).join("")
      : `<div class="search-hit">Ничего не нашлось</div>`;
  }, 120);
});

searchPanel.addEventListener("click", () => {
  searchPanel.hidden = true;
  searchInput.value = "";
});

document.addEventListener("click", (e) => {
  if (!searchPanel.contains(e.target) && e.target !== searchInput) searchPanel.hidden = true;
});

menuBtn.addEventListener("click", () => sidebar.classList.toggle("open"));
window.addEventListener("hashchange", route);

try {
  await loadIndex();
  await route();
} catch (err) {
  view.innerHTML = `<section class="hero"><h1>Не удалось открыть базу</h1><p>${escapeHtml(err.message || err)}</p></section>`;
}
