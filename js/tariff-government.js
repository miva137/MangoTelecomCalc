// Расчёт калькулятора для государственных компаний: данные, доплаты и перерисовка блока.

const GOVERNMENT_TARIFF_MONTHLY = 4800;
const GOVERNMENT_INCLUDED_USERS = 3;
const DAYS_IN_MONTH = 30;
let governmentSelected = [];
const governmentExtraSelected = [];
const governmentNumberQty = {};
const governmentNewNumberQty = {};
let governmentKcSelected = [];
const governmentKcQty = {};
let governmentStorageGb = 0.05;
let governmentSipTrunkLines = 5;

function governmentBaseMonthlyPrice() {
  const row = VATS_DATA.rows.find(
    (item) => item.parameter === "Абонентская плата (фикс. часть лицензии)",
  );
  const useNewValue =
    typeof row?.newValues?.maximum === "string" &&
    row.newValues.maximum.trim();
  const value = useNewValue
    ? row.newValues.maximum
    : (row?.values.maximum ?? `${GOVERNMENT_TARIFF_MONTHLY} руб./мес.`);
  const parsed = parseValue(value);
  return parsed?.unit === "руб./мес." ? parsed.num : GOVERNMENT_TARIFF_MONTHLY;
}

function governmentAdditionalUserPrice() {
  const row = VATS_DATA.rows.find(
    (item) => item.parameter === "Дополнительный профиль сотрудника",
  );
  const useNewValue =
    typeof row?.newValues?.maximum === "string" &&
    row.newValues.maximum.trim();
  const value = useNewValue ? row.newValues.maximum : (row?.values.maximum ?? "190 руб./мес.");
  return parseValue(value)?.unit === "руб./мес." ? parseValue(value).num : 190;
}

function resetGovernmentKcDefaults() {
  governmentKcSelected = [];
  Object.keys(governmentKcQty).forEach((key) => delete governmentKcQty[key]);
  const licenseIndex = KC_DATA.rows.findIndex(
    (row) => row.parameter === "Доп.лицензия",
  );
  if (KC_DATA.rows.length) governmentKcSelected.push(0);
  if (licenseIndex >= 0) {
    governmentKcSelected.push(licenseIndex);
    governmentKcQty[licenseIndex] = 0;
  }
}

function governmentFeatureRows() {
  const grouped = GOVERNMENT_TARIFF_DATA.rows
    .map((row, idx) => ({ text: row.parameter, idx }))
    .filter(
      ({ idx, text }) =>
        idx > 0 &&
        !governmentSelected.includes(idx) &&
        text !== SIP_TRUNK_LINES_PARAM &&
        ![
          "SIM-карты (для Т2)",
          "Виртуальный городской номер (бесплатно для Т2)",
          "Виртуальный городской номер 495 или 499 (бесплатно)",
        ].includes(text) &&
        !VATS2_INTEGRATION_PARAMS.has(text),
    )
    .reduce((result, row) => {
      const category = serviceCategory(row.text);
      (result[category] ??= []).push(row);
      return result;
    }, {});

  const featureRows = SERVICE_CATEGORIES.flatMap((category) =>
    grouped[category]?.length
      ? [{ text: category, heading: true }, ...grouped[category]]
      : [],
  );
  const extraRows = EXTRA_ITEMS.filter(
    (item) => !governmentExtraSelected.includes(item.key),
  ).map((item) => ({ text: item.text, extra: item.key }));
  const groupedExtras = extraRows.reduce((result, row) => {
    const category = serviceCategory(row.text);
    (result[category] ??= []).push(row);
    return result;
  }, {});
  return SERVICE_CATEGORIES.flatMap((category) => {
    const rows = [
      ...(grouped[category] ?? []),
      ...(groupedExtras[category] ?? []),
    ];
    return rows.length ? [{ text: category, heading: true }, ...rows] : [];
  });
}

function governmentFeatureMonthly(index) {
  const row = GOVERNMENT_TARIFF_DATA.rows[index];
  if (isSipTrunkLines(row)) return governmentSipTrunkLines * 80;
  const useNewValue =
    typeof row.newValues?.[GOVERNMENT_TARIFF] === "string" &&
    row.newValues[GOVERNMENT_TARIFF].trim();
  const value = isStorage(row)
    ? fmt(storageExtraCost("maximum", governmentStorageGb, "government")) + " руб./мес."
    : useNewValue
      ? row.newValues[GOVERNMENT_TARIFF]
      : row.values[GOVERNMENT_TARIFF];
  const parsed = parseValue(value);
  return parsed?.unit === "руб./мес." ? parsed.num : 0;
}

function governmentNumberFee(key) {
  const rule = NUMBER_RULES.maximum;
  const index = NUMBER_TYPES.findIndex((item) => item.id === key);
  const quantities = NUMBER_TYPES.map(
    (item) => (governmentNumberQty[item.id] ?? 0) + (governmentNewNumberQty[item.id] ?? 0),
  );
  const total = quantities.reduce((sum, quantity) => sum + quantity, 0);
  const before = quantities
    .slice(0, index)
    .reduce((sum, quantity) => sum + quantity, 0);
  const feeQuantity = Math.max(
    0,
    Math.min(before + quantities[index], total, rule.limit) -
      Math.max(before, rule.included),
  );
  return feeQuantity * rule.fee;
}

function governmentNumberMonthly(key) {
  const item = NUMBER_TYPES.find((number) => number.id === key);
  if (!item) return 0;
  const monthlyQuantity = (governmentNumberQty[key] ?? 0) + (governmentNewNumberQty[key] ?? 0);
  return item.monthly * monthlyQuantity + governmentNumberFee(key);
}

function governmentExtraMonthly(key) {
  if (key === "dialogs") {
    const monthlyQuantity = (governmentNumberQty[key] ?? 0) + (governmentNewNumberQty[key] ?? 0);
    return DIALOG_BASE + DIALOG_CHANNEL * monthlyQuantity;
  }
  return governmentNumberMonthly(key);
}

function governmentKcFeatureRows() {
  return KC_DATA.rows
    .map((row, idx) => ({ text: row.parameter, idx }))
    .filter(({ idx }) => !governmentKcSelected.includes(idx));
}

function governmentKcValue(index) {
  const tariff = $("governmentKcTariff").value;
  const row = KC_DATA.rows[index];
  const useNewValue =
    typeof row.newValues?.[tariff] === "string" &&
    row.newValues[tariff].trim();
  const value = useNewValue ? row.newValues[tariff] : (row.values[tariff] ?? "—");
  const parsed = parseValue(value);
  if (!parsed || parsed.unit !== "руб./мес.") return { monthly: 0, once: 0, text: value };
  const multiplier = row.parameter === "Доп.лицензия"
    ? governmentKcQty[index] ?? 0
    : 1;
  return {
    monthly: parsed.num * multiplier,
    once: 0,
    text: multiplier === 1 ? value : `${fmt(parsed.num * multiplier)} руб./мес.`,
  };
}

function governmentKcOnceTotal() {
  const tariff = $("governmentKcTariff").value;
  return governmentKcSelected.reduce((sum, index) => {
    const row = KC_DATA.rows[index];
    const useNewValue =
      typeof row.newValues?.[tariff] === "string" &&
      row.newValues[tariff].trim();
    const value = useNewValue ? row.newValues[tariff] : (row.values[tariff] ?? "");
    const parsed = parseValue(value);
    return sum + (parsed?.unit === "руб./разово" ? parsed.num : 0);
  }, 0);
}

function renderGovernmentChips() {
  const chips = $("governmentChips");
  const featureChips = governmentSelected
    .filter((index) => !isSipTrunkLines(GOVERNMENT_TARIFF_DATA.rows[index]))
    .map((index) =>
    makeChip(GOVERNMENT_TARIFF_DATA.rows[index].parameter, () => {
      const parameter = GOVERNMENT_TARIFF_DATA.rows[index].parameter;
      governmentSelected = removeDependentFeatures(
        GOVERNMENT_TARIFF_DATA.rows,
        governmentSelected.filter((item) => item !== index),
        parameter,
      );
      update();
    }),
    );
  const numberChips = governmentExtraSelected.map((key) =>
    makeChip(EXTRA_ITEMS.find((item) => item.key === key).label, () => {
      governmentExtraSelected.splice(governmentExtraSelected.indexOf(key), 1);
      delete governmentNumberQty[key];
      delete governmentNewNumberQty[key];
      update();
    }),
  );
  chips.replaceChildren(...featureChips, ...numberChips);
  $("governmentKcChips").replaceChildren(
    ...governmentKcSelected.map((index) =>
      makeChip(KC_DATA.rows[index].parameter, () => {
        governmentKcSelected = governmentKcSelected.filter((item) => item !== index);
        delete governmentKcQty[index];
        update();
      }),
    ),
  );
}

function addGovernmentFeature() {
  const input = $("governmentFeature");
  const text = input.value.trim().toLowerCase();
  const match = governmentFeatureRows().find(
    (row) => !row.heading && textMatchesLayout(row.text, text),
  );
  if (!match) return;
  if (match.extra) {
    governmentExtraSelected.push(match.extra);
    if (NUMBER_TYPES.some((item) => item.id === match.extra)) {
      governmentNumberQty[match.extra] ??= 1;
      governmentNewNumberQty[match.extra] ??= 0;
    }
  } else if (!governmentSelected.includes(match.idx)) {
    governmentSelected.push(match.idx);
    addDependentFeatures(
      GOVERNMENT_TARIFF_DATA.rows,
      governmentSelected,
      GOVERNMENT_TARIFF_DATA.rows[match.idx].parameter,
    );
  }
  input.value = "";
  update();
}

function addGovernmentKcFeature() {
  const input = $("governmentKcFeature");
  const text = input.value.trim().toLowerCase();
  const match = governmentKcFeatureRows().find(
    (row) => textMatchesLayout(row.text, text),
  );
  if (!match) return;
  governmentKcSelected.push(match.idx);
  if (KC_DATA.rows[match.idx].parameter === "Доп.лицензия") {
    governmentKcQty[match.idx] ??= 0;
  }
  input.value = "";
  update();
}

function addGovernmentCalendarMonths(date, months) {
  const result = new Date(date.getFullYear(), date.getMonth() + months, 1);
  const lastDay = new Date(result.getFullYear(), result.getMonth() + 1, 0).getDate();
  result.setDate(Math.min(date.getDate(), lastDay));
  return result;
}

function getGovernmentContractPeriod(start, end) {
  const endExclusive = new Date(end.getFullYear(), end.getMonth(), end.getDate() + 1);
  let months =
    (endExclusive.getFullYear() - start.getFullYear()) * 12 +
    endExclusive.getMonth() -
    start.getMonth();
  let monthEnd = addGovernmentCalendarMonths(start, months);
  if (monthEnd > endExclusive) {
    months -= 1;
    monthEnd = addGovernmentCalendarMonths(start, months);
  }
  const days = Math.round((endExclusive - monthEnd) / 86400000);
  return { months, days, multiplier: months + days / DAYS_IN_MONTH };
}

function initGovernmentCalculation() {
  [
    "governmentStart",
    "governmentEnd",
    "governmentUsers",
    "governmentCalls",
  ].forEach((id) => {
    $(id).oninput = update;
  });
  bindSuggest(
    "governmentFeature",
    "governmentSuggestList",
    governmentFeatureRows,
    addGovernmentFeature,
  );
  bindSuggest(
    "governmentKcFeature",
    "governmentKcSuggestList",
    governmentKcFeatureRows,
    addGovernmentKcFeature,
  );
  $("governmentKcTariff").onchange = update;
  $("governmentAdd").onclick = addGovernmentFeature;
  $("governmentClearServices").onclick = () => {
    governmentSelected.length = 0;
    governmentExtraSelected.length = 0;
    clearKeys(governmentNumberQty);
    clearKeys(governmentNewNumberQty);
    governmentStorageGb = 0.05;
    governmentSipTrunkLines = 5;
    resetGovernmentKcDefaults();
    $("governmentStart").value = "";
    $("governmentEnd").value = "";
    $("governmentUsers").value = "";
    $("governmentCalls").value = "";
    $("governmentKcTariff").value = "start";
    $("governmentFeature").value = "";
    $("governmentFeature")._resizeInput?.();
    $("governmentKcFeature").value = "";
    $("addKc").checked = false;
    update();
  };
}

function renderGovernmentCalculation() {
  const kcEnabled = $("addKc").checked;
  $("governmentKcSection").hidden = !kcEnabled;
  if (kcEnabled && !governmentKcSelected.length) resetGovernmentKcDefaults();
  renderGovernmentChips();
  const startValue = $("governmentStart").value;
  const endValue = $("governmentEnd").value;
  const users = Math.max(
    GOVERNMENT_INCLUDED_USERS,
    Math.floor(Number($("governmentUsers").value) || GOVERNMENT_INCLUDED_USERS),
  );
  const additionalUsers = Math.max(0, users - GOVERNMENT_INCLUDED_USERS);
  const calls = Math.max(0, Number($("governmentCalls").value) || 0);
  const labelAnnual = calls * 12 * 0.32;
  const mavAnnual = calls * 12 * 0.32;
  const labelMonthly = labelAnnual / 12;
  const mavMonthly = mavAnnual / 12;
  const baseMonthlyPrice = governmentBaseMonthlyPrice();
  const additionalUserPrice = governmentAdditionalUserPrice();
  const monthlySubscription =
    baseMonthlyPrice +
    additionalUsers * additionalUserPrice;
  const servicesBody = $("governmentServicesBody");
  const renderServiceRows = (months = null) => {
    const monthlyValue = (monthly) => fmt(monthly) + " руб.";
    const contractValue = (monthly) =>
      months === null ? "—" : fmt(monthly * months) + " руб.";
    const selectedRows = governmentSelected.map((index) => {
      const data = GOVERNMENT_TARIFF_DATA.rows[index];
      const monthly = governmentFeatureMonthly(index);
      if (isSipTrunkLines(data)) {
        const select = document.createElement("select");
        SIP_TRUNK_LINE_PLANS.forEach(({ lines }) => {
          select.add(new Option(`${lines} линий`, lines));
        });
        select.value = governmentSipTrunkLines;
        select.onchange = () => {
          governmentSipTrunkLines = Number(select.value);
          update();
        };
        return [data.parameter, customSelect(select), monthlyValue(monthly), contractValue(monthly)];
      }
      if (!isStorage(data)) {
        return [data.parameter, "✓", monthlyValue(monthly), contractValue(monthly)];
      }
      const select = document.createElement("select");
      storageOptions("maximum").forEach((gb) => {
        select.add(new Option(gb === 0.05 ? "50 МБ" : gb + " ГБ", gb));
      });
      select.value = governmentStorageGb;
      select.onchange = () => {
        governmentStorageGb = Number(select.value);
        update();
      };
      return [data.parameter, customSelect(select), monthlyValue(monthly), contractValue(monthly)];
    });
    const numberRows = governmentExtraSelected.flatMap((key) => {
      const item = EXTRA_ITEMS.find((extra) => extra.key === key);
      const firstQuantity = key === "dialogs" ? 0 : 1;
      const number = NUMBER_TYPES.find((numberItem) => numberItem.id === key);
      const quantityControl = document.createElement("div");
      if (number) {
        const input = document.createElement("input");
        input.className = "qty number-qty number-no-spinner";
        input.type = "text";
        input.inputMode = "numeric";
        input.value = governmentNumberQty[key] || "";
        input.setAttribute("aria-label", `Количество: ${item.label}`);
        input.dataset.governmentQuantity = key;
        input.oninput = () => {
          const digits = input.value.replace(/\D/g, "");
          governmentNumberQty[key] = Number(digits) || 0;
          update();
          const again = document.querySelector(
            `[data-government-quantity="${key}"]`,
          );
          again?.focus();
          again?.setSelectionRange(again.value.length, again.value.length);
        };
        quantityControl.appendChild(input);
      } else {
        const select = document.createElement("select");
        for (let quantity = firstQuantity; quantity <= 100; quantity += 1) {
          select.add(new Option(String(quantity), quantity));
        }
        select.value = governmentNumberQty[key] ?? firstQuantity;
        select.onchange = () => {
          governmentNumberQty[key] = Number(select.value);
          update();
        };
        quantityControl.appendChild(customSelect(select));
      }
      const monthly = governmentExtraMonthly(key);
      const totalQuantity = number
        ? (governmentNumberQty[key] ?? 0) + (governmentNewNumberQty[key] ?? 0)
        : (governmentNumberQty[key] ?? 0);
      const serviceRow = [
        item.label,
        quantityControl,
        monthlyValue(monthly),
        contractValue(monthly),
      ];
      if (!number) return [serviceRow];

      const newQuantityControl = document.createElement("div");
      newQuantityControl.className = "number-once-control";
      const newQuantityLabel = document.createElement("span");
      newQuantityLabel.className = "number-quantity-label";
      newQuantityLabel.textContent = "Новые";
      const newQuantityInput = document.createElement("input");
      newQuantityInput.className = "qty number-new-qty";
      newQuantityInput.type = "text";
      newQuantityInput.inputMode = "numeric";
      newQuantityInput.value = governmentNewNumberQty[key] || "";
      newQuantityInput.setAttribute(
        "aria-label",
        `Количество новых подключений: ${item.label}`,
      );
      newQuantityInput.dataset.governmentNewQuantity = key;
      newQuantityInput.oninput = () => {
        const digits = newQuantityInput.value.replace(/\D/g, "");
        governmentNewNumberQty[key] = Number(digits) || 0;
        update();
        const again = document.querySelector(
          `[data-government-new-quantity="${key}"]`,
        );
        again?.focus();
        again?.setSelectionRange(again.value.length, again.value.length);
      };
      newQuantityLabel.append(" ", newQuantityInput);
      const newQuantity = governmentNewNumberQty[key] ?? 0;
      const onceAmount = number.once * newQuantity;
      const onceSummary = document.createElement("span");
      onceSummary.className = "number-once-summary";
      onceSummary.textContent = `${fmt(onceAmount)} руб. разово`;
      newQuantityControl.append(newQuantityLabel, onceSummary);
      return [
        serviceRow,
        [
          `Новые номера — ${item.label} (${fmt(number.once)} руб. за подключение)`,
          newQuantityControl,
          "—",
          `${fmt(onceAmount)} руб. разово`,
        ],
      ];
    });
    const kcRows = (kcEnabled ? governmentKcSelected : []).map((index) => {
      const row = KC_DATA.rows[index];
      const { monthly, text } = governmentKcValue(index);
      let quantity = "✓";
      if (row.parameter === "Доп.лицензия") {
        const input = document.createElement("input");
        input.className = "qty number-qty number-no-spinner";
        input.type = "text";
        input.inputMode = "numeric";
        input.value = governmentKcQty[index] || "";
        input.setAttribute("aria-label", "Количество дополнительных лицензий КЦ");
        input.dataset.governmentKcQuantity = index;
        input.oninput = () => {
          governmentKcQty[index] = Number(input.value.replace(/\D/g, "")) || 0;
          update();
          const again = document.querySelector(`[data-government-kc-quantity="${index}"]`);
          again?.focus();
          again?.setSelectionRange(again.value.length, again.value.length);
        };
        quantity = input;
      }
      const tariff = $("governmentKcTariff").value;
      const useNewValue =
        typeof row.newValues?.[tariff] === "string" &&
        row.newValues[tariff].trim();
      const parsed = parseValue(
        useNewValue ? row.newValues[tariff] : (row.values[tariff] ?? ""),
      );
      const once = parsed?.unit === "руб./разово" ? parsed.num : 0;
      return [
        `КЦ: ${row.parameter}`,
        quantity,
        monthly ? monthlyValue(monthly) : text,
        once ? fmt(once) + " руб. разово" : contractValue(monthly),
      ];
    });
    const rows = [
      ["Максимальная для гос. компаний", "✓", monthlyValue(baseMonthlyPrice), contractValue(baseMonthlyPrice)],
      ["Дополнительные пользователи", additionalUsers + " чел.", monthlyValue(additionalUsers * additionalUserPrice), contractValue(additionalUsers * additionalUserPrice)],
      ["Услуги исходящей связи", "✓", monthlyValue(calls), contractValue(calls)],
      ["Этикетка", "✓", monthlyValue(labelMonthly), contractValue(labelMonthly)],
      ["МАВ", "✓", monthlyValue(mavMonthly), contractValue(mavMonthly)],
      ...selectedRows,
      ...numberRows,
      ...kcRows,
    ];
    servicesBody.replaceChildren(
      ...rows.map((values) => {
        const row = document.createElement("tr");
        if (String(values[0]).startsWith("Новые номера")) {
          row.className = "new-number-row";
        }
        values.forEach((value) => {
          const cell = document.createElement("td");
          if (value instanceof Node) cell.appendChild(value);
          else cell.textContent = value;
          row.appendChild(cell);
        });
        return row;
      }),
    );
  };

  const start = startValue ? new Date(startValue + "T00:00:00") : null;
  const end = endValue ? new Date(endValue + "T00:00:00") : null;
  if (!start || !end || end < start) {
    renderServiceRows();
    $("governmentPeriod").textContent =
      end && start && end < start
        ? "Дата окончания раньше начала"
        : "Выберите даты";
    $("governmentSubscription").textContent = "—";
    $("governmentCallsTotal").textContent = "—";
    $("governmentLabelTotal").textContent = "—";
    $("governmentMavTotal").textContent = "—";
    $("governmentTotal").textContent = "—";
    return;
  }

  const period = getGovernmentContractPeriod(start, end);
  const subscriptionTotal = monthlySubscription * period.multiplier;
  const selectedMonthlyTotal = governmentSelected.reduce(
    (sum, index) => sum + governmentFeatureMonthly(index),
    0,
  );
  const numbersMonthlyTotal = governmentExtraSelected.reduce(
    (sum, key) => sum + governmentExtraMonthly(key),
    0,
  );
  const numbersOnceTotal = governmentExtraSelected.reduce((sum, key) => {
    const number = NUMBER_TYPES.find((item) => item.id === key);
    return sum + (number?.once ?? 0) * (governmentNewNumberQty[key] ?? 0);
  }, 0);
  const kcMonthlyTotal = kcEnabled
    ? governmentKcSelected.reduce(
        (sum, index) => sum + governmentKcValue(index).monthly,
        0,
      )
    : 0;
  const kcOnceTotal = kcEnabled ? governmentKcOnceTotal() : 0;
  const servicesTotal =
    (calls + labelMonthly + mavMonthly + selectedMonthlyTotal +
      numbersMonthlyTotal + kcMonthlyTotal) * period.multiplier +
    numbersOnceTotal + kcOnceTotal;
  renderServiceRows(period.multiplier);
  $("governmentPeriod").textContent =
    period.months + " мес. " + period.days + " дн.";
  const ipTelephonyTotal =
    subscriptionTotal +
    (selectedMonthlyTotal + numbersMonthlyTotal + kcMonthlyTotal) * period.multiplier +
    numbersOnceTotal + kcOnceTotal;
  $("governmentSubscription").textContent = fmt(ipTelephonyTotal) + " руб.";
  $("governmentCallsTotal").textContent =
    fmt(calls * period.multiplier) + " руб.";
  $("governmentLabelTotal").textContent =
    fmt(labelMonthly * period.multiplier) + " руб.";
  $("governmentMavTotal").textContent =
    fmt(mavMonthly * period.multiplier) + " руб.";
  $("governmentTotal").textContent = fmt(subscriptionTotal + servicesTotal) + " руб.";
}
