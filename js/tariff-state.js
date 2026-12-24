// Общее состояние расчёта: продукт, выбор услуг, количества, скидки и итоговые суммы.
// Функции, которые выбраны по умолчанию при открытии ВАТС.
const DEFAULT_FEATURES = [
  "Безлимитная запись разговоров",
  "Интеграция Битрикс24 / amoCRM",
  "Облачное хранилище",
];

// Строки КЦ, которые отображаются по умолчанию: абонентская плата всегда является базовой
const DEFAULT_KC_FEATURES = [
  "Абонентская плата (фикс. часть лицензии - включено 3 сотрудника)",
  "Доп.лицензия",
];

// Возвращает данные выбранного продукта
const productData = (prod) => (prod === "kc" ? KC_DATA : VATS_DATA);

// Текущий продукт и индексы выбранных строк ВАТС
let product = "vats";
let selected = [];
// Количества дополнительных услуг текущего тарифа; количества КЦ хранятся отдельно
const qtys = {
  n499: 0,
  n495: 0,
  nMobile: 0,
  sim: 0,
  profiles: 0,
  dialogs: 0,
};
// Количества номеров отдельно для нового тарифа
const targetNumberQtys = {
  n499: 0,
  n495: 0,
  nMobile: 0,
  sim: 0,
  dialogs: 0,
};
// Новые подключения внутри общего количества; только они имеют разовый платёж
const newNumberQtys = {
  current: { ...targetNumberQtys },
  target: { ...targetNumberQtys },
};
// Добавленные пункты номеров, профилей и диалогов в порядке выбора
let extras = [];

// Типы номеров: название, разовая и ежемесячная цена
const NUMBER_TYPES = [
  {
    id: "n499",
    label: "Виртуальный городской номер 499",
    once: 1050,
    monthly: 250,
  },
  {
    id: "n495",
    label: "Виртуальный городской номер в коде 495",
    once: 2650,
    monthly: 350,
  },
  {
    id: "nMobile",
    label: "Виртуальный мобильный номер",
    once: 950,
    monthly: 200,
  },
  {
    id: "sim",
    label: "SIM-карта Манго Мобайл",
    once: 200,
    monthly: 500,
  },
];

// Тарифы и выбранные параметры ежемесячной оплаты SIM-карты Манго Мобайл.
const SIM_TARIFFS = [
  { id: "connection", label: "На связи", monthly: 500 },
  { id: "business", label: "По делу", monthly: 970 },
  { id: "full", label: "На полную", monthly: 1600 },
  { id: "unlimited", label: "Без границ", monthly: 2700 },
];
const simTariffs = { current: "connection", target: "connection" };

// Лимиты номеров, включённые количества и доплата за номер сверх лимита
const NUMBER_RULES = {
  basic: { limit: 3, included: 3, fee: 0 },
  extended: { limit: 15, included: 15, fee: 0 },
  maximum: { limit: Infinity, included: 15, fee: 150 },
  initial: { limit: 2, included: 2, fee: 150 },
  classic: { limit: 5, included: 5, fee: 150 },
  free: { limit: 20, included: 20, fee: 150 },
  start: { limit: 5, included: 5, fee: 0 },
  growth: { limit: 30, included: 10, fee: 150 },
  perspective: { limit: Infinity, included: Infinity, fee: 0 },
  virtual_number: { limit: 1, included: 1, fee: 0 },
  bundle_basic: { limit: Infinity, included: 1, fee: 0 },
  bundle_extended: { limit: Infinity, included: 1, fee: 0 },
  bundle_maximum: { limit: Infinity, included: 1, fee: 0 },
};

// Дополнительные услуги для поиска ВАТС; ключ определяет поле количества в qtys
const EXTRA_ITEMS = [
  {
    key: "n499",
    label: "Виртуальный городской номер 499",
    text: "Виртуальный городской номер 499 (1 050 руб. разово, 250 руб./мес.)",
  },
  {
    key: "n495",
    label: "Виртуальный городской номер в коде 495",
    text: "Виртуальный городской номер в коде 495 (2 650 руб. разово, 350 руб./мес.)",
  },
  {
    key: "nMobile",
    label: "Виртуальный мобильный номер",
    text: "Виртуальный мобильный номер (950 руб. разово, 200 руб./мес.)",
  },
  {
    key: "sim",
    label: "SIM-карта Манго Мобайл",
    text: "SIM-карта Манго Мобайл (тариф выбирается из списка)",
  },
  {
    key: "dialogs",
    label: "Манго Диалоги",
    text: "Манго Диалоги",
  },
];

// Количество профилей сотрудников, включённых без доплаты
const PROFILE_INCLUDED = {
  initial: 10,
  classic: 40,
  free: 150,
};

// Базовая цена Манго Диалоги и цена каждого дополнительного канала в руб./мес.
const DIALOG_BASE = 1000,
  DIALOG_CHANNEL = 1000;

// Короткие помощники: поиск элемента по id, формат чисел, проверка и вывод значений
const VATS2_INTEGRATION_PARAMS = new Set([
  "Прямая интеграция с amoCRM",
  "Прямая интеграция с Битрикс24",
  "Расширенные возможности интеграции с amoCRM",
  "Расширенные возможности интеграции с Битрикс24",
  "Интеграция с 1С",
  "Интеграция через партнера с более чем 35 системами (1С, MS Excel и другие)",
  "Сервис автоматического копирования записей разговоров на внешний ftp",
  "Интеграция с LDAP",
  "Интеграция адресной книгой G Suite (Google)",
]);
const hasVats2Tariff = (cur, tgt) =>
  [cur, tgt].some((tariff) =>
    ["start", "growth", "perspective", "virtual_number"].includes(tariff),
  );

const DEFAULT_PROFILE_TARIFFS = new Set(["start", "growth", "perspective"]);
const INTEGRATION_PARAM = "Интеграция Битрикс24 / amoCRM";
const YCLIENTS_INTEGRATION_PARAM = "Интеграция YCLIENTS / retailCRM";
const isVersionedIntegration = (parameter) =>
  parameter === INTEGRATION_PARAM || parameter === YCLIENTS_INTEGRATION_PARAM;
const integrationVersionKey = (parameter, column) => `${parameter}:${column}`;
const integrationVersions = {};
const profileQtys = { current: 0, target: 0 };
const SIP_PARAMS = ["Пассивный SIP", "Активный SIP"];
const isSipService = (row) => SIP_PARAMS.includes(row.parameter);
const sipQtys = Object.fromEntries(
  SIP_PARAMS.map((parameter) => [
    parameter,
    { current: 1, target: 1 },
  ]),
);

// Итоги ВАТС без КЦ (текущий и новый тариф), нужны для блока ВАТС + КЦ
let mainTotals = { cur: 0, tgt: 0 };
// Выбранные функции КЦ и количества строк с настраиваемым числом единиц
const kcState = { selected: [], qty: {} };
// Скидки по строкам: v+индекс (ВАТС), k+индекс (КЦ), x+ключ (дополнительные услуги).
// Для номеров ежемесячная и разовая скидки хранятся под разными ключами.
const rowDiscount = {};
// Независимое включение строк в итог сравнения для текущего и нового тарифа.
const rowInclude = {};
const includePct = (key) => rowInclude[key] !== false;
// Возвращает процент скидки строки
const discPct = (key) => rowDiscount[key] || 0;
// Округляет до копеек
const round2 = (n) => Math.round(n * 100) / 100;

const clearKeys = (object, predicate = () => true) => {
  Object.keys(object).forEach((key) => predicate(key) && delete object[key]);
};
const resetNumberQtys = () => {
  Object.keys(targetNumberQtys).forEach((key) => {
    targetNumberQtys[key] = 0;
    newNumberQtys.current[key] = 0;
    newNumberQtys.target[key] = 0;
  });
};

// Пересчитывает денежное значение строки со скидкой; прочие значения не меняет
function discountText(text, pct) {
  const p = parseValue(text);
  if (!pct || !p || !p.unit.startsWith("руб")) return text;
  return fmt(round2(p.num * (1 - pct / 100))) + " " + p.unit;
}

// Ячейка ввода скидки в процентах; для недоступных строк остаётся пустой
function discountCell(key, disabled) {
  const td = document.createElement("td");
  if (disabled) return td;
  const input = document.createElement("input");
  input.className = "qty";
  input.type = "text";
  input.inputMode = "numeric";
  input.placeholder = "0";
  input.id = "disc-" + key;
  input.value = rowDiscount[key] || "";
  input.oninput = (e) => {
    e.target.value = e.target.value.replace(/\D/g, "").slice(0, 3);
    rowDiscount[key] = Math.min(100, Number(e.target.value) || 0);
    update();
    const again = $("disc-" + key);
    again.focus();
    again.setSelectionRange(again.value.length, again.value.length);
  };
  td.appendChild(input);
  return td;
}

// Радио-кнопка включения одного тарифа в итог сравнения
function includeCell(key) {
  const td = document.createElement("td");
  const input = document.createElement("input");
  input.type = "checkbox";
  input.className = "include-radio";
  input.dataset.includeKey = key;
  input.checked = includePct(key);
  input.setAttribute("aria-label", "Учитывать пункт в сравнении");
  input.onchange = (e) => {
    rowInclude[key] = e.target.checked;
    syncIncludeComparisonToggle();
    update();
  };
  td.appendChild(input);
  return td;
}

function syncIncludeComparisonToggle() {
  const toggle = $("includeInComparison");
  if (!toggle) return;
  const inputs = [...document.querySelectorAll(".include-radio[data-include-key]")];
  if (!inputs.length) {
    toggle.checked = true;
    toggle.indeterminate = false;
    return;
  }
  const checkedCount = inputs.filter((input) => input.checked).length;
  toggle.checked = checkedCount === inputs.length;
  toggle.indeterminate = checkedCount > 0 && checkedCount < inputs.length;
}


