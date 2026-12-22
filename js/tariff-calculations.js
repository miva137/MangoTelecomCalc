// Разбирает сумму в число и единицу, игнорируя пояснение после цены в скобках
function parseValue(text) {
  const m = /^(\d[\d\s]*(?:[.,]\d+)?)(?:\s*([^()]*?))?(?:\s*\(.*\))?$/.exec(
    text.trim(),
  );
  if (!m) return null;
  let unit = (m[2] || "").trim();
  if (/^руб\.?\/мес\.?$/.test(unit)) unit = "руб./мес.";
  if (unit && !/^(руб|коп|ГБ|чел)/.test(unit)) return null;
  return { num: parseFloat(m[1].replace(/\s/g, "").replace(",", ".")), unit };
}

// Число для сравнения: отсутствие или включение в тариф (—, +, ✓) учитывается с нулевой стоимостью.
function numericValue(v, other) {
  if (v === "+" || v === "✓" || isUnavailable(v))
    return { num: 0, unit: parseValue(other)?.unit ?? "" };
  return parseValue(v);
}

// Возвращает текст разницы и класс: pos (рост суммы, красный), neg (снижение, зелёный)
function compareIncluded(a, b, includeA, includeB) {
  const pa = parseValue(a);
  const pb = parseValue(b);
  const unit = pa?.unit || pb?.unit || "руб./мес.";
  const left = includeA ? a : "0 " + unit;
  const right = includeB ? b : "0 " + unit;
  return compare(left, right);
}

function compare(a, b) {
  if (a === b) return { text: "без изменений", cls: "" };
  const aAvailable = a === "✓" || a === "+";
  const bAvailable = b === "✓" || b === "+";
  const aUnavailable = isUnavailable(a);
  const bUnavailable = isUnavailable(b);
  if (aUnavailable && bAvailable)
    return { text: "+ подключено", cls: "pos", delta: 1, unit: "" };
  if (aAvailable && bUnavailable)
    return { text: "- отключено", cls: "neg", delta: -1, unit: "" };
  const pa = numericValue(a, b),
    pb = numericValue(b, a);
  if (pa && pb && pa.unit === pb.unit) {
    const delta = pb.num - pa.num;
    if (delta === 0)
      return { text: "без изменений", cls: "", delta: 0, unit: pb.unit };
    const sign = delta > 0 ? "+" : "";
    return {
      text: sign + fmt(delta) + (pb.unit ? " " + pb.unit : ""),
      cls: delta > 0 ? "pos" : "neg",
      delta,
      unit: pb.unit,
    };
  }
  const from = show(a);
  const to = show(b);
  if (isUnavailable(a) && !isUnavailable(b))
    return { text: "+ подключено: " + to, cls: "pos", unit: "" };
  if (!isUnavailable(a) && isUnavailable(b))
    return { text: "- отключено: " + from, cls: "neg", unit: "" };
  if (a !== b)
    return { text: from + " → " + to, cls: "pos", unit: "" };
}

// Возвращает общее количество введённых номеров: текущих и новых подключений
function numberQty(t, column = "current") {
  const source = column === "target" ? targetNumberQtys : qtys;
  return (source[t.id] || 0) + (newNumberQtys[column][t.id] || 0);
}

// Считает превышение лимита номеров тарифа и плату за номера сверх лимита
function numbersFor(tariff, column = "current") {
  const rule = NUMBER_RULES[tariff];
  const total = NUMBER_TYPES.reduce(
    (s, t) => s + numberQty(t, column),
    0,
  );
  if (!rule) return { overFee: 0, exceeded: false, total, limit: Infinity };
  const paid = Math.max(0, Math.min(total, rule.limit) - rule.included);
  return {
    overFee: paid * rule.fee,
    exceeded: total > rule.limit,
    total,
    limit: rule.limit,
  };
}

// Сколько номеров типа key платных (сверх включенных) при выбранном тарифе
function feeQty(tariff, key, column = "current") {
  const rule = NUMBER_RULES[tariff];
  if (!rule) return 0;
  const total = NUMBER_TYPES.reduce(
    (s, t) => s + numberQty(t, column),
    0,
  );
  const cap = Math.min(total, rule.limit);
  const idx = NUMBER_TYPES.findIndex((t) => t.id === key);
  const before = NUMBER_TYPES.slice(0, idx).reduce(
    (s, t) => s + numberQty(t, column),
    0,
  );
  return Math.max(
    0,
    Math.min(before + numberQty(NUMBER_TYPES[idx], column), cap) -
      Math.max(before, rule.included),
  );
}

function profilesFor(tariff, column = "current") {
  const included = PROFILE_INCLUDED[tariff] ?? 0;
  const total = column === "target" ? profileQtys.target : profileQtys.current;
  return { total, included, overQty: Math.max(0, total - included) };
}

function standardTariffForBundle(tariff) {
  return {
    bundle_basic: "basic",
    bundle_extended: "extended",
    bundle_maximum: "maximum",
  }[tariff] ?? tariff;
}

// Название строки данных, из которой берётся цена доп. профиля
const PROFILE_PARAM = "Дополнительный профиль сотрудника";

// Возвращает цену дополнительного профиля для тарифа в руб./мес.
function profilePrice(tariff, column = "current") {
  const row = productData(product).rows.find((r) => r.parameter === PROFILE_PARAM);
  const value = row ? effectiveRowValue(row, tariff, column) : "";
  const p = parseValue(value);
  return p && p.unit === "руб./мес." ? p.num : 0;
}

// Стоимость Манго Диалоги в руб./мес. с учётом дополнительных каналов
function dialogCost(column = "current") {
  const source = column === "target" ? targetNumberQtys : qtys;
  const quantity = Number(source.dialogs) || 0;
  return DIALOG_BASE + DIALOG_CHANNEL * quantity;
}

// Текст ячейки Манго Диалоги с расшифровкой доп. каналов
function dialogText(amount, column = "current") {
  const source = column === "target" ? targetNumberQtys : qtys;
  const extra = Number(source.dialogs) || 0;
  return (
    fmt(amount) +
    " руб./мес." +
    (extra
      ? " (доп. каналы: " + extra + " × " + fmt(DIALOG_CHANNEL) + " руб.)"
      : "")
  );
}
