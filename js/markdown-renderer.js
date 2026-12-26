// Простой рендерер документации для встроенных Markdown-файлов из папки doc.

const documentConfigs = {
  usage: { file: "doc/USAGE.md", title: "Инструкция по использованию" },
  technical: { file: "doc/TECHNICAL.md", title: "Техническая документация" },
};

function escapeHtml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function renderInline(value) {
  return escapeHtml(value)
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>')
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\*([^*]+)\*/g, "<em>$1</em>");
}

function renderMarkdown(markdown) {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const output = [];
  let paragraph = [];
  let listType = null;
  let inCodeBlock = false;
  let codeLines = [];
  let tableRows = [];

  const closeParagraph = () => {
    if (paragraph.length) {
      output.push(`<p>${renderInline(paragraph.join(" "))}</p>`);
      paragraph = [];
    }
  };

  const closeList = () => {
    if (listType) {
      output.push(`</${listType}>`);
      listType = null;
    }
  };

  const closeTable = () => {
    if (!tableRows.length) return;

    const header = tableRows[0];
    const body = tableRows.slice(1);
    output.push('<table>');
    output.push('<thead><tr>' + header.map((cell) => `<th>${renderInline(cell)}</th>`).join("") + '</tr></thead>');

    if (body.length) {
      output.push('<tbody>' + body.map((row) =>
        '<tr>' + row.map((cell) => `<td>${renderInline(cell)}</td>`).join("") + '</tr>'
      ).join("") + '</tbody>');
    }

    output.push('</table>');
    tableRows = [];
  };

  const closeBlock = () => {
    closeParagraph();
    closeList();
    closeTable();
  };

  const parseTableRow = (line) => {
    const trimmed = line.trim();
    if (!trimmed.startsWith('|') && !trimmed.includes('|')) return null;

    return trimmed
      .replace(/^\||\|$/g, '')
      .split('|')
      .map((cell) => cell.trim());
  };

  const isTableSeparator = (line) => {
    const cells = parseTableRow(line);
    return Boolean(cells && cells.length && cells.every((cell) => /^:?-{3,}:?$/.test(cell)));
  };

  for (const line of lines) {
    if (line.startsWith("```")) {
      if (inCodeBlock) {
        output.push(`<pre><code>${escapeHtml(codeLines.join("\n"))}</code></pre>`);
        codeLines = [];
        inCodeBlock = false;
      } else {
        closeBlock();
        inCodeBlock = true;
      }
      continue;
    }

    if (inCodeBlock) {
      codeLines.push(line);
      continue;
    }

    if (!line.trim()) {
      closeBlock();
      continue;
    }

    const tableRow = parseTableRow(line);
    if (tableRow) {
      if (!tableRows.length) {
        closeParagraph();
        closeList();
        tableRows.push(tableRow);
      } else if (isTableSeparator(line) && tableRows.length === 1) {
        // The separator belongs to Markdown table syntax, not table data.
      } else {
        tableRows.push(tableRow);
      }
      continue;
    }

    closeTable();

    const heading = line.match(/^(#{1,6})\s+(.+)$/);
    if (heading) {
      closeBlock();
      const level = heading[1].length;
      output.push(`<h${level}>${renderInline(heading[2])}</h${level}>`);
      continue;
    }

    const unorderedItem = line.match(/^\s*[-*]\s+(.+)$/);
    const orderedItem = line.match(/^\s*\d+[.)]\s+(.+)$/);
    const nextListType = unorderedItem ? "ul" : orderedItem ? "ol" : null;

    if (nextListType) {
      closeParagraph();
      if (listType !== nextListType) {
        closeList();
        listType = nextListType;
        output.push(`<${listType}>`);
      }
      output.push(`<li>${renderInline((unorderedItem || orderedItem)[1])}</li>`);
      continue;
    }

    closeList();
    paragraph.push(line.trim());
  }

  closeBlock();
  return output.join("\n");
}

async function loadDocument() {
  const params = new URLSearchParams(window.location.search);
  const key = params.get("doc") || "usage";
  const config = documentConfigs[key] || documentConfigs.usage;
  const content = document.querySelector("#markdown-content");
  const title = document.querySelector("#page-title");

  content.classList.remove("is-loaded");
  document.title = config.title;
  title.textContent = config.title;

  try {
    const response = await fetch(config.file, { cache: "no-store" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    content.innerHTML = renderMarkdown(await response.text());
    content.classList.add("is-loaded");
  } catch (error) {
    content.innerHTML = '<p class="error">Не удалось загрузить документ. Откройте проект через локальный веб-сервер или GitHub Pages.</p>';
    content.classList.add("is-loaded");
  }
}

function replayDocsPageAnimation() {
  document.body.classList.remove("page-replay");
  void document.body.offsetWidth;
  document.body.classList.add("page-replay");
}

window.addEventListener("pageshow", replayDocsPageAnimation);

loadDocument();
