function exportCellText(td, additionalQuantity = 0, showNewQuantity = false) {
  const price = td.querySelector(".storage-price");
  const quantity = td.querySelector("input.number-qty");
  const newQuantity = td.querySelector("input.number-new-qty");
  const sipQuantity = td.querySelector("input.sip-qty");
  const option = td.querySelector("select");
  let text = price ? price.textContent.trim() : td.textContent.trim();
  if (sipQuantity) {
    text = `${text}\nКоличество SIP: ${Number(sipQuantity.value || 1)}`;
  }
  // Передаём в выгрузку параметры строк SIP-транка и облачного хранилища.
  if (option?.id.startsWith("sip-trunk-lines-")) {
    const lines = option.selectedOptions[0]?.textContent.trim() || option.value;
    text = [text, `Количество линий SIP-транка: ${lines}`].filter(Boolean).join("\n");
  } else if (option?.id === "storage" || option?.id.startsWith("storage-")) {
    const volume = option.selectedOptions[0]?.textContent.trim() || option.value;
    text = [text, `Объем облачного хранилища: ${volume}`].filter(Boolean).join("\n");
  }
  if (newQuantity && !quantity) {
    text = text.replace(/^Количество:/, "Стоимость:");
  }
  if (!quantity && (!newQuantity || !showNewQuantity)) {
    return text;
  }
  const quantities = [];
  if (quantity) {
    const quantityLabel =
      td.closest("tr")?.dataset.extraService === "dialogs"
        ? "Доп. каналы"
        : "Текущие номера";
    quantities.push(`${quantityLabel}: ${Number(quantity.value || 0)}`);
  }
  if (newQuantity || additionalQuantity) {
    const newTotal = Number(newQuantity?.value || 0) + Number(additionalQuantity || 0);
    quantities.push(`Новые номера: ${newTotal}`);
  }
  return [text, ...quantities].join("\n");
}

function exportServiceText(td) {
  const clone = td.cloneNode(true);
  clone.querySelectorAll("select, button, ul").forEach((node) => node.remove());
  clone.querySelectorAll(".number-limit-warning").forEach((node) => node.remove());
  clone.querySelectorAll("input").forEach((input) => {
    input.replaceWith(document.createTextNode(input.value || "0"));
  });
  return clone.textContent.replace(/\s+/g, " ").trim();
}

// Экспорт номера разделяет ежемесячную часть и разовую стоимость новых подключений.
function numberExportText(td, type) {
  const quantityInput = td.querySelector(
    type === "current" ? "input.number-qty" : "input.number-new-qty",
  );
  if (!quantityInput) return exportCellText(td);
  const quantity = Number(quantityInput.value || 0);
  if (type === "current") {
    const monthlyText = td.querySelector(".number-price-label")?.textContent.trim() || "";
    const tariffSelect = td.querySelector("select[id^=\"sim-tariff-\"]");
    const tariffText = tariffSelect
      ? tariffSelect.selectedOptions[0]?.textContent.trim() || tariffSelect.value
      : "";
    return [monthlyText, tariffText ? `Тариф SIM-карты: ${tariffText}` : "", `Количество: ${quantity}`]
      .filter(Boolean)
      .join("\n");
  }
  const onceText = td.querySelector(".number-once-summary")?.textContent.trim() || "0 руб. разово";
  return `${onceText}\nКоличество: ${quantity}`;
}

function collectExportRows(body, prefix = "") {
  return [...body.rows].flatMap((row) => {
    const service = prefix + exportServiceText(row.cells[0]);
    const numberRow = row.cells[1]?.querySelector("input.number-qty");
    const currentDiscounts = row.cells[3].querySelectorAll("input");
    const targetDiscounts = row.cells[6].querySelectorAll("input");
    if (numberRow) {
      const isDialog = row.dataset.extraService === "dialogs";
      const currentRow = {
        service: `${service} — ${isDialog ? "текущие каналы" : "текущие номера"}`,
        current: isDialog
          ? row.cells[1].querySelector(".number-price-label")?.textContent.trim() || ""
          : numberExportText(row.cells[1], "current"),
        currentDiscount: currentDiscounts[0]?.value || "",
        target: isDialog
          ? row.cells[4].querySelector(".number-price-label")?.textContent.trim() || ""
          : numberExportText(row.cells[4], "current"),
        targetDiscount: targetDiscounts[0]?.value || "",
        difference: exportCellText(row.cells[7]),
      };
      const result = [currentRow];
      const currentQuantity = Number(
        row.cells[1].querySelector("input.number-qty")?.value || 0,
      );
      const targetQuantity = Number(
        row.cells[4].querySelector("input.number-qty")?.value || 0,
      );
      const hasNewDialogChannels = isDialog && targetQuantity > currentQuantity;
      if (isDialog && !hasNewDialogChannels) return result;
      const newDialogQuantity = targetQuantity - currentQuantity;
      const targetDiscount = Number(targetDiscounts[0]?.value || 0);
      const newDialogAmount = round2(
        newDialogQuantity * DIALOG_CHANNEL * (1 - targetDiscount / 100),
      );
      result.push({
        service: `${service} — ${isDialog ? "новые каналы" : "новые номера"}`,
        current: isDialog
          ? `0 руб./мес.\nКоличество: 0`
          : numberExportText(row.cells[1], "new"),
        currentDiscount: isDialog ? "" : currentDiscounts[1]?.value || "",
        target: isDialog
          ? `${fmt(newDialogAmount)} руб./мес.\nКоличество: ${newDialogQuantity}`
          : numberExportText(row.cells[4], "new"),
        targetDiscount: isDialog
          ? targetDiscounts[0]?.value || ""
          : targetDiscounts[1]?.value || "",
        difference: exportCellText(row.cells[8]),
      });
      return result;
    }
    return [{
      service,
      current: exportCellText(row.cells[1]),
      currentDiscount: currentDiscounts[0]?.value || "",
      target: exportCellText(row.cells[4]),
      targetDiscount: targetDiscounts[0]?.value || "",
      difference: exportCellText(row.cells[7]),
    }];
  });
}

function buildExportData() {
  const single = isSingle();
  const kcOn = !$("kcCard").hidden;
  const mainCurrent = TARIFF_LABELS[$("current").value];
  const mainTarget = TARIFF_LABELS[$("target").value];
  const kcCurrent = TARIFF_LABELS[$("kcCurrent").value];
  const kcTarget = TARIFF_LABELS[$("kcTarget").value];
  const currentTariff =
    product === "kc"
      ? `КЦ: ${mainCurrent}`
      : kcOn
        ? `ВАТС: ${mainCurrent} / КЦ: ${kcCurrent}`
        : mainCurrent;
  const targetTariff =
    product === "kc"
      ? `КЦ: ${mainTarget}`
      : kcOn
        ? `ВАТС: ${mainTarget} / КЦ: ${kcTarget}`
        : mainTarget;
  const header = single
    ? ["Услуга", currentTariff, "Скидка, %"]
    : [
        "Услуга",
        currentTariff,
        "Скидка текущего, %",
        targetTariff,
        "Скидка нового, %",
        "Разница",
      ];
  const rows = collectExportRows($("body"));
  if (kcOn) rows.push(...collectExportRows($("kcBody"), "КЦ: "));

  const data = rows.map((row) =>
    single
      ? [row.service, row.current, row.currentDiscount]
      : [
          row.service,
          row.current,
          row.currentDiscount,
          row.target,
          row.targetDiscount,
          row.difference,
        ],
  );
  const totalRow = kcOn ? $("kcFoot").rows[1] : $("foot").rows[0];
  const onceRows = [$("foot"), ...(kcOn ? [$("kcFoot")] : [])].flatMap((footer) =>
        [...footer.rows].filter((row) =>
          row.classList.contains("once-total-row"),
        ),
      );
  [totalRow, ...onceRows].filter(Boolean).forEach((row) => {
    const cells = Array.from(row.cells, (cell) => exportCellText(cell));
    while (cells.length < 9) cells.push("");
    data.push(
      single
        ? [cells[0], cells[1], cells[3]]
        : cells.filter((_, index) => index !== 2 && index !== 5 && index !== 8),
    );
  });
  return [header, ...data];
}

function csvValue(value) {
  return '"' + String(value ?? "").replace(/"/g, '""') + '"';
}

function createCsv(rows) {
  return "\ufeff" + rows.map((row) => row.map(csvValue).join(";")).join("\r\n");
}

function xmlValue(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function excelColumnName(columnIndex) {
  let name = "";
  let value = columnIndex + 1;
  while (value > 0) {
    value -= 1;
    name = String.fromCharCode(65 + (value % 26)) + name;
    value = Math.floor(value / 26);
  }
  return name;
}

function writeUint16(view, offset, value) {
  view.setUint16(offset, value, true);
}

function writeUint32(view, offset, value) {
  view.setUint32(offset, value, true);
}

function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function createStoredZip(entries) {
  const encoder = new TextEncoder();
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  entries.forEach(([name, content]) => {
    const nameBytes = encoder.encode(name);
    const contentBytes = typeof content === "string"
      ? encoder.encode(content)
      : new Uint8Array(content);
    const checksum = crc32(contentBytes);
    const localHeader = new ArrayBuffer(30);
    const localView = new DataView(localHeader);
    writeUint32(localView, 0, 0x04034b50);
    writeUint16(localView, 4, 20);
    writeUint16(localView, 6, 0);
    writeUint16(localView, 8, 0);
    writeUint16(localView, 10, 0);
    writeUint16(localView, 12, 0);
    writeUint32(localView, 14, checksum);
    writeUint32(localView, 18, contentBytes.length);
    writeUint32(localView, 22, contentBytes.length);
    writeUint16(localView, 26, nameBytes.length);
    writeUint16(localView, 28, 0);
    localParts.push(new Uint8Array(localHeader), nameBytes, contentBytes);

    const centralHeader = new ArrayBuffer(46);
    const centralView = new DataView(centralHeader);
    writeUint32(centralView, 0, 0x02014b50);
    writeUint16(centralView, 4, 20);
    writeUint16(centralView, 6, 20);
    writeUint16(centralView, 8, 0);
    writeUint16(centralView, 10, 0);
    writeUint16(centralView, 12, 0);
    writeUint16(centralView, 14, 0);
    writeUint32(centralView, 16, checksum);
    writeUint32(centralView, 20, contentBytes.length);
    writeUint32(centralView, 24, contentBytes.length);
    writeUint16(centralView, 28, nameBytes.length);
    writeUint16(centralView, 30, 0);
    writeUint16(centralView, 32, 0);
    writeUint16(centralView, 34, 0);
    writeUint16(centralView, 36, 0);
    writeUint32(centralView, 38, 0);
    writeUint32(centralView, 42, offset);
    centralParts.push(new Uint8Array(centralHeader), nameBytes);
    offset += localHeader.byteLength + nameBytes.length + contentBytes.length;
  });

  const centralSize = centralParts.reduce((sum, part) => sum + part.length, 0);
  const endRecord = new ArrayBuffer(22);
  const endView = new DataView(endRecord);
  writeUint32(endView, 0, 0x06054b50);
  writeUint16(endView, 4, 0);
  writeUint16(endView, 6, 0);
  writeUint16(endView, 8, entries.length);
  writeUint16(endView, 10, entries.length);
  writeUint32(endView, 12, centralSize);
  writeUint32(endView, 16, offset);
  writeUint16(endView, 20, 0);

  const parts = [...localParts, ...centralParts, new Uint8Array(endRecord)];
  const output = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let outputOffset = 0;
  for (const part of parts) {
    output.set(part, outputOffset);
    outputOffset += part.length;
  }
  return output;
}

async function readZipEntries(url) {
  const archive = new Uint8Array(await (await fetch(url, { cache: "no-store" })).arrayBuffer());
  const view = new DataView(archive.buffer, archive.byteOffset, archive.byteLength);
  let endOffset = archive.length - 22;
  while (endOffset >= 0 && view.getUint32(endOffset, true) !== 0x06054b50) endOffset -= 1;
  if (endOffset < 0) throw new Error("Некорректный архив DOCX");
  const entryCount = view.getUint16(endOffset + 10, true);
  let centralOffset = view.getUint32(endOffset + 16, true);
  const decoder = new TextDecoder();
  const entries = [];
  for (let index = 0; index < entryCount; index += 1) {
    if (view.getUint32(centralOffset, true) !== 0x02014b50) {
      throw new Error("Некорректный каталог DOCX");
    }
    const method = view.getUint16(centralOffset + 10, true);
    const compressedSize = view.getUint32(centralOffset + 20, true);
    const nameLength = view.getUint16(centralOffset + 28, true);
    const extraLength = view.getUint16(centralOffset + 30, true);
    const commentLength = view.getUint16(centralOffset + 32, true);
    const localOffset = view.getUint32(centralOffset + 42, true);
    const name = decoder.decode(archive.subarray(centralOffset + 46, centralOffset + 46 + nameLength));
    const localNameLength = view.getUint16(localOffset + 26, true);
    const localExtraLength = view.getUint16(localOffset + 28, true);
    const dataOffset = localOffset + 30 + localNameLength + localExtraLength;
    const compressed = archive.slice(dataOffset, dataOffset + compressedSize);
    let content;
    if (method === 0) {
      content = compressed;
    } else if (method === 8 && typeof DecompressionStream !== "undefined") {
      const stream = new Blob([compressed]).stream().pipeThrough(
        new DecompressionStream("deflate-raw"),
      );
      content = new Uint8Array(await new Response(stream).arrayBuffer());
    } else {
      throw new Error("Метод сжатия DOCX не поддерживается браузером");
    }
    entries.push([name, content]);
    centralOffset += 46 + nameLength + extraLength + commentLength;
  }
  return entries;
}

function createXlsx(rows) {
  const xmlHeader = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  const columnWidths = Array.from(
    { length: Math.max(...rows.map((row) => row.length)) },
    (_, columnIndex) => {
      const longest = Math.max(
        ...rows.map((row) => String(row[columnIndex] ?? "").length),
      );
      const maxPixels = columnIndex === 0 ? 300 : 180;
      const pixels = Math.min(maxPixels, Math.max(70, longest * 7 + 14));
      return Math.max(10, Math.round((pixels - 5) / 7));
    },
  );
  const columns = columnWidths
    .map(
      (width, index) =>
        `<col min="${index + 1}" max="${index + 1}" width="${width}" customWidth="1"/>`,
    )
    .join("");
  const dataRows = rows
    .map((row, rowIndex) => {
      const isTotal = String(row[0] ?? "").startsWith("Итого");
      const style = rowIndex === 0 ? 1 : isTotal ? 2 : 0;
      const cells = row
        .map((value, columnIndex) => {
          const reference = `${excelColumnName(columnIndex)}${rowIndex + 1}`;
          return `<c r="${reference}" t="inlineStr" s="${style}"><is><t xml:space="preserve">${xmlValue(value)}</t></is></c>`;
        })
        .join("");
      return `<row r="${rowIndex + 1}">${cells}</row>`;
    })
    .join("");
  const worksheet = `${xmlHeader}<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><cols>${columns}</cols><sheetData>${dataRows}</sheetData></worksheet>`;
  const styles = `${xmlHeader}<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Times New Roman"/></font><font><b/><sz val="11"/><name val="Times New Roman"/></font></fonts><fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF4B183"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFCE4D6"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"><alignment vertical="center" wrapText="1"/></xf><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf><xf numFmtId="0" fontId="1" fillId="3" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;

  return createStoredZip([
    [
      "[Content_Types].xml",
      `${xmlHeader}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`,
    ],
    [
      "_rels/.rels",
      `${xmlHeader}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    ],
    [
      "xl/workbook.xml",
      `${xmlHeader}<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Итоги" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    ],
    [
      "xl/_rels/workbook.xml.rels",
      `${xmlHeader}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
    ],
    ["xl/styles.xml", styles],
    ["xl/worksheets/sheet1.xml", worksheet],
  ]);
}

function governmentExportValue(cell) {
  const select = cell.querySelector("select");
  if (select) return select.selectedOptions[0]?.textContent.trim() ?? select.value;
  const input = cell.querySelector("input");
  if (input) return input.value || "0";
  return cell.textContent.trim();
}

function buildGovernmentExportData() {
  const rows = [...$("governmentServicesBody").rows].map((row) => ({
    service: row.cells[0].textContent.trim(),
    quantity: governmentExportValue(row.cells[1]),
    monthly: row.cells[2].textContent.trim(),
    contract: row.cells[3].textContent.trim(),
  }));
  return {
    vats: rows.filter((row) => !row.service.startsWith("КЦ:")),
    kc: rows.filter((row) => row.service.startsWith("КЦ:")),
    period: $("governmentPeriod").textContent.trim(),
    total: $("governmentTotal").textContent.trim(),
  };
}

function governmentSpreadsheetRows(data) {
  return [
    ["Услуга", "Количество", "Стоимость за месяц, руб.", "Стоимость за контракт, руб."],
    ...[...data.vats, ...data.kc].map((row) => [
      row.service,
      row.quantity,
      row.monthly,
      row.contract,
    ]),
    ["Период", data.period, "", ""],
    ["Итого за контракт", "", "", data.total],
  ];
}

function setWordCellText(cell, text) {
  const namespace = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
  const paragraphs = cell.getElementsByTagNameNS(namespace, "p");
  let paragraph = paragraphs[0];
  if (!paragraph) {
    paragraph = cell.ownerDocument.createElementNS(namespace, "w:p");
    cell.appendChild(paragraph);
  }
  [...paragraph.getElementsByTagNameNS(namespace, "r")].forEach((run) => run.remove());
  const run = paragraph.ownerDocument.createElementNS(namespace, "w:r");
  const textNode = paragraph.ownerDocument.createElementNS(namespace, "w:t");
  textNode.textContent = String(text ?? "");
  run.appendChild(textNode);
  paragraph.appendChild(run);
}

function fillWordTable(table, rows, fiveColumns = true) {
  const namespace = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
  const tableRows = [...table.getElementsByTagNameNS(namespace, "tr")];
  const template = tableRows[1]?.cloneNode(true);
  if (!template) return;
  tableRows.slice(1).forEach((row) => row.remove());
  rows.forEach((values) => {
    const row = template.cloneNode(true);
    const cells = [...row.getElementsByTagNameNS(namespace, "tc")];
    const output = fiveColumns
      ? [values.service, values.quantity, "", values.monthly, values.contract]
      : values;
    cells.forEach((cell, index) => setWordCellText(cell, output[index] ?? ""));
    table.appendChild(row);
  });
}

async function createGovernmentDocx() {
  const entries = await readZipEntries("doc/Образец%20КП.docx");
  const documentEntry = entries.find(([name]) => name === "word/document.xml");
  if (!documentEntry) throw new Error("В шаблоне отсутствует word/document.xml");
  const source = new TextDecoder().decode(documentEntry[1]);
  const xml = new DOMParser().parseFromString(source, "application/xml");
  if (xml.querySelector("parsererror")) throw new Error("Не удалось прочитать шаблон КП");
  const namespace = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
  const tables = xml.getElementsByTagNameNS(namespace, "tbl");
  const data = buildGovernmentExportData();
  fillWordTable(tables[0], data.vats);
  fillWordTable(tables[1], data.kc);
  fillWordTable(tables[2], [["Период", data.period, "Итого за контракт", data.total]], false);
  documentEntry[1] = new XMLSerializer().serializeToString(xml);
  return createStoredZip(entries);
}

$("exportResults").onclick = async () => {
  const format = $("exportFormat").value;
  const governmentMode = isGovernmentMode();
  if (format === "docx" && !governmentMode) {
    $("exportFormat").value = "csv";
    return;
  }
  const governmentData = governmentMode ? buildGovernmentExportData() : null;
  const rows = governmentMode
    ? governmentSpreadsheetRows(governmentData)
    : buildExportData();
  const kcOn = !$("kcCard").hidden;
  const sectionName = $("mode").selectedOptions[0].textContent.trim();
  const productName = product === "kc" ? "КЦ" : kcOn ? "ВАТС + КЦ" : "ВАТС";
  const fileName = `${sectionName} ${governmentMode ? "КП" : productName}.${format}`;
  const button = $("exportResults");
  button.disabled = true;
  try {
    const content = format === "docx"
      ? await createGovernmentDocx()
      : format === "xlsx"
        ? createXlsx(rows)
        : createCsv(rows);
    const mime = format === "docx"
      ? "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
      : format === "xlsx"
        ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        : "text/csv;charset=utf-8";
    const url = URL.createObjectURL(new Blob([content], { type: mime }));
    const exportWindow = window.open("", "_blank");
    const startDownload = () => {
      const link = document.createElement("a");
      link.href = url;
      link.download = fileName;
      link.click();
    };
    if (exportWindow) {
      exportWindow.opener = null;
      const document = exportWindow.document;
      const downloadLink = document.createElement("a");
      downloadLink.href = url;
      downloadLink.download = fileName;
      downloadLink.textContent = `Скачать ${fileName}`;
      document.title = fileName;
      document.body.replaceChildren(downloadLink);
      downloadLink.click();
    } else {
      startDownload();
    }
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  } catch (error) {
    console.error(error);
    alert("Не удалось сформировать выгрузку: " + error.message);
  } finally {
    button.disabled = false;
  }
};

// Экспорт таблиц в CSV/Excel и первичная инициализация общих блоков страницы.

