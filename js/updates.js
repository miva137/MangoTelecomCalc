// Страница истории: загрузка раздела обновлений из README и безопасный вывод Markdown-подобной разметки.

function escapeHtml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function renderInline(value) {
  return escapeHtml(value).replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
}

function extractUpdates(markdown) {
  const heading = /^##\s+Выпуски и обновления\s*$/m;
  const match = heading.exec(markdown);
  if (!match) return "";

  const sectionStart = match.index + match[0].length;
  const nextHeading = /^##\s+/gm;
  nextHeading.lastIndex = sectionStart;
  const next = nextHeading.exec(markdown);
  return next
    ? markdown.slice(sectionStart, next.index).trim()
    : markdown.slice(sectionStart).trim();
}

function renderUpdates(markdown) {
  const items = extractUpdates(markdown)
    .split("\n")
    .filter((line) => /^\s*[-*]\s+/.test(line));

  if (!items.length) return '<p class="error">История обновлений не найдена.</p>';

  return `<h1>Выпуски и обновления</h1><ul>${items
    .map((line) => `<li>${renderInline(line.replace(/^\s*[-*]\s+/, ""))}</li>`)
    .join("")}</ul>`;
}

async function loadUpdates() {
  const content = document.querySelector("#updates-content");
  content.classList.remove("is-loaded");

  try {
    const response = await fetch("doc/README.md", { cache: "no-store" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const markdown = await response.text();
    const updatesSection = markdown.match(/## Выпуски и обновления\s*([\s\S]*?)(?:\n## |$)/);
    const latest = updatesSection?.[1].match(/^\s*-\s+(.+)$/m);
    if (latest) localStorage.setItem("mangoCalculatorSeenUpdates", latest[1].trim());
    content.innerHTML = renderUpdates(markdown);
    content.classList.add("is-loaded");
  } catch (error) {
    content.innerHTML = '<p class="error">Не удалось загрузить историю обновлений. Откройте проект через локальный веб-сервер или GitHub Pages.</p>';
    content.classList.add("is-loaded");
  }
}

function replayDocsPageAnimation() {
  document.body.classList.remove("page-replay");
  void document.body.offsetWidth;
  document.body.classList.add("page-replay");
}

window.addEventListener("pageshow", replayDocsPageAnimation);

loadUpdates();
