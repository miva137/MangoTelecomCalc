const GOVERNMENT_TARIFF_MONTHLY = 4800;
const GOVERNMENT_INCLUDED_USERS = 3;
const GOVERNMENT_ADDITIONAL_USER_MONTHLY = 190;

function initGovernmentCalculation() {
  ["governmentStart", "governmentEnd", "governmentUsers", "governmentCalls"].forEach(
    (id) => {
      $(id).oninput = update;
    },
  );
}

function renderGovernmentCalculation() {
  const startValue = $("governmentStart").value;
  const endValue = $("governmentEnd").value;
  const users = Math.max(
    GOVERNMENT_INCLUDED_USERS,
    Math.floor(Number($("governmentUsers").value) || GOVERNMENT_INCLUDED_USERS),
  );
  const additionalUsers = Math.max(0, users - GOVERNMENT_INCLUDED_USERS);
  const calls = Math.max(0, Number($("governmentCalls").value) || 0);
  const monthlySubscription =
    GOVERNMENT_TARIFF_MONTHLY +
    additionalUsers * GOVERNMENT_ADDITIONAL_USER_MONTHLY;
  const servicesBody = $("governmentServicesBody");
  const renderServiceRows = (months = null) => {
    const contractValue = (monthly) =>
      months === null ? "—" : fmt(monthly * months) + " руб.";
    servicesBody.replaceChildren(
      ...[
        ["Максимальная для гос. компаний", "1 тариф", contractValue(GOVERNMENT_TARIFF_MONTHLY)],
        ["Дополнительные пользователи", additionalUsers + " чел.", contractValue(additionalUsers * GOVERNMENT_ADDITIONAL_USER_MONTHLY)],
        ["Услуги исходящей связи", "За контракт", fmt(calls) + " руб."],
      ].map((values) => {
        const row = document.createElement("tr");
        values.forEach((value) => {
          const cell = document.createElement("td");
          cell.textContent = value;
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
    $("governmentTotal").textContent = "—";
    return;
  }

  const months =
    (end.getFullYear() - start.getFullYear()) * 12 +
    end.getMonth() -
    start.getMonth() +
    1;
  const subscriptionTotal = monthlySubscription * months;
  renderServiceRows(months);
  $("governmentPeriod").textContent = months + " мес.";
  $("governmentSubscription").textContent = fmt(subscriptionTotal) + " руб.";
  $("governmentTotal").textContent = fmt(subscriptionTotal + calls) + " руб.";
}
