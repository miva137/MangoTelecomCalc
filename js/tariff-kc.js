// Выводит список выбранных функций КЦ с кнопкой удаления
function renderKcChips() {
  const ul = $("kcChips");
  ul.replaceChildren();
  kcState.selected.forEach((idx) => {
    const param = KC_DATA.rows[idx].parameter;
    ul.appendChild(
      makeChip(param, () => {
        kcState.selected = kcState.selected.filter((x) => x !== idx);
        // Количество удалённой строки больше не участвует в расчёте КЦ
        delete kcState.qty[idx];
        renderKc();
      }),
    );
  });
}

// Показывает или скрывает блок КЦ и строит его таблицу и итоги
function renderKc() {
  refreshSelects();
  const kcUnavailable =
    product === "vats" && isSingle() && $("current").value === "virtual_number";
  if (kcUnavailable) $("addKc").checked = false;
  // Блок КЦ виден только для ВАТС и при включённом флажке
  const on = product === "vats" && !kcUnavailable && $("addKc").checked;
  $("kcToggle").hidden = product !== "vats" || kcUnavailable;
  $("kcCard").hidden = !on;
  $(on ? "kcExportHost" : "mainExportHost").appendChild(
    $("exportControls"),
  );
  $("kcCard").classList.toggle(
    "kc-current-unavailable",
    on && $("current").value === "virtual_number",
  );
  $("kcCard").classList.toggle(
    "kc-target-unavailable",
    on && !isSingle() && $("target").value === "virtual_number",
  );
  $("kcCurrent").closest(".field").hidden =
    on && $("current").value === "virtual_number";
  $("kcTarget").closest(".field").hidden =
    on && !isSingle() && $("target").value === "virtual_number";
  if (!on) return;
  // Если КЦ был выключен, инициализируем при первом включении
  if (kcState.selected.length === 0) {
    KC_DATA.rows.forEach((r, i) => {
      if (i > 0 && DEFAULT_KC_FEATURES.includes(r.parameter)) {
        kcState.selected.push(i);
        kcState.qty[i] = 0;
      }
    });
  }
  const single = isSingle();
  $("kcTargetField").hidden =
    single || $("target").value === "virtual_number";
  const cur = $("kcCurrent").value,
    tgt = single ? $("kcCurrent").value : $("kcTarget").value;
  $("kcColCur").textContent =
    (single ? "Тариф: " : "Текущий: ") + TARIFF_LABELS[cur];
  $("kcColTgt").textContent = "Новый: " + TARIFF_LABELS[tgt];
  renderKcChips();
  // Таблица КЦ: выбранные функции и суммы КЦ
  const body = $("kcBody");
  body.replaceChildren();
  let curSum = 0,
    tgtSum = 0;
  const kcCurrentUnavailable = $("current").value === "virtual_number";
  const kcTargetUnavailable =
    !single && $("target").value === "virtual_number";
  [0, ...kcState.selected].forEach((idx) => {
    const r = KC_DATA.rows[idx];
    const key = "k" + idx;
    const isLicense = r.parameter === "Доп.лицензия";
    const qty = isLicense ? kcState.qty[idx] || 0 : 1;
    // Для лицензий нужно умножить цену на количество
    const getAdjustedValue = (value) => {
      if (!isLicense) return value;
      const p = parseValue(value);
      if (!p) return value;
      return fmt(p.num * qty) + " " + p.unit;
    };
    const curVal = kcCurrentUnavailable ? "—" : getAdjustedValue(r.values[cur]);
    const tgtVal = kcTargetUnavailable ? "—" : getAdjustedValue(r.values[tgt]);
    const curT = kcCurrentUnavailable
        ? "—"
        : discountText(curVal, discPct(key + "c")),
      tgtT = kcTargetUnavailable
        ? "—"
        : discountText(tgtVal, discPct(key + "t"));
    const includeC = !kcCurrentUnavailable && includePct(key + "c"),
      includeT = !kcTargetUnavailable && includePct(key + "t");
    const c = kcCurrentUnavailable
      ? includeT && !isUnavailable(tgtT)
        ? compare("0 руб./мес.", tgtT)
        : { text: "не учитывается", cls: "" }
      : kcTargetUnavailable
        ? includeC && !isUnavailable(curT)
          ? compare(curT, "0 руб./мес.")
          : { text: "не учитывается", cls: "" }
        : includeC && includeT
          ? compare(curT, tgtT)
          : { text: "не учитывается", cls: "" };
    const pc = parseValue(curT),
      pt = parseValue(tgtT);
    if (includeC && pc && pc.unit === "руб./мес.") curSum += pc.num;
    if (includeT && pt && pt.unit === "руб./мес.") tgtSum += pt.num;
    const tr = document.createElement("tr");
    const first = document.createElement("td");
    // Для лицензий добавляем поле ввода количества (как для номеров)
    if (isLicense) {
      const input = document.createElement("input");
      input.className = "qty";
      input.type = "text";
      input.inputMode = "numeric";
      input.id = "kc-qty-" + idx;
      input.value = kcState.qty[idx] || 0;
      input.oninput = (e) => {
        e.target.value = e.target.value.replace(/\D/g, "");
        kcState.qty[idx] = Math.floor(Number(e.target.value) || 0);
        renderKc();
        const again = $("kc-qty-" + idx);
        if (again) {
          again.focus();
          again.setSelectionRange(again.value.length, again.value.length);
        }
      };
      first.append(r.parameter + " × ", input);
    } else {
      first.textContent = r.parameter;
    }
    tr.appendChild(first);
    tr.appendChild(textCell(curT));
    tr.appendChild(includeCell(key + "c"));
    tr.appendChild(discountCell(key + "c", false));
    tr.appendChild(textCell(tgtT));
    tr.appendChild(includeCell(key + "t"));
    tr.appendChild(discountCell(key + "t", false));
    const diff = document.createElement("td");
    diff.textContent = c.text;
    diff.className = c.cls;
    tr.appendChild(diff);
    body.appendChild(tr);
  });
  // Итоги КЦ и итог ВАТС + КЦ
  $("kcFoot").replaceChildren(
    kcTotalRow("Итого КЦ", curSum, tgtSum),
    kcTotalRow(
      "Итого ВАТС + КЦ",
      mainTotals.cur + curSum,
      mainTotals.tgt + tgtSum,
    ),
  );
}

// Заполняет выбор тарифов КЦ, сбрасывает выбранные функции и перерисовывает блок
function kcInit() {
  $("kcCurrent").replaceChildren(
    ...KC_DATA.tariffs.map((k) => new Option(TARIFF_LABELS[k], k)),
  );
  $("kcTarget").replaceChildren(
    ...KC_DATA.tariffs.map((k) => new Option(TARIFF_LABELS[k], k)),
  );
  $("kcTarget").selectedIndex = Math.min(1, KC_DATA.tariffs.length - 1);
  kcState.selected = [];
  kcState.qty = {};
  // Выбор услуг по умолчанию по названиям из DEFAULT_KC_FEATURES
  KC_DATA.rows.forEach((r, i) => {
    if (i > 0 && DEFAULT_KC_FEATURES.includes(r.parameter)) {
      kcState.selected.push(i);
      kcState.qty[i] = 0;
    }
  });
  $("kcFeature").value = "";
  hideKcSuggest();
  renderKc();
}

// Подсказки для поля поиска функций КЦ
const hideKcSuggest = bindSuggest(
  "kcFeature",
  "kcSuggestList",
  () => featureRows("kc", kcState.selected),
  () => $("kcAdd").click(),
);
// Показ или скрытие блока КЦ при изменении флажка
$("addKc").onchange = update;
// Показ или скрытие столбцов скидок сбрасывает введённые скидки
$("showDiscounts").onchange = (e) => {
  Object.keys(rowDiscount).forEach((key) => {
    delete rowDiscount[key];
  });
  document.body.classList.toggle("hide-discounts", !e.target.checked);
  update();
};
$("kcCurrent").onchange = renderKc;
$("kcTarget").onchange = renderKc;
// Кнопка добавления функции КЦ в сравнение
$("kcAdd").onclick = () =>
  addFeature("kcFeature", "kc", kcState.selected, renderKc);
// Восстанавливает набор услуг КЦ, выбранный по умолчанию
$("kcClearServices").onclick = () => {
  kcState.selected = [];
  kcState.qty = {};
  KC_DATA.rows.forEach((row, index) => {
    if (index > 0 && DEFAULT_KC_FEATURES.includes(row.parameter)) {
      kcState.selected.push(index);
      kcState.qty[index] = 0;
    }
  });
  $("kcFeature").value = "";
  renderKc();
};


