# Зоомагазин «Волчонок» — ИПР (React + Express)

Индивидуально-практическая работа по дисциплине «Современные технологии разработки web-приложений».
Цепков Михаил, группа 353551, вариант 4 — «Зоомагазин».

- Репозиторий: https://github.com/Kadanar/ZooshopVolchonokIPR
- Хостинг: _ссылка появится после деплоя на Render_

## Технологии

- **Сервер:** Node.js, Express, ORM Sequelize (SQLite по умолчанию, PostgreSQL через `DATABASE_URL`),
  Passport (Google, Facebook), JWT в httpOnly-cookie, bcrypt, express-rate-limit.
- **Клиент:** React 19, React Router, Vite. Все страницы на React, стили собственные (без Bootstrap).
- **Тесты:** `node:test` + supertest (12 тестов API).

> Задание рекомендует MongoDB, но разрешает другую БД. Выбрана реляционная БД через Sequelize:
> модели, связи и встроенные валидаторы описаны так же, как в Mongoose, а SQLite не требует
> установки отдельного сервера базы данных.

## Запуск

Нужен Node.js 20 или новее.

```powershell
npm run build        # установка зависимостей сервера и клиента + сборка клиента
npm start            # сервер и собранный клиент: http://localhost:5000
```

Режим разработки (два терминала):

```powershell
npm run dev:server   # API на http://localhost:5000
npm run dev:client   # React (Vite) на http://localhost:5173, запросы /api уходят на сервер
```

При первом запуске база заполняется демо-данными: 7 разделов, 29 подкатегорий, 143 товара,
8 поставщиков, 216 поставок и 14 продаж.

Демо-пользователи: `admin` / `admin12345` (администратор), `ivanov` / `volchonok123`, `petrova` / `volchonok123` (сотрудники).

Вход через Google и Facebook включается, если в `server/.env` заданы ключи (см. `server/.env.example`).
Адреса колбэков: `<BASE_URL>/api/auth/google/callback` и `<BASE_URL>/api/auth/facebook/callback`.

## Деплой на Render

Web Service, корень репозитория:
- Build Command: `npm run build`
- Start Command: `npm start`
- Переменные: `JWT_SECRET`, `ADMIN_PASSWORD`, `BASE_URL=https://<имя>.onrender.com`, ключи Google/Facebook.

Без `DATABASE_URL` данные хранятся в SQLite и заново заполняются демо-данными после перезапуска.

## Соответствие требованиям

| Требование | Где |
|---|---|
| Минимум 4 модели с валидаторами | `server/src/models.js`: User, Category, Product, Supplier, Supply, Sale, SaleItem |
| Логин/пароль, Google, Facebook | `server/src/auth.js`, `server/src/routes/auth.js`, страницы «Вход» и «Регистрация» |
| CRUD, поиск и сортировка для авторизованного | товары (`/catalog`, формы добавления и редактирования), поставщики (`/suppliers`), продажи (`/sales`), поставки (страница товара) |
| Неавторизованный: просмотр, поиск, сортировка, вход | каталог с поиском, фильтром по разделу и цене, сортировкой; категории; поставщики и продажи скрыты |
| 10+ записей | 143 товара и др. (`server/src/seed`) |
| 2+ сторонних API | Dog CEO (`DogPhoto`), Cat Facts (`CatFact`), курсы НБ РБ (`CurrencyPrice`) |
| Тайм-зона пользователя, текущая дата, даты в зоне пользователя и UTC | `TimeZoneBar` (вверху каждой страницы), `DateInfo` (товар, поставщик, кабинет), таблицы поставщиков и продаж |
| 4+ страниц на React, каталог и карточка товара, навигация | `client/src/App.jsx`: главная, каталог, товар, категории, поставщики, продажи, кабинет, вход, регистрация |
| Компоненты: объявленные функции, стрелочные функции, классы | функции: `Layout`, `Price`, `Field`; стрелочные: `ProductCard`, `Pagination`, `DateInfo`; классы: `TimeZoneBar`, `ConfirmButton`, `DogPhoto` |
| props и значения по умолчанию | `Price` (`currency`, `big`), `ProductCard` (`showCategory`), `static defaultProps` в классах |
| Вложенные компоненты | `ProductCard` → `Price`; `CategoriesPage` → `CategorySection`; `SuppliersPage` → `SupplierForm` → `Field` |
| 7+ обработчиков событий (функции, классы, с параметрами) | поиск, сортировка, сброс фильтров, страницы `onChange(n)`, вкладки категорий `update({category})`, удаление `onConfirm(payload)`, `addItem(product)`, `changeQty(id, qty)`, `removeItem(id)`, `toggleFormat` и `load` в классах, вход/регистрация, показать пароль |
| state | `useState` во всех формах, `this.state` в классах |
| Хуки | `useState`, `useEffect`, `useMemo`, `useCallback`, `useContext` (`useAuth`), свой хук `useFetch` |
| CSS без Bootstrap | `client/src/index.css` |
| Валидация на клиенте и сервере | клиент: `validateProduct`, `validateSupplier`, `validateRegister`; сервер: валидаторы моделей + проверки в маршрутах |
| Ограничение API для неавторизованных | `requireAuth` / `requireAdmin` (401 / 403), лимит 300 запросов за 15 минут для анонимов, 20 попыток входа |
