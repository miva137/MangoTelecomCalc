// Адаптер данных ВАТС для расчёта по тарифу государственных компаний.
const GOVERNMENT_TARIFF = "maximum-government";

const GOVERNMENT_TARIFF_DATA = {
  tariffs: [GOVERNMENT_TARIFF],
  rows: VATS_DATA.rows.map((row) => ({
    ...row,
    values: {
      [GOVERNMENT_TARIFF]: row.values.maximum ?? "—",
    },
    newValues: {
      [GOVERNMENT_TARIFF]: row.newValues?.maximum ?? "",
    },
    extendedValues: row.extendedValues
      ? { [GOVERNMENT_TARIFF]: row.extendedValues.maximum ?? row.extendedValues.extended }
      : undefined,
  })),
};
