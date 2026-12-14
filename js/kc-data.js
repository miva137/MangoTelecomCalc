// Таблица тарифов и услуг колл-центра: названия параметров и цены по тарифам.
const KC_DATA = {
    tariffs: ["start", "optimum", "profi", "corporation"],
    rows: [
      {
        parameter:
          "Абонентская плата (фикс. часть лицензии - включено 3 сотрудника)",
        values: {
          start: "4 500 руб./мес.",
          optimum: "6 900 руб./мес.",
          profi: "10 100 руб./мес.",
          corporation: "по запросу",
        },
        newValues: {
          start: "",
          optimum: "7 700 руб./мес.",
          profi: "12 200 руб./мес.",
          corporation: "",
        },
      },
      {
        parameter: "Доп.лицензия",
        values: {
          start: "1 500 руб./мес.",
          optimum: "2 300 руб./мес.",
          profi: "3 400 руб./мес.",
          corporation: "по запросу",
        },
        newValues: {
          start: "",
          optimum: "",
          profi: "",
          corporation: "",
        },
      },
      {
        parameter: "Омниканальные коммуникации (звонки, чаты, видеосвязь)",
        values: { start: "✓", optimum: "✓", profi: "✓", corporation: "✓" },
        newValues: {
          start: "",
          optimum: "",
          profi: "",
          corporation: "",
        },
      },
      {
        parameter: "Мониторинг очереди входящих обращений",
        values: { start: "✓", optimum: "✓", profi: "✓", corporation: "✓" },
        newValues: {
          start: "",
          optimum: "",
          profi: "",
          corporation: "",
        },
      },
      {
        parameter: "Статусы активности и занятость операторов",
        values: { start: "✓", optimum: "✓", profi: "✓", corporation: "✓" },
        newValues: {
          start: "",
          optimum: "",
          profi: "",
          corporation: "",
        },
      },
      {
        parameter: "Базовая аналитика по обращениям",
        values: { start: "✓", optimum: "✓", profi: "✓", corporation: "✓" },
        newValues: {
          start: "",
          optimum: "",
          profi: "",
          corporation: "",
        },
      },
      {
        parameter:
          "Отчёты «Контроль сотрудников» / «Карточка рабочего дня» / «Рабочее время»",
        values: { start: "✓", optimum: "✓", profi: "✓", corporation: "✓" },
        newValues: {
          start: "",
          optimum: "",
          profi: "",
          corporation: "",
        },
      },
      {
        parameter: "Суфлирование, подключение к разговорам, перехват",
        values: { start: "✓", optimum: "✓", profi: "✓", corporation: "✓" },
        newValues: {
          start: "",
          optimum: "",
          profi: "",
          corporation: "",
        },
      },
      {
        parameter:
          "Внешний справочник абонентов, обратные звонки, «История вызовов»",
        values: { start: "✓", optimum: "✓", profi: "✓", corporation: "✓" },
        newValues: {
          start: "",
          optimum: "",
          profi: "",
          corporation: "",
        },
      },
      {
        parameter: "Отчёт «Пропущенные звонки» (новое)",
        values: { start: "✓", optimum: "✓", profi: "✓", corporation: "✓" },
        newValues: {
          start: "",
          optimum: "",
          profi: "",
          corporation: "",
        },
      },
      {
        parameter: "Отчёт «Обслуживание входящих вызовов»",
        values: { start: "✓", optimum: "✓", profi: "✓", corporation: "✓" },
        newValues: {
          start: "",
          optimum: "",
          profi: "",
          corporation: "",
        },
      },
      {
        parameter: "Классификация и обработка вызовов по тематикам",
        values: { start: "✓", optimum: "✓", profi: "✓", corporation: "✓" },
        newValues: {
          start: "",
          optimum: "",
          profi: "",
          corporation: "",
        },
      },
      {
        parameter: "Геймификация, задачи, база знаний",
        values: { start: "✓", optimum: "✓", profi: "✓", corporation: "✓" },
        newValues: {
          start: "",
          optimum: "",
          profi: "",
          corporation: "",
        },
      },
      {
        parameter: "Расширенная аналитика по обращениям и группам",
        values: { start: "—", optimum: "✓", profi: "✓", corporation: "✓" },
        newValues: {
          start: "",
          optimum: "",
          profi: "",
          corporation: "",
        },
      },
      {
        parameter: "Панель мониторинга",
        values: { start: "—", optimum: "✓", profi: "✓", corporation: "✓" },
        newValues: {
          start: "",
          optimum: "",
          profi: "",
          corporation: "",
        },
      },
      {
        parameter: "Отчёт «Показатели производительности сотрудников»",
        values: { start: "—", optimum: "✓", profi: "✓", corporation: "✓" },
        newValues: {
          start: "",
          optimum: "",
          profi: "",
          corporation: "",
        },
      },
      {
        parameter: "Отчёт «Показатели производительности групп»",
        values: { start: "—", optimum: "✓", profi: "✓", corporation: "✓" },
        newValues: {
          start: "",
          optimum: "",
          profi: "",
          corporation: "",
        },
      },
      {
        parameter: "Отчёт «История работы операторов»",
        values: { start: "—", optimum: "✓", profi: "✓", corporation: "✓" },
        newValues: {
          start: "",
          optimum: "",
          profi: "",
          corporation: "",
        },
      },
      {
        parameter: "Пользовательские статусы",
        values: { start: "—", optimum: "✓", profi: "✓", corporation: "✓" },
        newValues: {
          start: "",
          optimum: "",
          profi: "",
          corporation: "",
        },
      },
      {
        parameter: "Отложенный звонок",
        values: { start: "—", optimum: "✓", profi: "✓", corporation: "✓" },
        newValues: {
          start: "",
          optimum: "",
          profi: "",
          corporation: "",
        },
      },
      {
        parameter: "Контроль перезвонов по пропущенным звонкам",
        values: { start: "—", optimum: "✓", profi: "✓", corporation: "✓" },
        newValues: {
          start: "",
          optimum: "",
          profi: "",
          corporation: "",
        },
      },
      {
        parameter: "Дашборд",
        values: { start: "—", optimum: "✓", profi: "✓", corporation: "✓" },
        newValues: {
          start: "",
          optimum: "",
          profi: "",
          corporation: "",
        },
      },
      {
        parameter: "Защита номеров",
        values: {
          start: "1 500 руб./мес.",
          optimum: "✓",
          profi: "✓",
          corporation: "✓",
        },
        newValues: {
          start: "✓",
          optimum: "",
          profi: "",
          corporation: "",
        },
      },
      {
        parameter: "Чат",
        values: { start: "✓", optimum: "✓", profi: "✓", corporation: "✓" },
        newValues: {
          start: "",
          optimum: "",
          profi: "",
          corporation: "",
        },
      },
      {
        parameter: "Видеоконференции",
        values: { start: "✓", optimum: "✓", profi: "✓", corporation: "✓" },
        newValues: {
          start: "",
          optimum: "",
          profi: "",
          corporation: "",
        },
      },
      {
        parameter: "Сделки",
        values: { start: "—", optimum: "—", profi: "✓", corporation: "✓" },
        newValues: {
          start: "",
          optimum: "",
          profi: "",
          corporation: "",
        },
      },
      {
        parameter: "Кол-во пользовательских полей в сделках",
        values: { start: "—", optimum: "—", profi: "20", corporation: "20" },
        newValues: {
          start: "",
          optimum: "",
          profi: "",
          corporation: "",
        },
      },
      {
        parameter: "Лимит на количество сделок",
        values: {
          start: "—",
          optimum: "—",
          profi: "без ограничений",
          corporation: "без ограничений",
        },
        newValues: {
          start: "",
          optimum: "",
          profi: "",
          corporation: "",
        },
      },
      {
        parameter: "Дисковое хранилище",
        values: {
          start: "—",
          optimum: "—",
          profi: "10 ГБ",
          corporation: "10 ГБ",
        },
        newValues: {
          start: "",
          optimum: "",
          profi: "",
          corporation: "",
        },
      },
      {
        parameter: "Исходящий обзвон роботом или операторами",
        values: {
          start: "1 кампания до 100 контактов/мес.",
          optimum: "✓",
          profi: "✓",
          corporation: "✓",
        },
        newValues: {
          start: "",
          optimum: "",
          profi: "",
          corporation: "",
        },
      },
      {
        parameter: "Исходящий обзвон роботом",
        values: {
          start: "1 кампания до 100 контактов/мес.",
          optimum: "✓",
          profi: "✓",
          corporation: "✓",
        },
        newValues: {
          start: "",
          optimum: "",
          profi: "",
          corporation: "",
        },
      },
      {
        parameter: "Автодозвон по новым заявкам/лидам",
        values: { start: "—", optimum: "✓", profi: "✓", corporation: "✓" },
        newValues: {
          start: "",
          optimum: "",
          profi: "",
          corporation: "",
        },
      },
      {
        parameter: "Повторение попыток дозвона",
        values: { start: "—", optimum: "✓", profi: "✓", corporation: "✓" },
        newValues: {
          start: "",
          optimum: "",
          profi: "",
          corporation: "",
        },
      },
      {
        parameter: "Перевод вызова на оператора при обзвоне роботом",
        values: { start: "—", optimum: "✓", profi: "✓", corporation: "✓" },
        newValues: {
          start: "",
          optimum: "",
          profi: "",
          corporation: "",
        },
      },
      {
        parameter: "АнтиРобот (определение автоответчиков)",
        values: {
          start: "—",
          optimum: "20 коп./вызов",
          profi: "20 коп./вызов",
          corporation: "20 коп./вызов",
        },
        newValues: {
          start: "",
          optimum: "",
          profi: "",
          corporation: "",
        },
      },
      {
        parameter: "Аналитика по запущенному обзвону",
        values: { start: "—", optimum: "✓", profi: "✓", corporation: "✓" },
        newValues: {
          start: "",
          optimum: "",
          profi: "",
          corporation: "",
        },
      },
      {
        parameter: "Автоотправка сообщений при недозвоне",
        values: { start: "—", optimum: "✓", profi: "✓", corporation: "✓" },
        newValues: {
          start: "",
          optimum: "",
          profi: "",
          corporation: "",
        },
      },
      {
        parameter: "Интеграция по API для загрузки баз и запуска на прозвон",
        values: { start: "—", optimum: "✓", profi: "✓", corporation: "✓" },
        newValues: {
          start: "",
          optimum: "",
          profi: "",
          corporation: "",
        },
      },
      {
        parameter: "Предиктивный режим обзвона",
        values: { start: "—", optimum: "✓", profi: "✓", corporation: "✓" },
        newValues: {
          start: "",
          optimum: "",
          profi: "",
          corporation: "",
        },
      },
      {
        parameter: "Проверка на дубли",
        values: { start: "—", optimum: "✓", profi: "✓", corporation: "✓" },
        newValues: {
          start: "",
          optimum: "",
          profi: "",
          corporation: "",
        },
      },
      {
        parameter: "Перебор номеров",
        values: {
          start: "—",
          optimum: "✓ (При условии подключения услуги Исходящий обзвон PRO)",
          profi: "✓",
          corporation: "✓",
        },
        newValues: {
          start: "",
          optimum: "",
          profi: "",
          corporation: "",
        },
      },
      {
        parameter: "Загрузка базы с несколькими номерами одного клиента",
        values: { start: "—", optimum: "✓", profi: "✓", corporation: "✓" },
        newValues: {
          start: "",
          optimum: "",
          profi: "",
          corporation: "",
        },
      },
      {
        parameter: "Исходящий обзвон PRO",
        values: {
          start: "—",
          optimum: "20 000 руб./мес.",
          profi: "✓",
          corporation: "✓",
        },
        newValues: {
          start: "",
          optimum: "",
          profi: "",
          corporation: "",
        },
      },
      {
        parameter: "Определение региона клиента",
        values: { start: "—", optimum: "✓", profi: "✓", corporation: "✓" },
        newValues: {
          start: "",
          optimum: "",
          profi: "",
          corporation: "",
        },
      },
      {
        parameter: "Автоподстановка номера по коду региона",
        values: { start: "—", optimum: "✓", profi: "✓", corporation: "✓" },
        newValues: {
          start: "",
          optimum: "",
          profi: "",
          corporation: "",
        },
      },
      {
        parameter: "Минута разговора через SIP-транк без номеров Mango office",
        values: {
          start: "—",
          optimum: "0,1 руб./мин",
          profi: "0,1 руб./мин",
          corporation: "0,1 руб./мин",
        },
        newValues: {
          start: "",
          optimum: "",
          profi: "",
          corporation: "",
        },
      },
      {
        parameter: "Подключение 1 канала каждого типа текстовых коммуникаций",
        values: { start: "✓", optimum: "✓", profi: "✓", corporation: "✓" },
        newValues: {
          start: "",
          optimum: "",
          profi: "",
          corporation: "",
        },
      },
      {
        parameter: "Расширенная версия «Манго Диалоги»",
        values: {
          start: "5 300 руб./мес.",
          optimum: "5 300 руб./мес.",
          profi: "✓",
          corporation: "✓",
        },
        newValues: {
          start: "6 000 руб./мес.",
          optimum: "6 000 руб./мес.",
          profi: "",
          corporation: "",
        },
      },
      {
        parameter: "Манго Диалоги «Личные каналы» (Telegram)",
        values: {
          start: "3 500 руб./мес.",
          optimum: "3 500 руб./мес.",
          profi: "3 500 руб./мес.",
          corporation: "3 500 руб./мес.",
        },
        newValues: {
          start: "",
          optimum: "",
          profi: "",
          corporation: "",
        },
      },
      {
        parameter: "Манго Диалоги «Личные каналы» (What's Up)",
        values: {
          start: "3 500 руб./мес.",
          optimum: "3 500 руб./мес.",
          profi: "3 500 руб./мес.",
          corporation: "3 500 руб./мес.",
        },
        newValues: {
          start: "",
          optimum: "",
          profi: "",
          corporation: "",
        },
      },
      {
        parameter: "Манго Диалоги «Личные каналы» (Telegram-тест)",
        values: {
          start: "1 500 руб./мес.",
          optimum: "1 500 руб./мес.",
          profi: "1 500 руб./мес.",
          corporation: "1 500 руб./мес.",
        },
        newValues: {
          start: "",
          optimum: "",
          profi: "",
          corporation: "",
        },
      },
      {
        parameter: "Манго Диалоги «Личные каналы» (What's Up-тест)",
        values: {
          start: "1 500 руб./мес.",
          optimum: "1 500 руб./мес.",
          profi: "1 500 руб./мес.",
          corporation: "1 500 руб./мес.",
        },
        newValues: {
          start: "",
          optimum: "",
          profi: "",
          corporation: "",
        },
      },
      {
        parameter: "Авито Работа",
        values: {
          start: "10 000 руб./мес.",
          optimum: "10 000 руб./мес.",
          profi: "10 000 руб./мес.",
          corporation: "10 000 руб./мес.",
        },
        newValues: {
          start: "",
          optimum: "",
          profi: "",
          corporation: "",
        },
      },
      {
        parameter: "Мессенджер MAX",
        values: {
          start: "4 000 руб./мес.",
          optimum: "4 000 руб./мес.",
          profi: "4 000 руб./мес.",
          corporation: "4 000 руб./мес.",
        },
        newValues: {
          start: "",
          optimum: "",
          profi: "",
          corporation: "",
        },
      },
      {
        parameter: "Массовые текстовые рассылки с отпиской",
        values: { start: "✓", optimum: "✓", profi: "✓", corporation: "✓" },
        newValues: {
          start: "",
          optimum: "",
          profi: "",
          corporation: "",
        },
      },
      {
        parameter: "WhatsApp: подключение бизнес-аккаунта (с НДС)",
        values: {
          start: "8 000 руб./разово",
          optimum: "8 000 руб./разово",
          profi: "8 000 руб./разово",
          corporation: "8 000 руб./разово",
        },
        newValues: {
          start: "",
          optimum: "",
          profi: "",
          corporation: "",
        },
      },
      {
        parameter: "WhatsApp «1 000 контактов»",
        values: {
          start: "7 800 руб./мес.",
          optimum: "7 800 руб./мес.",
          profi: "7 800 руб./мес.",
          corporation: "7 800 руб./мес.",
        },
        newValues: {
          start: "",
          optimum: "",
          profi: "",
          corporation: "",
        },
      },
      {
        parameter: "WhatsApp «2 000 контактов»",
        values: {
          start: "12 000 руб./мес.",
          optimum: "12 000 руб./мес.",
          profi: "12 000 руб./мес.",
          corporation: "12 000 руб./мес.",
        },
        newValues: {
          start: "",
          optimum: "",
          profi: "",
          corporation: "",
        },
      },
      {
        parameter: "WhatsApp «5 000 контактов»",
        values: {
          start: "24 000 руб./мес.",
          optimum: "24 000 руб./мес.",
          profi: "24 000 руб./мес.",
          corporation: "24 000 руб./мес.",
        },
        newValues: {
          start: "",
          optimum: "",
          profi: "",
          corporation: "",
        },
      },
      {
        parameter: "WhatsApp «10 000 контактов»",
        values: {
          start: "36 000 руб./мес.",
          optimum: "36 000 руб./мес.",
          profi: "36 000 руб./мес.",
          corporation: "36 000 руб./мес.",
        },
        newValues: {
          start: "",
          optimum: "",
          profi: "",
          corporation: "",
        },
      },
      {
        parameter: "WhatsApp «Безлимитный»",
        values: {
          start: "48 000 руб./мес.",
          optimum: "48 000 руб./мес.",
          profi: "48 000 руб./мес.",
          corporation: "48 000 руб./мес.",
        },
        newValues: {
          start: "",
          optimum: "",
          profi: "",
          corporation: "",
        },
      },
      {
        parameter: "WhatsApp: доп. контакт свыше 1 000",
        values: {
          start: "15,1 руб./шт.",
          optimum: "15,1 руб./шт.",
          profi: "15,1 руб./шт.",
          corporation: "15,1 руб./шт.",
        },
        newValues: {
          start: "",
          optimum: "",
          profi: "",
          corporation: "",
        },
      },
      {
        parameter: "WhatsApp: доп. контакт свыше 2 000",
        values: {
          start: "12,6 руб./шт.",
          optimum: "12,6 руб./шт.",
          profi: "12,6 руб./шт.",
          corporation: "12,6 руб./шт.",
        },
        newValues: {
          start: "",
          optimum: "",
          profi: "",
          corporation: "",
        },
      },
      {
        parameter: "WhatsApp: доп. контакт свыше 5 000",
        values: {
          start: "10,8 руб./шт.",
          optimum: "10,8 руб./шт.",
          profi: "10,8 руб./шт.",
          corporation: "10,8 руб./шт.",
        },
        newValues: {
          start: "",
          optimum: "",
          profi: "",
          corporation: "",
        },
      },
      {
        parameter: "WhatsApp: доп. контакт свыше 10 000",
        values: {
          start: "8,7 руб./шт.",
          optimum: "8,7 руб./шт.",
          profi: "8,7 руб./шт.",
          corporation: "8,7 руб./шт.",
        },
        newValues: {
          start: "",
          optimum: "",
          profi: "",
          corporation: "",
        },
      },
      {
        parameter: "Скрипты разговоров",
        values: {
          start: "4 000 руб./мес.",
          optimum: "4 000 руб./мес.",
          profi: "✓",
          corporation: "✓",
        },
        newValues: {
          start: "4 600 руб./мес.",
          optimum: "4 600 руб./мес.",
          profi: "",
          corporation: "",
        },
      },
      {
        parameter: "Мотивация сотрудников (Wallboard)",
        values: {
          start: "2 600 руб./мес.",
          optimum: "2 600 руб./мес.",
          profi: "2 600 руб./мес.",
          corporation: "2 600 руб./мес.",
        },
        newValues: {
          start: "2 900 руб./мес.",
          optimum: "2 900 руб./мес.",
          profi: "2 900 руб./мес.",
          corporation: "",
        },
      },
      {
        parameter: "WFM «Базовый» на 10 лицензий",
        values: {
          start: "13 000 руб./мес.",
          optimum: "13 000 руб./мес.",
          profi: "13 000 руб./мес.",
          corporation: "13 000 руб./мес.",
        },
        newValues: {
          start: "15 000 руб./мес.",
          optimum: "15 000 руб./мес.",
          profi: "15 000 руб./мес.",
          corporation: "",
        },
      },
      {
        parameter: "WFM «Расширенный» на 25 лицензий",
        values: {
          start: "52 000 руб./мес.",
          optimum: "52 000 руб./мес.",
          profi: "52 000 руб./мес.",
          corporation: "52 000 руб./мес.",
        },
        newValues: {
          start: "59 000 руб./мес.",
          optimum: "59 000 руб./мес.",
          profi: "59 000 руб./мес.",
          corporation: "",
        },
      },
      {
        parameter: "Демонстрация информации об интересах клиента",
        values: {
          start: "2 000 руб./мес.",
          optimum: "2 000 руб./мес.",
          profi: "✓",
          corporation: "—",
        },
        newValues: {
          start: "2 300 руб./мес.",
          optimum: "2 300 руб./мес.",
          profi: "✓",
          corporation: "",
        },
      },
      {
        parameter: "Модуль «Контроль качества»",
        values: {
          start: "2 000 руб./мес.",
          optimum: "2 000 руб./мес.",
          profi: "2 000 руб./мес.",
          corporation: "2 000 руб./мес.",
        },
        newValues: {
          start: "",
          optimum: "",
          profi: "",
          corporation: "",
        },
      },
      {
        parameter: "Оценка разговоров по бланкам с апелляцией",
        values: {
          start: "2 300 руб./мес.",
          optimum: "2 300 руб./мес.",
          profi: "2 300 руб./мес.",
          corporation: "2 300 руб./мес.",
        },
        newValues: {
          start: "",
          optimum: "",
          profi: "",
          corporation: "",
        },
      },
      {
        parameter: "Вопросы для постзвонковой оценки качества",
        values: {
          start: "1 000 руб./мес.",
          optimum: "1 000 руб./мес.",
          profi: "1 000 руб./мес.",
          corporation: "1 000 руб./мес.",
        },
        newValues: {
          start: "",
          optimum: "",
          profi: "",
          corporation: "",
        },
      },
      {
        parameter: "Уведомления о постзвонковых оценках",
        values: {
          start: "1 000 руб./мес.",
          optimum: "1 000 руб./мес.",
          profi: "1 000 руб./мес.",
          corporation: "1 000 руб./мес.",
        },
        newValues: {
          start: "",
          optimum: "",
          profi: "",
          corporation: "",
        },
      },
      {
        parameter: "Отчёт «Контроль контролёров»",
        values: { start: "—", optimum: "✓", profi: "✓", corporation: "✓" },
        newValues: {
          start: "",
          optimum: "",
          profi: "",
          corporation: "",
        },
      },
      {
        parameter: "Запись экрана за 1 лицензию",
        values: {
          start: "—",
          optimum: "800 руб./мес.",
          profi: "800 руб./мес.",
          corporation: "800 руб./мес.",
        },
        newValues: {
          start: "",
          optimum: "",
          profi: "",
          corporation: "",
        },
      },
      {
        parameter: "Модуль «Голосовые роботы»",
        values: {
          start: "4,5 руб./мин",
          optimum: "4,5 руб./мин",
          profi: "4,5 руб./мин",
          corporation: "4,5 руб./мин",
        },
        newValues: {
          start: "5 руб./мин",
          optimum: "5 руб./мин",
          profi: "5 руб./мин",
          corporation: "5 руб./мин",
        },
      },
      {
        parameter: "Многоканальный голосовой робот",
        values: {
          start: "1 000 руб./мес.",
          optimum: "1 000 руб./мес.",
          profi: "1 000 руб./мес.",
          corporation: "1 000 руб./мес.",
        },
        newValues: {
          start: "",
          optimum: "",
          profi: "",
          corporation: "",
        },
      },
      {
        parameter: "Премиальные голоса для роботов",
        values: { start: "✓", optimum: "✓", profi: "✓", corporation: "✓" },
        newValues: {
          start: "",
          optimum: "",
          profi: "",
          corporation: "",
        },
      },
      {
        parameter: "Модуль «Чат-боты»",
        values: {
          start: "3 500 руб./мес.",
          optimum: "3 500 руб./мес.",
          profi: "3 500 руб./мес.",
          corporation: "3 500 руб./мес.",
        },
        newValues: {
          start: "4 000 руб./мес.",
          optimum: "4 000 руб./мес.",
          profi: "4 000 руб./мес.",
          corporation: "4 000 руб./мес.",
        },
      },
      {
        parameter: "Открытое API",
        values: {
          start: "8 000 руб./мес.",
          optimum: "8 000 руб./мес.",
          profi: "✓",
          corporation: "✓",
        },
        newValues: {
          start: "",
          optimum: "",
          profi: "",
          corporation: "",
        },
      },
      {
        parameter: "Робот-администратор",
        values: {
          start: "10 000 руб./мес.",
          optimum: "10 000 руб./мес.",
          profi: "10 000 руб./мес.",
          corporation: "10 000 руб./мес.",
        },
        newValues: {
          start: "",
          optimum: "",
          profi: "",
          corporation: "",
        },
      },
      {
        parameter: "Генерация и распознавание речи",
        values: {
          start: "5 000 руб./мес.",
          optimum: "5 000 руб./мес.",
          profi: "5 000 руб./мес.",
          corporation: "5 000 руб./мес.",
        },
        newValues: {
          start: "",
          optimum: "",
          profi: "",
          corporation: "",
        },
      },
      {
        parameter: "Конструктор отчётов",
        values: {
          start: "—",
          optimum: "26 000 руб./мес.",
          profi: "26 000 руб./мес.",
          corporation: "26 000 руб./мес.",
        },
        newValues: {
          start: "",
          optimum: "",
          profi: "",
          corporation: "",
        },
      },
      {
        parameter: "Обсуждается индивидуально",
        values: {
          start:
            "персональный менеджер, кредитная система, скидка >100 сотрудников",
          optimum: "то же",
          profi: "то же",
          corporation: "то же",
        },
        newValues: {
          start: "",
          optimum: "",
          profi: "",
          corporation: "",
        },
      },
    ],
  };
