// Заполняет выбор тарифов ВАТС, выбирает функции по умолчанию и запускает первую отрисовку
function init() {
  const d = productData(product);
  $("current").replaceChildren(...tariffOptions(d.tariffs));
  $("target").replaceChildren(...tariffOptions(d.tariffs));
  $("target").value = product === "vats" ? "extended" : d.tariffs[1];
  // Сбрасывает добавленные номера и профили при переключении продукта
  extras = [];
  packageOn = true;
  Object.keys(qtys).forEach((k) => {
    qtys[k] = 0;
  });
  Object.keys(targetNumberQtys).forEach((k) => {
    targetNumberQtys[k] = 0;
    newNumberQtys.current[k] = 0;
    newNumberQtys.target[k] = 0;
  });
  Object.keys(storageState).forEach((k) => {
    delete storageState[k];
  });
  Object.keys(integrationVersions).forEach((k) => {
    delete integrationVersions[k];
  });
  sipTrunkLineState.current = 5;
  sipTrunkLineState.target = 5;
  profileQtys.current = 0;
  profileQtys.target = 0;
  $("feature").value = "";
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
$("applyPriceIncrease").onchange = update;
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
    .filter(
      ({ row, index }) =>
        index > 0 && defaultFeatures.includes(row.parameter),
    )
    .map(({ index }) => index);
  extras = [];
  packageOn = true;
  Object.keys(qtys).forEach((key) => {
    qtys[key] = 0;
  });
  Object.keys(targetNumberQtys).forEach((key) => {
    targetNumberQtys[key] = 0;
    newNumberQtys.current[key] = 0;
    newNumberQtys.target[key] = 0;
  });
  sipTrunkLineState.current = 5;
  sipTrunkLineState.target = 5;
  profileQtys.current = 0;
  profileQtys.target = 0;
  $("feature").value = "";
  kcResetToDefaults();
  if (product === "vats") {
    applyDefaultProfile($("current").value, $("target").value);
  }
  update();
};


init();
kcInit();

