// Дополнительные настройки услуг: SIP-транк, хранилище, пакеты связи и профили.
const SIP_TRUNK_PARAM = "SIP-trunk. Абонентская плата";
const SIP_TRUNK_LINES_PARAM = "SIP-trunk. Количество линий";
const SERVICE_DEPENDENCIES = new Map([
  [SIP_TRUNK_PARAM, [SIP_TRUNK_LINES_PARAM]],
]);
const SIP_TRUNK_LINE_PLANS = [
  5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80,
  85, 90, 95, 100, 200, 300, 400, 500,
].map((lines) => ({ lines, price: lines * 80 }));
const sipTrunkLineState = { current: 5, target: 5 };
const isSipTrunkLines = (r) => r.parameter === SIP_TRUNK_LINES_PARAM;
function addDependentFeatures(rows, selectedRows, selectedParameter) {
  const dependencies = SERVICE_DEPENDENCIES.get(selectedParameter) ?? [];
  dependencies.forEach((dependency) => {
    const dependencyIndex = rows.findIndex(
      (row) => row.parameter === dependency,
    );
    if (dependencyIndex >= 0 && !selectedRows.includes(dependencyIndex)) {
      selectedRows.push(dependencyIndex);
    }
  });
}
function removeDependentFeatures(rows, selectedRows, selectedParameter) {
  const dependencies = new Set(
    SERVICE_DEPENDENCIES.get(selectedParameter) ?? [],
  );
  return selectedRows.filter((index) => !dependencies.has(rows[index]?.parameter));
}

// Тарифы облачного хранилища по объёму и цене
const STORAGE_PLANS = [
  { gb: 0.05, price: 0 },
  { gb: 1, price: 190 },
  { gb: 5, price: 490 },
  { gb: 10, price: 980 },
  { gb: 15, price: 1470 },
  { gb: 20, price: 1960 },
  { gb: 25, price: 2450 },
  { gb: 30, price: 2940 },
  { gb: 35, price: 3430 },
  { gb: 40, price: 3920 },
  { gb: 45, price: 4410 },
  { gb: 50, price: 4900 },
  { gb: 55, price: 5390 },
  { gb: 60, price: 5880 },
  { gb: 65, price: 6370 },
  { gb: 70, price: 6860 },
  { gb: 75, price: 7350 },
  { gb: 80, price: 7840 },
  { gb: 85, price: 8330 },
  { gb: 90, price: 8820 },
  { gb: 95, price: 9310 },
  { gb: 100, price: 9800 },
];
const VATS2_STORAGE_INCLUDED = {
  start: 1,
  growth: 10,
  perspective: 30,
};
// Выбранный объём для каждого тарифа
const storageState = {};
// Строка облачного хранилища, цена которой зависит от объёма
const isStorage = (r) => r.parameter.startsWith("Облачное хранилище");
function storageIncluded(tariff) {
  return VATS2_STORAGE_INCLUDED[tariff] ?? 0.05;
}
function storageOptions(tariff) {
  if (VATS2_STORAGE_INCLUDED[tariff]) {
    const options = [0];
    for (let gb = 5; gb <= 100; gb += 5) options.push(gb);
    return options;
  }
  return STORAGE_PLANS.map((plan) => plan.gb);
}
function storageExtraCost(tariff, gb) {
  const included = VATS2_STORAGE_INCLUDED[tariff];
  if (!included) {
    return STORAGE_PLANS.find((plan) => plan.gb === gb)?.price ?? 190;
  }
  const extraBlocks = gb / 5;
  return extraBlocks * 490;
}
// Значение строки для тарифа; для хранилища с ценой (руб.) - цена выбранного объёма
function rowValue(r, tariff, column = "current") {
  const standardTariff = standardTariffForBundle(tariff);
  const value = r.values[tariff] ?? r.values[standardTariff];
  if (value == null) return "—";
  if (r.parameter === PROFILE_PARAM) {
    if (tariff.startsWith("bundle_")) return "без ограничений";
    if (!isUnavailable(value))
      return (
        fmt(round2(profilePrice(tariff) * profileQtys[column])) + " руб./мес."
      );
  }
  if (isVersionedIntegration(r.parameter)) {
    const versionKey = integrationVersionKey(r.parameter, column);
    const selectedVersion =
      r.parameter === YCLIENTS_INTEGRATION_PARAM &&
      ["extended", "maximum"].includes(tariff)
        ? "extended"
        : integrationVersions[versionKey] ?? "basic";
    return selectedVersion === "extended"
      ? r.extendedValues?.[tariff] ?? r.extendedValues?.[standardTariff] ?? value
      : value;
  }
  if (isSipTrunkLines(r)) {
    if (isUnavailable(value)) return value;
    const lines = sipTrunkLineState[column] ?? 5;
    return fmt(lines * 80) + " руб./мес.";
  }
  if (!isStorage(r)) return value;
  if (!VATS2_STORAGE_INCLUDED[standardTariff] && !/руб/.test(value))
    return value;
  const gb =
    storageState[tariff] ??
    (VATS2_STORAGE_INCLUDED[standardTariff] ? 0 : storageIncluded(standardTariff));
  return fmt(storageExtraCost(standardTariff, gb)) + " руб./мес.";
}
// Выпадающий выбор объёма облачного хранилища в названии функции
function sipTrunkLinesSelect(column) {
  const sel = document.createElement("select");
  sel.id = "sip-trunk-lines-" + column;
  SIP_TRUNK_LINE_PLANS.forEach(({ lines }) => {
    sel.add(new Option(`${lines} линий`, lines));
  });
  sel.value = sipTrunkLineState[column];
  sel.onchange = () => {
    sipTrunkLineState[column] = Number(sel.value);
    update();
  };
  return customSelect(sel);
}

function sipTrunkLinesPriceCell(column, text, available) {
  const td = document.createElement("td");
  td.classList.add("storage-price-cell", "wide-select-cell");
  const price = document.createElement("div");
  price.className = "storage-price";
  price.textContent = text;
  td.appendChild(price);
  if (available) td.appendChild(sipTrunkLinesSelect(column));
  return td;
}

function storageSelect(tariff) {
  const sel = document.createElement("select");
  sel.id = tariff ? "storage-" + tariff : "storage";
  storageOptions(tariff).forEach((gb) => {
    if (VATS2_STORAGE_INCLUDED[tariff]) {
      sel.add(
        new Option(
          gb === 0
            ? storageIncluded(tariff) + " ГБ включено"
            : storageIncluded(tariff) +
                " ГБ включено, +" +
                gb +
                " ГБ дополнительно",
          gb,
        ),
      );
    } else {
      const label = gb === 0.05 ? "50 МБ" : gb + " ГБ";
      sel.add(new Option(label, gb));
    }
  });
  sel.value =
    storageState[tariff] ??
    (VATS2_STORAGE_INCLUDED[tariff] ? 0 : storageIncluded(tariff));
  sel.onchange = () => {
    storageState[tariff] = Number(sel.value);
    update();
  };
  return customSelect(sel);
}
function integrationVersionSelect(parameter, column) {
  const select = document.createElement("select");
  const versionKey = integrationVersionKey(parameter, column);
  select.id = "integration-version-" + encodeURIComponent(parameter) + "-" + column;
  const selectedTariff =
    column === "current" ? $("current").value : $("target").value;
  const yclientsExtendedIncluded =
    parameter === YCLIENTS_INTEGRATION_PARAM &&
    ["extended", "maximum"].includes(selectedTariff);
  if (yclientsExtendedIncluded)
    select.add(new Option("Расширенная", "extended"));
  else {
    select.add(new Option("Базовая", "basic"));
    select.add(new Option("Расширенная", "extended"));
  }
  select.value =
    parameter === YCLIENTS_INTEGRATION_PARAM &&
    ["extended", "maximum"].includes(
      column === "current" ? $("current").value : $("target").value,
    )
      ? "extended"
      : integrationVersions[versionKey] ?? "basic";
  select.onchange = () => {
    integrationVersions[versionKey] = select.value;
    update();
  };
  return customSelect(select);
}
// Пакеты на связь с ежемесячной ценой
const PACKAGE_PLANS = [
  { label: "300 руб./мес.", price: 300 },
  { label: "600 руб./мес.", price: 600 },
  { label: "2 500 руб./мес.", price: 2500 },
  { label: "10 000 руб./мес. (посекундный)", price: 10000 },
  { label: "17 000 руб./мес. (посекундный)", price: 17000 },
  { label: "35 000 руб./мес. (посекундный)", price: 35000 },
  { label: "50 000 руб./мес. (посекундный)", price: 50000 },
  { label: "100 000 руб./мес. (посекундный)", price: 100000 },
];
const packageState = { current: 0, target: 0 };
// Пакет на связь включён по умолчанию; удаляется кнопкой в строке таблицы
let packageOn = true;
const PACKAGE_LABEL = "Пакет на связь";
const isBasicPackageTariff = (tariff) =>
  standardTariffForBundle(tariff) === "basic";
function normalizePackageState(column, tariff) {
  if (
    isBasicPackageTariff(tariff) &&
    PACKAGE_PLANS[packageState[column]]?.price >= 10000
  ) {
    packageState[column] = 0;
  }
}
function packageSelect(column, tariff) {
  const sel = document.createElement("select");
  sel.id = "package-" + column;
  normalizePackageState(column, tariff);
  const basicTariff = isBasicPackageTariff(tariff);
  PACKAGE_PLANS.forEach((plan, index) => {
    const option = new Option(plan.label, index);
    option.disabled = basicTariff && plan.price >= 10000;
    sel.add(option);
  });
  sel.value = packageState[column];
  sel.onchange = () => {
    packageState[column] = Number(sel.value);
    update();
  };
  return customSelect(sel);
}
function packagePriceCell(column, text, available, tariff) {
  const td = document.createElement("td");
  td.classList.add("storage-price-cell", "wide-select-cell");
  const price = document.createElement("div");
  price.className = "storage-price";
  price.textContent = text;
  td.appendChild(price);
  if (available) td.appendChild(packageSelect(column, tariff));
  return td;
}
// Поле количества доп. профилей в строке стоимости профиля; делит значение с блоком доп. профилей
function profileQtyInput(column) {
  const input = document.createElement("input");
  input.className = "qty";
  input.type = "text";
  input.inputMode = "numeric";
  input.id = "qty-profile-row-" + column;
  input.setAttribute("aria-label", "Количество дополнительных профилей");
  input.value = profileQtys[column];
  input.oninput = (e) => {
    e.target.value = e.target.value.replace(/\D/g, "");
    profileQtys[column] = Math.floor(Number(e.target.value) || 0);
    update();
    const again = $("qty-profile-row-" + column);
    again.focus();
    again.setSelectionRange(again.value.length, again.value.length);
  };
  return input;
}
function profilePriceCell(column, text, tariff) {
  const td = document.createElement("td");
  td.classList.add("storage-price-cell", "profile-price-cell");
  const price = document.createElement("div");
  price.className = "storage-price";
  price.textContent = text;
  td.appendChild(price);
  if (!tariff.startsWith("bundle_")) td.appendChild(profileQtyInput(column));
  return td;
}

// Ячейка цены хранилища с выбором объёма
function storagePriceCell(tariff, text) {
  const td = document.createElement("td");
  td.classList.add("storage-price-cell");
  const price = document.createElement("div");
  price.className = "storage-price";
  price.textContent = text;
  td.appendChild(price);
  if (tariff) td.appendChild(storageSelect(tariff));
  return td;
}
function integrationPriceCell(parameter, tariff, column, text) {
  const td = document.createElement("td");
  const hasVersionSelector = isVersionedIntegration(parameter) && !VATS2_STORAGE_INCLUDED[tariff];
  if (hasVersionSelector)
    td.classList.add("storage-price-cell", "wide-select-cell");
  const price = document.createElement("div");
  price.className = "storage-price";
  price.textContent = text;
  td.appendChild(price);
  if (hasVersionSelector) td.appendChild(integrationVersionSelect(parameter, column));
  return td;
}

// Ячейка с текстом значения строки
function textCell(text) {
  const td = document.createElement("td");
  td.textContent = text;
  return td;
}


