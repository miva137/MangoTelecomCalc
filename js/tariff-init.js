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
    sipQtys[parameter].current = 1;
    sipQtys[parameter].target = 1;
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
  document
    .querySelectorAll(".include-radio[data-include-key]")
    .forEach((input) => {
      input.checked = event.target.checked;
      rowInclude[input.dataset.includeKey] = event.target.checked;
    });
  event.target.indeterminate = false;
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
// Восстанавливает набор услуг основного блока, выбранный по умолчанию
$("clearServices").onclick = () => {
  const defaultFeatures = product === "kc" ? DEFAULT_KC_FEATURES : DEFAULT_FEATURES;
  selected = productData(product).rows
    .map((row, index) => ({ row, index }))
    .filter(({ row, index }) => index > 0 && defaultFeatures.includes(row.parameter))
    .map(({ index }) => index);
  extras = [];
  packageOn = true;
  clearKeys(rowDiscount);
  clearKeys(rowInclude);
  clearKeys(qtys);
  resetNumberQtys();
  sipTrunkLineState.current = 5;
  sipTrunkLineState.target = 5;
  SIP_PARAMS.forEach((parameter) => {
    sipQtys[parameter].current = 1;
    sipQtys[parameter].target = 1;
  });
  profileQtys.current = 0;
  profileQtys.target = 0;
  $("feature").value = "";
  $("feature")._resizeInput?.();
  kcResetToDefaults();
  if (product === "vats") {
    applyDefaultProfile($("current").value, $("target").value);
  }
  update();
};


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

init();
kcInit();
updateScrollToTableTop();

