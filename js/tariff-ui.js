
function renderedVatsRows(cur, tgt) {
  const indexes = [0];
  if (product === "kc") {
    selected.forEach((index) => {
      if (!indexes.includes(index)) indexes.push(index);
    });
    return indexes;
  }
  const activeTariffs = isSingle() ? [cur] : [cur, tgt];
  const hasBundle = product === "vats" &&
    activeTariffs.some((tariff) => tariff.startsWith("bundle_"));
  if (hasBundle) {
    VATS_DATA.rows.forEach((row, index) => {
      if (
        row.parameter.startsWith("SIM-карты") ||
        row.parameter === "Виртуальный городской номер (бесплатно для Т2)"
      ) indexes.push(index);
    });
  }
  if (product === "vats" && [cur, tgt].includes("virtual_number")) {
    VATS_DATA.rows.forEach((row, index) => {
      if (row.parameter === "Виртуальный городской номер 495 или 499 (бесплатно)") {
        indexes.push(index);
      }
    });
  }
  selected.forEach((index) => {
    if (!indexes.includes(index)) indexes.push(index);
  });
  return indexes;
}

// Отрисовка таблиц и интерфейса ВАТС/КЦ, подсказки поиска и переключение режимов расчёта.
// Подключает дополнительный профиль сотрудника по умолчанию для тарифов Старт, Рост и Перспектива.
// Архивные тарифы используют собственные квоты профилей и номеров.
function applyDefaultProfile(cur, tgt) {
  if (
    product !== "vats" ||
    ![cur, tgt].some((tariff) => DEFAULT_PROFILE_TARIFFS.has(tariff))
  ) {
    return;
  }
  const profileIndex = VATS_DATA.rows.findIndex(
    (r) => r.parameter === PROFILE_PARAM,
  );
  if (profileIndex >= 0 && !selected.includes(profileIndex)) {
    selected.push(profileIndex);
  }
  if (profileQtys.current === 0) profileQtys.current = 0;
  if (profileQtys.target === 0) profileQtys.target = 0;
  if (qtys.profiles === 0) qtys.profiles = 0;
}

// Режим «Стоимость тарифа»: показывается только текущий тариф
const isSingle = () => $("mode").value === "cost";
const isGovernmentMode = () => $("mode").value === "government";

// Перерисовывает все блоки после изменения выбора или ввода
function update() {
  refreshSelects();
  const governmentMode = isGovernmentMode();
  document.body.classList.toggle("government-mode", governmentMode);
  const includeToggle = $("includeInComparison");
  document.body.classList.toggle(
    "include-comparison-hidden",
    !!includeToggle && !includeToggle.checked,
  );
  document.body.classList.toggle(
    "hide-discounts",
    $("showDiscounts") ? !$("showDiscounts").checked : true,
  );
  $("governmentCard").hidden = !governmentMode;
  if ($("governmentDocxFormat")) {
    $("governmentDocxFormat").hidden = !governmentMode;
    $("governmentDocxFormat").disabled = !governmentMode;
  }
  if (governmentMode) {
    $("governmentExportHost").appendChild($("exportControls"));
    renderGovernmentCalculation();
    return;
  }
  if ($("exportFormat").value === "docx") {
    $("exportFormat").value = "csv";
  }
  const single = isSingle();
  document.body.classList.toggle("single", single);
  $("targetField").hidden = single;
  $("currentLabel").textContent = single ? "Тариф" : "Текущий тариф";
  $("onceHeader").textContent = single
    ? "Разово, руб."
    : "Разово: текущий → новый (разница), руб.";
  renderChips();
  render();
  renderKc();
}

// Выводит список выбранных функций ВАТС с кнопкой удаления
function renderChips() {
  const ul = $("chips");
  ul.replaceChildren();
  const cur = $("current").value;
  const tgt = isSingle() ? cur : $("target").value;
  if (
    product === "vats" &&
    packageOn &&
    [cur, tgt].some((tariff) => tariff !== "virtual_number")
  ) {
    ul.appendChild(
      makeChip(PACKAGE_LABEL, () => {
        packageOn = false;
        update();
      }),
    );
  }
  extras.forEach((key) => {
    ul.appendChild(
      makeChip(EXTRA_ITEMS.find((x) => x.key === key).label, () => {
        extras = extras.filter((x) => x !== key);
        qtys[key] = 0;
        if (key in targetNumberQtys) {
          targetNumberQtys[key] = 0;
          newNumberQtys.current[key] = 0;
          newNumberQtys.target[key] = 0;
        }
        update();
      }),
    );
  });
  selected.forEach((idx) => {
    const parameter = productData(product).rows[idx].parameter;
    if (product === "vats" && parameter === SIP_TRUNK_LINES_PARAM) return;
    if (
      product === "vats" &&
      VATS2_INTEGRATION_PARAMS.has(parameter) &&
      !hasVats2Tariff(cur, tgt)
    )
      return;
    ul.appendChild(
      makeChip(parameter, () => {
        selected = removeDependentFeatures(
          productData(product).rows,
          selected.filter((x) => x !== idx),
          parameter,
        );
        update();
      }),
    );
  });
}

// Строит основную таблицу сравнения ВАТС, строки номеров и профилей, а также итоги
function render() {
  const d = productData(product);
  const cur = $("current").value,
    tgt = isSingle() ? cur : $("target").value;
  $("colCur").textContent =
    (isSingle() ? "Тариф: " : "Текущий тариф: ") + TARIFF_LABELS[cur] +
    (!isSingle() && $("oldPricesToggle")?.checked ? " (старые цены)" : "");
  $("colTgt").textContent =
    "Новый тариф: " + TARIFF_LABELS[tgt];

  // Очищает и заново заполняет таблицу ВАТС
  const body = $("body");
  body.replaceChildren();
  let curSum = 0,
    tgtSum = 0,
    curOnce = 0,
    tgtOnce = 0;
  // Ячейка колонки разового платежа; видна только в режиме расчёта
  const onceTd = (text = "") => {
    const td = document.createElement("td");
    td.className = "once-col";
    td.textContent = text;
    return td;
  };
  // Строки функций: суммируем руб./мес. для текущего и нового тарифа
  renderedVatsRows(cur, tgt).forEach((idx) => {
    const r = d.rows[idx];
    if (
      product === "vats" &&
      VATS2_INTEGRATION_PARAMS.has(r.parameter) &&
      !hasVats2Tariff(cur, tgt)
    )
      return;
    const key = "v" + idx;
    const isKcLicense = product === "kc" && r.parameter === "Доп.лицензия";
    const licenseValue = (value) => {
      const parsed = isKcLicense && parseValue(value);
      return parsed
        ? fmt(parsed.num * (qtys.kcLicense ?? 0)) + " " + parsed.unit
        : value;
    };
    const pctC = discPct(key + "c"),
      pctT = discPct(key + "t");
    const curT = discountText(licenseValue(rowValue(r, cur, "current")), pctC),
      tgtT = discountText(licenseValue(rowValue(r, tgt, "target")), pctT);
    const includeC = includePct(key + "c"),
      includeT = includePct(key + "t");
    const c = compareIncluded(curT, tgtT, includeC, includeT);
    const pc = parseValue(curT),
      pt = parseValue(tgtT);
    if (includeC && pc) {
      if (pc.unit === "руб./мес.") curSum += pc.num;
      if (pc.unit === "руб./разово") curOnce += pc.num;
    }
    if (includeT && pt) {
      if (pt.unit === "руб./мес.") tgtSum += pt.num;
      if (pt.unit === "руб./разово") tgtOnce += pt.num;
    }
    const tr = document.createElement("tr");
    tr.dataset.service = r.parameter;
    const first = document.createElement("td");
    first.textContent = show(
      isStorage(r) ? "Облачное хранилище" : r.parameter,
    );
    if (isKcLicense) {
      const input = document.createElement("input");
      input.className = "qty";
      input.type = "text";
      input.inputMode = "numeric";
      input.id = "qty-kc-license";
      input.setAttribute("aria-label", "Количество дополнительных лицензий");
      input.value = qtys.kcLicense || "";
      input.oninput = (e) => {
        e.target.value = e.target.value.replace(/\D/g, "");
        qtys.kcLicense = Math.floor(Number(e.target.value) || 0);
        update();
        const again = $("qty-kc-license");
        again.focus();
        again.setSelectionRange(again.value.length, again.value.length);
      };
      first.append(" × ", input);
    }
    tr.appendChild(first);
    tr.appendChild(
      isVersionedIntegration(r.parameter)
        ? integrationPriceCell(r.parameter, cur, "current", curT)
        : r.parameter === PROFILE_PARAM
          ? profilePriceCell("current", curT, cur)
          : isSipTrunkLines(r)
            ? sipTrunkLinesPriceCell("current", curT, cur !== "virtual_number")
            : isSipService(r)
              ? sipQuantityPriceCell(
                  r.parameter,
                  "current",
                  curT,
                  !isUnavailable(effectiveRowValue(r, cur, "current")),
                )
              : isCallTrackingProvider(r)
              ? callTrackingPriceCell("current", curT, "provider", r)
              : isCallTrackingSession(r)
                ? callTrackingPriceCell("current", curT, "session")
                : storagePriceCell(isStorage(r) ? cur : "", curT, "current"),
    );
    tr.appendChild(includeCell(key + "c"));
    tr.appendChild(discountCell(key + "c", false));
    tr.appendChild(
      isVersionedIntegration(r.parameter)
        ? integrationPriceCell(r.parameter, tgt, "target", tgtT)
        : r.parameter === PROFILE_PARAM
          ? profilePriceCell("target", tgtT, tgt)
          : isSipTrunkLines(r)
            ? sipTrunkLinesPriceCell("target", tgtT, tgt !== "virtual_number")
            : isSipService(r)
              ? sipQuantityPriceCell(
                  r.parameter,
                  "target",
                  tgtT,
                  !isUnavailable(effectiveRowValue(r, tgt, "target")),
                )
              : isCallTrackingProvider(r)
              ? callTrackingPriceCell("target", tgtT, "provider", r)
              : isCallTrackingSession(r)
                ? callTrackingPriceCell("target", tgtT, "session")
                : storagePriceCell(isStorage(r) ? tgt : "", tgtT, "target"),
    );
    tr.appendChild(includeCell(key + "t"));
    tr.appendChild(discountCell(key + "t", false));
    const diff = document.createElement("td");
    diff.textContent = c.text;
    diff.className = c.cls;
    tr.appendChild(diff);
    tr.appendChild(onceTd());
    body.appendChild(tr);
  });

  // Пакет на связь: для тарифа «Виртуальный номер» недоступен
  const packageAvailable = (tariff) => tariff !== "virtual_number";
  if (
    product === "vats" &&
    packageOn &&
    (packageAvailable(cur) || packageAvailable(tgt))
  ) {
    normalizePackageState("current", cur);
    normalizePackageState("target", tgt);
    const curPkg = PACKAGE_PLANS[packageState.current];
    const tgtPkg = PACKAGE_PLANS[packageState.target];
    const curAvailable = packageAvailable(cur);
    const tgtAvailable = packageAvailable(tgt);
    const dCur = curAvailable
      ? round2(curPkg.price * (1 - discPct("pkgc") / 100))
      : 0;
    const dTgt = tgtAvailable
      ? round2(tgtPkg.price * (1 - discPct("pkgt") / 100))
      : 0;
    const curText = curAvailable ? fmt(dCur) + " руб./мес." : "—";
    const tgtText = tgtAvailable ? fmt(dTgt) + " руб./мес." : "—";
    const tr = document.createElement("tr");
    const first = document.createElement("td");
    first.textContent = PACKAGE_LABEL;
    tr.appendChild(first);
    tr.appendChild(packagePriceCell("current", curText, curAvailable, cur));
    tr.appendChild(includeCell("pkgc"));
    tr.appendChild(discountCell("pkgc", false));
    tr.appendChild(packagePriceCell("target", tgtText, tgtAvailable, tgt));
    tr.appendChild(includeCell("pkgt"));
    tr.appendChild(discountCell("pkgt", false));
    const diff = document.createElement("td");
    const c = compareIncluded(
      curText,
      tgtText,
      includePct("pkgc"),
      includePct("pkgt"),
    );
    diff.textContent = c.text;
    diff.className = c.cls;
    tr.appendChild(diff);
    tr.appendChild(onceTd());
    body.appendChild(tr);
    if (includePct("pkgc")) curSum += dCur;
    if (includePct("pkgt")) tgtSum += dTgt;
  }

  // Строки добавленных номеров и доп. профилей: количество задаётся прямо в строке
  const numberDiscountControl = (labelText, input) => {
    const wrapper = document.createElement("div");
    wrapper.className = "number-discount-control";
    const label = document.createElement("span");
    label.textContent = labelText;
    wrapper.append(label, input);
    return wrapper;
  };
  let extraCur = 0,
    extraTgt = 0,
    extraOnceCur = 0,
    extraOnceTgt = 0,
    newNumbersMonthlyCur = 0,
    newNumbersMonthlyTgt = 0;
  if (product === "vats")
    extras.forEach((key) => {
      const item = EXTRA_ITEMS.find((x) => x.key === key);
      const t = NUMBER_TYPES.find((x) => x.id === key);
      const isProfile = key === "profiles";
      const isDialog = key === "dialogs";
      const kC = 1 - (Number(discPct("x" + key + "c")) || 0) / 100;
      const kT = 1 - (Number(discPct("x" + key + "t")) || 0) / 100;
      const currentQty = t ? numberQty(t, "current") : 0;
      const targetQty = t ? numberQty(t, "target") : 0;
      const currentNewQty = t ? newNumberQtys.current[key] : 0;
      const targetNewQty = t ? newNumberQtys.target[key] : 0;
      const monthlyFor = (column) => {
        if (key !== "sim") return t.monthly;
        return SIM_TARIFFS.find((tariff) => tariff.id === simTariffs[column])?.monthly ?? 0;
      };
      const baseCur = isProfile
        ? profilesFor(cur, "current").overQty * profilePrice(cur, "current")
        : isDialog
          ? dialogCost("current")
          : monthlyFor("current") * currentQty;
      const baseTgt = isProfile
        ? profilesFor(tgt, "target").overQty * profilePrice(tgt, "target")
        : isDialog
          ? dialogCost("target")
          : monthlyFor("target") * targetQty;
      // Надбавка за номера сверх лимита добавляется после скидки
      const surCur =
        isProfile || isDialog
          ? 0
          : feeQty(cur, key, "current") * (NUMBER_RULES[cur]?.fee || 0);
      const surTgt =
        isProfile || isDialog
          ? 0
          : feeQty(tgt, key, "target") * (NUMBER_RULES[tgt]?.fee || 0);
      const dCur = round2(baseCur * kC) + surCur;
      const dTgt = round2(baseTgt * kT) + surTgt;
      if (includePct("x" + key + "c")) extraCur += dCur;
      if (includePct("x" + key + "t")) extraTgt += dTgt;
      const onceKc = isProfile || isDialog
        ? 1
        : 1 - discPct("x" + key + "-once-c") / 100;
      const onceKt = isProfile || isDialog
        ? 1
        : 1 - discPct("x" + key + "-once-t") / 100;
      const onceCur = isProfile || isDialog
        ? 0
        : round2(t.once * currentNewQty * onceKc);
      const onceTgt = isProfile || isDialog
        ? 0
        : round2(t.once * targetNewQty * onceKt);
      const newMonthlyCur =
        isProfile || isDialog ? 0 : round2(t.monthly * currentNewQty * kC);
      const newMonthlyTgt =
        isProfile || isDialog ? 0 : round2(t.monthly * targetNewQty * kT);
      if (includePct("x" + key + "c")) {
        extraOnceCur += onceCur;
        newNumbersMonthlyCur += newMonthlyCur;
      }
      if (includePct("x" + key + "t")) {
        extraOnceTgt += onceTgt;
        newNumbersMonthlyTgt += newMonthlyTgt;
      }
      const curText = isProfile
        ? cur.startsWith("bundle_")
          ? "без ограничений"
          : fmt(dCur) + " руб./мес."
        : isDialog
          ? dialogText(dCur, "current")
          : fmt(dCur) + " руб./мес.";
      const tgtText = isProfile
        ? tgt.startsWith("bundle_")
          ? "без ограничений"
          : fmt(dTgt) + " руб./мес."
        : isDialog
          ? dialogText(dTgt, "target")
          : fmt(dTgt) + " руб./мес.";
      const tr = document.createElement("tr");
      tr.dataset.extraService = key;
      const first = document.createElement("td");
      // Текущие количества читаются отдельно для левой и правой стороны расчёта.
      const quantityInput = (column) => {
        const input = document.createElement("input");
        input.className = "qty number-qty";
        input.type = "text";
        input.inputMode = "numeric";
        input.id = "qty-" + key + "-" + column;
        input.setAttribute("aria-label", `Количество: ${item.label}, ${column === "current" ? "текущий" : "новый"} тариф`);
        const source = column === "target" ? targetNumberQtys : qtys;
        input.value = source[key] || "";
        input.oninput = (e) => {
          e.target.value = e.target.value.replace(/\D/g, "");
          source[key] = Math.floor(Number(e.target.value) || 0);
          update();
          const again = $(input.id);
          again.focus();
          again.setSelectionRange(again.value.length, again.value.length);
        };
        const wrapper = document.createElement("div");
        wrapper.className = "number-quantity-control";
        const label = document.createElement("span");
        label.textContent = isDialog ? "Доп. каналы" : "Текущие";
        wrapper.append(label, input);
        return wrapper;
      };
      if (isProfile) {
        if (isProfile && (cur.startsWith("bundle_") || tgt.startsWith("bundle_"))) {
          first.textContent = item.label;
        } else {
          const input = document.createElement("input");
          input.className = "qty";
          input.type = "text";
          input.inputMode = "numeric";
          input.id = "qty-" + key;
          input.value = qtys[key] || "";
          input.oninput = (e) => {
            e.target.value = e.target.value.replace(/\D/g, "");
            qtys[key] = Math.floor(Number(e.target.value) || 0);
            update();
            const again = $(input.id);
            again.focus();
            again.setSelectionRange(again.value.length, again.value.length);
          };
          first.append(item.label + " × ", input);
        }
      } else {
        first.textContent = item.label;
      }
      const fee = NUMBER_RULES[cur]?.fee || NUMBER_RULES[tgt]?.fee || 0;
      if (
        !isProfile &&
        !isDialog &&
        fee &&
        (feeQty(cur, key, "current") || feeQty(tgt, key, "target"))
      ) {
        const limitNote = document.createElement("span");
        limitNote.className = "number-limit-warning";
        limitNote.textContent = `сверх лимита ${fmt(t.monthly + fee)} руб./мес. за номер`;
        first.append(document.createElement("br"), limitNote);
      }
      // Новые подключения и разовая стоимость хранятся отдельно для каждой стороны.
      const oncePaymentInput = (column) => {
        const wrapper = document.createElement("div");
        wrapper.className = "number-once-control";
        const input = document.createElement("input");
        input.className = "qty number-new-qty";
        input.type = "text";
        input.inputMode = "numeric";
        input.id = "new-qty-" + key + "-" + column;
        input.value = newNumberQtys[column][key] || "";
        input.setAttribute(
          "aria-label",
          `Количество новых подключений: ${item.label}, ${column === "current" ? "текущий" : "новый"} тариф`,
        );
        input.oninput = (e) => {
          e.target.value = e.target.value.replace(/\D/g, "");
          newNumberQtys[column][key] = Math.floor(Number(e.target.value) || 0);
          update();
          const again = $(input.id);
          again.focus();
          again.setSelectionRange(again.value.length, again.value.length);
        };
        const newQty = newNumberQtys[column][key];
        const onceKey = "x" + key + "-once-" + (column === "target" ? "t" : "c");
        const oncePct = discPct(onceKey);
        const onceAmount = round2(t.once * newQty * (1 - oncePct / 100));
        const label = document.createElement("span");
        label.className = "number-quantity-label";
        label.textContent = "Новые";
        const summary = document.createElement("span");
        summary.className = "number-once-summary";
        summary.textContent = `${fmt(onceAmount)} руб. разово`;
        wrapper.append(label, input, summary);
        return wrapper;
      };
      // Собирает выпадающий выбор тарифного плана для одной стороны расчёта.
      const simTariffSelect = (column) => {
        const select = document.createElement("select");
        select.id = `sim-tariff-${column}`;
        select.setAttribute(
          "aria-label",
          `Тариф SIM-карты Манго Мобайл, ${column === "current" ? "текущий" : "новый"} тариф`,
        );
        SIM_TARIFFS.forEach((tariff) => {
          select.add(new Option(tariff.label, tariff.id));
        });
        select.value = simTariffs[column];
        select.onchange = () => {
          simTariffs[column] = select.value;
          update();
        };
        return customSelect(select);
      };
      tr.appendChild(first);
      if (!isProfile) {
        const currentCell = document.createElement("td");
        currentCell.className = "number-price-cell";
        const currentPrice = document.createElement("div");
        currentPrice.className = "number-price-label";
        currentPrice.textContent = curText;
        currentCell.append(currentPrice);
        if (key === "sim") currentCell.append(simTariffSelect("current"));
        currentCell.append(quantityInput("current"));
        if (t?.once) currentCell.append(oncePaymentInput("current"));
        tr.appendChild(currentCell);
      } else {
        tr.appendChild(textCell(curText));
      }
      tr.appendChild(includeCell("x" + key + "c"));
      tr.appendChild(
        isProfile || isDialog
          ? discountCell("x" + key + "c", false)
          : (() => {
              const td = document.createElement("td");
              td.className = "number-discount-cell";
              const monthlyInput = discountCell("x" + key + "c", false).firstChild;
              const onceInput = discountCell("x" + key + "-once-c", false).firstChild;
              const controls = document.createElement("div");
              controls.className = "number-discount-controls";
              controls.append(numberDiscountControl("", monthlyInput));
              if (t.once) controls.append(numberDiscountControl("", onceInput));
              td.append(controls);
              return td;
            })(),
      );
      if (!isProfile) {
        const targetCell = document.createElement("td");
        targetCell.className = "number-price-cell";
        const targetPrice = document.createElement("div");
        targetPrice.className = "number-price-label";
        targetPrice.textContent = tgtText;
        targetCell.append(targetPrice);
        if (key === "sim") targetCell.append(simTariffSelect("target"));
        targetCell.append(quantityInput("target"));
        if (t?.once) targetCell.append(oncePaymentInput("target"));
        tr.appendChild(targetCell);
      } else {
        tr.appendChild(textCell(tgtText));
      }
      tr.appendChild(includeCell("x" + key + "t"));
      tr.appendChild(
        isProfile || isDialog
          ? discountCell("x" + key + "t", false)
          : (() => {
              const td = document.createElement("td");
              td.className = "number-discount-cell";
              const monthlyInput = discountCell("x" + key + "t", false).firstChild;
              const onceInput = discountCell("x" + key + "-once-t", false).firstChild;
              const controls = document.createElement("div");
              controls.className = "number-discount-controls";
              controls.append(numberDiscountControl("", monthlyInput));
              if (t.once) controls.append(numberDiscountControl("", onceInput));
              td.append(controls);
              return td;
            })(),
      );
      const onceDiff = onceTgt - onceCur;
      const monthlyDiff = compareIncluded(
        curText,
        tgtText,
        includePct("x" + key + "c"),
        includePct("x" + key + "t"),
      );
      const c = monthlyDiff;
      const diff = document.createElement("td");
      diff.textContent = c.text;
      diff.className = c.cls;
      tr.appendChild(diff);
      const onceText = isSingle()
        ? currentNewQty
          ? `${fmt(onceCur)} руб.`
          : ""
        : !currentNewQty && !targetNewQty
          ? ""
          : `${fmt(onceCur)} → ${fmt(onceTgt)} (${onceDiff > 0 ? "+" : ""}${fmt(onceDiff)}) руб.`;
      tr.appendChild(onceTd(onceText));
      body.appendChild(tr);
    });

  curSum += extraCur;
  tgtSum += extraTgt;
  const addRestrictionTip = (cell, messages) => {
    const warnings = [...new Set(messages)];
    if (!warnings.length) return;
    const button = document.createElement("button");
    button.className = "restriction-tip";
    button.type = "button";
    button.dataset.tooltip = warnings.join("\n");
    button.setAttribute("aria-label", warnings.join(" "));
    cell.append(" ", button);
  };
  const visibleTariffs = isSingle()
    ? [[cur, "current"]]
    : [
        [cur, "current"],
        [tgt, "target"],
      ];
  const numberWarningsByColumn = { current: [], target: [] };
  const serviceWarnings = new Map();
  const t2Warnings = [];
  visibleTariffs.forEach(([tariff, column]) => {
    const warnings = numberWarningsByColumn[column];
    const n = numbersFor(tariff, column);
    const rule = NUMBER_RULES[tariff];
    if (n.exceeded) {
      warnings.push(
        `На тарифе «${TARIFF_LABELS[tariff]}» допускается не более ${n.limit} номера (сейчас ${n.total}).`,
      );
    } else if (rule && n.total > rule.included && n.overFee > 0) {
      warnings.push(
        `На тарифе «${TARIFF_LABELS[tariff]}» включено ${rule.included} номеров; сверх них каждый номер стоит +${rule.fee} руб./мес. (сейчас ${n.total}, доплата ${fmt(n.overFee)} руб./мес.).`,
      );
    }
    if (PROFILE_INCLUDED[tariff]) {
      const profiles = profilesFor(tariff, column);
      if (profiles.overQty > 0) {
        warnings.push(
          `На тарифе «${TARIFF_LABELS[tariff]}» включено ${profiles.included} профилей сотрудников; сверх лимита доплата за дополнительные профили составит ${fmt(profiles.overQty * profilePrice(tariff, column))} руб./мес. (сейчас ${profiles.total}).`,
        );
      }
    }
    if (tariff.startsWith("bundle_")) {
      t2Warnings.push(
        `На тарифе «${TARIFF_LABELS[tariff]}» с SIM-картами T2 не работают схема IVR-меню, группы и последовательное распределение.`,
      );
    }
    const mobile = NUMBER_TYPES.find((type) => type.id === "nMobile");
    const mobileQty = mobile ? numberQty(mobile, column) : 0;
    if (tariff === "virtual_number" && mobileQty > 0) {
      serviceWarnings.set("nMobile", [
        ...(serviceWarnings.get("nMobile") || []),
        "На тарифе «Виртуальный номер» доступно подключение только городского номера.",
      ]);
    }
  });

  NUMBER_TYPES.forEach(({ id }) => {
    if (!extras.includes(id)) return;
    const warnings = [
      ...numberWarningsByColumn.current,
      ...numberWarningsByColumn.target,
      ...(serviceWarnings.get(id) || []),
    ];
    const type = NUMBER_TYPES.find((numberType) => numberType.id === id);
    if (
      type &&
      (numberQty(type, "current") > 0 || numberQty(type, "target") > 0)
    ) {
      serviceWarnings.set(id, [
        ...(serviceWarnings.get(id) || []),
        ...warnings,
      ]);
    }
  });
  serviceWarnings.forEach((warnings, key) => {
    const row = body.querySelector(`tr[data-extra-service="${key}"]`);
    if (row) addRestrictionTip(row.cells[0], warnings);
  });

  if (t2Warnings.length) {
    const t2Services = new Set([
      "Голосовое приветствие и схема обработки",
      "Одноуровневое IVR",
      "Многоуровневое IVR (до 4 уровней)",
      "Кол-во групп обзвона",
      "Последовательный / Случайный алгоритм",
    ]);
    body.querySelectorAll("tr[data-service]").forEach((row) => {
      if (t2Services.has(row.dataset.service)) {
        addRestrictionTip(row.cells[0], t2Warnings);
      }
    });
  }

  const kcWarnings =
    product === "vats" && visibleTariffs.some(([tariff]) => tariff === "virtual_number")
      ? ["К тарифу «Виртуальный номер» подключение КЦ недоступно."]
      : [];
  const kcTip = $("kcRestriction");
  kcTip.hidden = kcWarnings.length === 0;
  kcTip.dataset.tooltip = kcWarnings.join("\n");
  kcTip.setAttribute("aria-label", kcWarnings.join(" ") || "Ограничение подключения КЦ");

  const diffSum = tgtSum - curSum;
  const monthlyCells = [
    "Итого в месяц",
    `${fmt(curSum)} руб./мес.`,
    "",
    "",
    `${fmt(tgtSum)} руб./мес.`,
    "",
    "",
    `${diffSum > 0 ? "+" : ""}${fmt(diffSum)} руб./мес.`,
    "",
  ];
  const monthlyRow = document.createElement("tr");
  monthlyCells.forEach((text, i) => {
    const td = document.createElement("td");
    td.textContent = text;
    if (i === 7 && diffSum !== 0) td.className = diffSum > 0 ? "pos" : "neg";
    if (i === 8) td.className = "once-col";
    monthlyRow.appendChild(td);
  });

  const footerRows = [monthlyRow];
  if (curOnce + extraOnceCur > 0 || tgtOnce + extraOnceTgt > 0) {
    const firstPaymentCur = curSum + curOnce + extraOnceCur;
    const firstPaymentTgt = tgtSum + tgtOnce + extraOnceTgt;
    const firstPaymentDiff = firstPaymentTgt - firstPaymentCur;
    const onceTotalRow = document.createElement("tr");
    onceTotalRow.className = "once-total-row";
    [
      "Итого с разовыми платежами",
      `${fmt(firstPaymentCur)} руб.`,
      "",
      "",
      `${fmt(firstPaymentTgt)} руб.`,
      "",
      "",
      `${firstPaymentDiff > 0 ? "+" : ""}${fmt(firstPaymentDiff)} руб.`,
      "",
    ].forEach((text, i) => {
      const td = document.createElement("td");
      td.textContent = text;
      if (i === 7 && firstPaymentDiff !== 0) {
        td.className = firstPaymentDiff > 0 ? "pos" : "neg";
      }
      if (i === 8) td.classList.add("once-col");
      onceTotalRow.appendChild(td);
    });
    footerRows.push(onceTotalRow);
  }

  mainTotals = {
    cur: curSum,
    tgt: tgtSum,
    onceCur: curOnce + extraOnceCur,
    onceTgt: tgtOnce + extraOnceTgt,
  };
  $("foot").replaceChildren(...footerRows);
}

// Возвращает варианты текста для русской и латинской раскладок клавиатуры.
function keyboardLayoutVariants(text) {
  const enToRu = {
    q: "й", w: "ц", e: "у", r: "к", t: "е", y: "н", u: "г", i: "ш", o: "щ", p: "з",
    "[": "х", "]": "ъ", a: "ф", s: "ы", d: "в", f: "а", g: "п", h: "р", j: "о", k: "л", l: "д",
    ";": "ж", "'": "э", z: "я", x: "ч", c: "с", v: "м", b: "и", n: "т", m: "ь", ",": "б", ".": "ю", "/": ".",
  };
  const ruToEn = {
    й: "q", ц: "w", у: "e", к: "r", е: "t", н: "y", г: "u", ш: "i", щ: "o", з: "p",
    х: "[", ъ: "]", ф: "a", ы: "s", в: "d", а: "f", п: "g", р: "h", о: "j", л: "k", д: "l",
    ж: ";", э: "'", я: "z", ч: "x", с: "c", м: "v", и: "b", т: "n", ь: "m", б: ",", ю: ".", ё: "`",
  };
  const lower = text.trim().toLowerCase();
  const ruVariant = lower.replace(/[a-z\[\];',.\/]/g, (char) => enToRu[char] ?? char);
  const enVariant = lower.replace(/[йцукенгшщзхъфывапролджэячсмитьбюё]/g, (char) => ruToEn[char] ?? char);
  return new Set([lower, ruVariant, enVariant]);
}

function textMatchesLayout(text, query) {
  const textVariants = keyboardLayoutVariants(text);
  return [...keyboardLayoutVariants(query)].some((variant) => textVariants.has(variant));
}

// Подключает выпадающий список подсказок к полю ввода.
// Поддерживает одиночный выбор и режим множественного выбора с галочками.
function bindSuggest(inputId, listId, rowsFn, onEnter) {
  const input = $(inputId),
    list = $(listId);
  let items = [],
    active = -1,
    multipleMode = false,
    selectedItems = new Set();
  const resizeInput = () => {
    if (input.tagName !== "TEXTAREA") return;
    input.style.height = "";
  };
  input._resizeInput = resizeInput;
  // Закрывает список подсказок и выходит из режима множественного выбора
  const hide = () => {
    list.classList.remove("open");
    multipleMode = false;
  };
  const pick = (i) => {
    input.value = items[i].text;
    hide();
  };
  // Фильтрует по введённому тексту; пустое поле показывает весь список
  const show = (showAll = false) => {
    resizeInput();
    const q = showAll === true
      ? ""
      : (multipleMode
          ? input.value.split(";").pop()
          : input.value
        ).trim().toLowerCase();
    const source = rowsFn();
    if (!q) {
      items = source;
    } else {
      items = [];
      let heading = null;
      let headingAdded = false;
      source.forEach((row) => {
        if (row.heading) {
          heading = row;
          headingAdded = false;
        } else if ([...keyboardLayoutVariants(row.text)].some((variant) =>
          [...keyboardLayoutVariants(q)].some((queryVariant) => variant.includes(queryVariant)))) {
          if (heading && !headingAdded) {
            items.push(heading);
            headingAdded = true;
          }
          items.push(row);
        }
      });
    }
    active = -1;
    const actions = document.createElement("li");
    actions.className = "suggest-multi-actions";
    const toggle = document.createElement("button");
    toggle.type = "button";
    toggle.textContent = multipleMode
      ? "Готово"
      : "Выбрать несколько";
    toggle.onmousedown = (e) => e.preventDefault();
    const toggleMultipleMode = () => {
      if (!multipleMode) {
        multipleMode = true;
        selectedItems.clear();
        input.value = "";
        show();
        return;
      }
      multipleMode = false;
      input.focus();
      show(true);
    };
    toggle.onclick = (e) => {
      e.stopPropagation();
      toggleMultipleMode();
    };
    actions.onclick = toggleMultipleMode;
    actions.append(toggle);

    list.replaceChildren(
      actions,
      ...items.map((r, i) => {
        const li = document.createElement("li");
        li.classList.toggle("suggest-heading", Boolean(r.heading));
        if (!r.heading) li.dataset.itemIndex = String(i);
        if (r.heading) {
          li.textContent = r.text;
          li.setAttribute("aria-disabled", "true");
        } else if (multipleMode) {
          const checkbox = document.createElement("input");
          checkbox.type = "checkbox";
          checkbox.className = "include-radio suggest-multi-checkbox";
          checkbox.checked = selectedItems.has(r.text);
          checkbox.onchange = () => {
            if (checkbox.checked) selectedItems.add(r.text);
            else selectedItems.delete(r.text);
            const selectedText = [...selectedItems].join("; ");
            input.value = selectedText ? `${selectedText}; ` : "";
            input.dispatchEvent(new Event("input"));
          };
          const label = document.createElement("label");
          label.className = "suggest-multi-label";
          const text = document.createElement("span");
          text.className = "suggest-multi-text";
          text.textContent = r.text;
          label.append(checkbox, text);
          li.append(label);
          li.onmousedown = (e) => e.preventDefault();
          li.onclick = (e) => {
            if (e.target === checkbox) return;
            checkbox.checked = !checkbox.checked;
            checkbox.dispatchEvent(new Event("change"));
          };
        } else {
          li.dataset.itemIndex = String(i);
          li.textContent = r.text;
          li.onmousedown = (e) => {
            e.preventDefault();
            pick(i);
          };
        }
        return li;
      }),
    );
    list.classList.toggle("open", items.length > 0);
  };
  input.oninput = show;
  input.onfocus = show;
  input.onclick = show;
  input.onblur = hide;
  resizeInput();
  // Навигация стрелками, выбор Enter и закрытие Escape
  input.onkeydown = (e) => {
    const lis = list.children;
    if (e.key === "Enter") {
      e.preventDefault();
      if (list.classList.contains("open") && active >= 0) {
        const itemIndex = lis[active]?.dataset.itemIndex;
        if (itemIndex !== undefined) pick(Number(itemIndex));
      }
      onEnter();
      return;
    }
    if (!list.classList.contains("open")) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      active =
        (active + (e.key === "ArrowDown" ? 1 : -1) + lis.length) % lis.length;
      while (lis[active] && lis[active].dataset.itemIndex === undefined) {
        active =
          (active + (e.key === "ArrowDown" ? 1 : -1) + lis.length) % lis.length;
      }
      [...lis].forEach((li, i) => li.classList.toggle("active", i === active));
    } else if (e.key === "Escape") {
      hide();
    }
  };
  return hide;
}

const SERVICE_CATEGORIES = [
  "Номера",
  "Интеграции",
  "Коллтрекинг",
  "Сотрудники",
  "Звонки",
];

function serviceCategory(text) {
  const lower = text.toLowerCase();
  const integrations = [
    "1с: управление торговлей",
    "elma365 / creatio",
    "bpmsoft (с ндс)",
    "адресная книга g suite (google)",
  ];
  if (integrations.some((name) => lower === name))
    return "Интеграции";
  if (
    lower.includes("коллтрекинг") ||
    lower.includes("сквозная аналит") ||
    lower.includes("мультиканальная аналит")
  )
    return "Коллтрекинг";
  if (
    lower.includes("интегра") ||
    lower.includes("api-модуль") ||
    lower.includes("вебхук") ||
    lower.includes("ldap") ||
    lower.includes("g-suite")
  )
    return "Интеграции";
  if (
    lower === "3 базовые роли" ||
    lower.includes("сотрудник") ||
    lower.includes("пользователь") ||
    lower.includes("роль") ||
    lower.includes("участник") ||
    lower.includes("лиценз")
  )
    return "Сотрудники";
  if (
    lower.includes("номер") ||
    lower.includes("sim-карт") ||
    lower.includes("канал")
  )
    return "Номера";
  return "Звонки";
}

// Список ещё не добавленных функций продукта для подсказок
function featureRows(prod, selectedRows) {
  const rows = productData(prod).rows
    .map((r, idx) => ({ text: r.parameter, idx }))
    .filter(
      (row) =>
        row.idx > 0 &&
        !selectedRows.includes(row.idx) &&
        row.text !== SIP_TRUNK_LINES_PARAM &&
        ![
          "SIM-карты (для Т2)",
          "Виртуальный городской номер (бесплатно для Т2)",
          "Виртуальный городской номер 495 или 499 (бесплатно)",
        ].includes(row.text) &&
        (prod !== "vats" ||
          !VATS2_INTEGRATION_PARAMS.has(row.text) ||
          hasVats2Tariff(
            $("current").value,
            isSingle() ? $("current").value : $("target").value,
          )),
    );
  if (prod !== "vats") return rows;

  const extraRows = EXTRA_ITEMS.filter((item) => !extras.includes(item.key)).map(
    (item) => ({ text: item.text, extra: item.key }),
  );
  if (!packageOn) extraRows.unshift({ text: PACKAGE_LABEL, extra: "package" });

  const grouped = rows.concat(extraRows).reduce((result, row) => {
    const category = serviceCategory(row.text);
    (result[category] ??= []).push(row);
    return result;
  }, {});

  return SERVICE_CATEGORIES.flatMap((category) =>
    grouped[category]?.length
      ? [{ text: category, heading: true }, ...grouped[category]]
      : [],
  );
}

// Добавляет функцию из поля ввода в список по точному названию и перерисовывает
function addFeature(inputId, prod, list, rerender) {
  const texts = $(inputId).value
    .split(";")
    .map((text) => text.trim())
    .filter(Boolean);
  if (texts.length > 1) {
    texts.forEach((text) => {
      $(inputId).value = text;
      addFeature(inputId, prod, list, rerender);
    });
    $(inputId).value = "";
    $(inputId)._resizeInput?.();
    return;
  }
  const text = $(inputId).value.trim().toLowerCase();
  if (prod === "vats" && textMatchesLayout(PACKAGE_LABEL, text)) {
    packageOn = true;
    $(inputId).value = "";
    $(inputId)._resizeInput?.();
    rerender();
    return;
  }
  // Пункт номеров или профиля добавляется в extras, а не в строки DATA
  const extra =
    prod === "vats"
      ? EXTRA_ITEMS.find((x) => textMatchesLayout(x.text, text))
      : null;
  if (extra) {
    if (!extras.includes(extra.key)) extras.push(extra.key);
    if (extra.key === "sim") {
      if (qtys.sim === 0) qtys.sim = 1;
      if (targetNumberQtys.sim === 0) targetNumberQtys.sim = 1;
    }
    $(inputId).value = "";
    $(inputId)._resizeInput?.();
    rerender();
    return;
  }
  const idx = productData(prod).rows.findIndex(
    (r, i) => i > 0 && textMatchesLayout(r.parameter, text),
  );
  if (idx < 0) return;
  if (!list.includes(idx)) {
    list.push(idx);
    if (prod === "vats") {
      addDependentFeatures(
        productData(prod).rows,
        list,
        productData(prod).rows[idx].parameter,
      );
    }
    // Для КЦ при добавлении "Доп.лицензия" устанавливаем количество по умолчанию на 0
    if (prod === "kc" && productData(prod).rows[idx].parameter === "Доп.лицензия") {
      if (list === kcState.selected) kcState.qty[idx] = 0;
      else qtys.kcLicense = 0;
    }
    $(inputId).value = "";
  }
  $(inputId)._resizeInput?.();
  rerender();
}

function tariffOptions(tariffs) {
  if (product !== "vats") {
    return tariffs.map((k) => new Option(TARIFF_LABELS[k], k));
  }

  const groups = [
    { label: "Публичные", tariffs: ["basic", "extended", "maximum", "virtual_number"] },
    { label: "Непубличные", tariffs: ["start", "growth", "perspective"] },
    { label: "Бандл с Т2", tariffs: ["bundle_basic", "bundle_extended", "bundle_maximum"] },
    { label: "Архивные", tariffs: ["initial", "classic", "free"] },
  ];

  return groups.flatMap(({ label, tariffs: groupTariffs }) => {
    const heading = new Option(label, "");
    heading.disabled = true;
    heading.className = "tariff-group-heading";
    return [
      heading,
      ...groupTariffs.map((k) => new Option(TARIFF_LABELS[k], k)),
    ];
  });
}


