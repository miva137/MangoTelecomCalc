// Заполняет выбор тарифов ВАТС, выбирает функции по умолчанию и запускает первую отрисовку
function init() {
  const d = productData(product);
  $("current").replaceChildren(...tariffOptions(d.tariffs));
  $("target").replaceChildren(...tariffOptions(d.tariffs));
  $("target").value = product === "vats" ? "extended" : d.tariffs[1];
  // Сбрасывает добавленные номера и профили при переключении продукта
  extras = [];
  packageOn = true;
  clearKeys(qtys);
  resetNumberQtys();
  Object.keys(storageState).forEach((k) => {
    delete storageState[k];
  });
  Object.keys(integrationVersions).forEach((k) => {
    delete integrationVersions[k];
  });
  sipTrunkLineState.current = 5;
  sipTrunkLineState.target = 5;
  SIP_PARAMS.forEach((parameter) => {
    sipQtys[parameter].current = 0;
    sipQtys[parameter].target = 0;
  });
  profileQtys.current = 0;
  profileQtys.target = 0;
  $("feature").value = "";
  $("feature")._resizeInput?.();
  hideSuggestions();
  selected = d.rows
    .map((r, i) => i)
    .filter(
      (i) =>
        i > 0 &&
        (product === "kc" ? DEFAULT_KC_FEATURES : DEFAULT_FEATURES).includes(
          d.rows[i].parameter,
        ),
    );
  kcResetToDefaults();
  qtys.kcLicense = 0;
  if (product === "vats") {
    applyDefaultProfile($("current").value, $("target").value);
  }
  update();
}

// Переключение продукта ВАТС / КЦ с полной переинициализацией
$("product").onchange = (e) => {
  product = e.target.value;
  init();
};
$("current").onchange = () => {
  if (product === "vats") {
    applyDefaultProfile($("current").value, $("target").value);
  }
  update();
};
$("target").onchange = () => {
  if (product === "vats") {
    applyDefaultProfile($("current").value, $("target").value);
  }
  update();
};
$("mode").onchange = update;
$("oldPricesToggle").onchange = update;
$("includeInComparison").onchange = (event) => {
  event.target.indeterminate = false;
  document.body.classList.toggle(
    "include-comparison-hidden",
    !event.target.checked,
  );
  update();
};
initGovernmentCalculation();
// Количество номеров и профилей задаётся в строках таблицы
// Подсказки для поля поиска функций ВАТС
const hideSuggestions = bindSuggest(
  "feature",
  "suggestList",
  () => featureRows(product, selected),
  () => $("add").click(),
);
// Кнопка добавления функции ВАТС в сравнение
$("add").onclick = () => addFeature("feature", product, selected, update);
// Полностью восстанавливает настройки основного расчёта
function resetToDefaults() {
  $("mode").value = "compare";
  $("product").value = "vats";
  product = "vats";

  $("showDiscounts").checked = false;
  $("oldPricesToggle").checked = false;
  $("includeInComparison").checked = false;
  $("includeInComparison").indeterminate = false;
  $("addKc").checked = false;
  $("exportFormat").value = "csv";

  document.body.classList.remove("include-comparison-hidden");

  simTariffs.current = "connection";
  simTariffs.target = "connection";
  callTrackingProviderState.current = CALL_TRACKING_PROVIDERS[0];
  callTrackingProviderState.target = CALL_TRACKING_PROVIDERS[0];
  callTrackingSessionState.current = 5;
  callTrackingSessionState.target = 5;

  clearKeys(rowDiscount);
  clearKeys(rowInclude);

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
  $("governmentKcFeature")._resizeInput?.();

  init();
  kcInit();
}

$("clearServices").onclick = resetToDefaults;


const scrollToTableTopButton = $("scrollToTableTop");
let activeScrolledTable = null;

function updateScrollToTableTop() {
  activeScrolledTable = [...document.querySelectorAll("table")].find((table) => {
    const rect = table.getBoundingClientRect();
    return rect.height > window.innerHeight && rect.top < 0 && rect.bottom > 0;
  }) || null;
  scrollToTableTopButton.hidden = !activeScrolledTable;
}

scrollToTableTopButton.onclick = () => {
  activeScrolledTable?.scrollIntoView({ behavior: "smooth", block: "start" });
};
window.addEventListener("scroll", updateScrollToTableTop, { passive: true });
window.addEventListener("resize", updateScrollToTableTop);

const calculationFunctions = document.querySelector(".calculation-functions");
const calculationFunctionsContent = calculationFunctions?.querySelector(".calculation-functions-content");

if (calculationFunctions && calculationFunctionsContent) {
  const summary = calculationFunctions.querySelector("summary");

  summary?.addEventListener("click", (event) => {
    event.preventDefault();

    if (calculationFunctions.open) {
      calculationFunctionsContent.style.height = "0px";
      calculationFunctionsContent.style.paddingTop = "0";
      calculationFunctionsContent.style.opacity = "0";

      window.setTimeout(() => {
        calculationFunctions.open = false;
      }, 220);
    } else {
      calculationFunctions.open = true;

      window.requestAnimationFrame(() => {
        calculationFunctionsContent.style.height = "52px";
        calculationFunctionsContent.style.paddingTop = "12px";
        calculationFunctionsContent.style.opacity = "1";
      });
    }
  });
}

init();
kcInit();
updateScrollToTableTop();

function replayPageEnterAnimation() {
  document.body.classList.remove("page-replay");
  document.querySelectorAll(".card").forEach((card) => {
    card.classList.remove("card-replay");
  });
  void document.body.offsetWidth;
  document.body.classList.add("page-replay");
  document.querySelectorAll(".card").forEach((card) => {
    card.classList.add("card-replay");
  });
}

window.addEventListener("pageshow", replayPageEnterAnimation);

