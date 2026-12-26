# Архітектурне та код-ревʼю проєкту Human Boost

**Версія на момент аудиту:** `v1.19.18`  
**Тести на момент аудиту:** `npm test` — 14 файлів, 37 тестів (усі проходять); `npm run build` та `npm run lint` — без помилок.  
**Учасники ревʼю:**
- **Архітектор** (`improve-codebase-architecture`)
- **Ревʼюер та аудитор безпеки** (`code-review-and-quality`)
- **Імплементатор / Розробник** (`executing-plans`)

---

## Частина 1. Зведений список зауважень

### 1. Архітектура та межі модулів
1. **God-файл `src/utils/studentStatusDOM.ts` (1119 рядків):** змішує доменні правила (`MANDATORY_ASSESSMENT_REGEX`, `parseLessonDate`, `updateRowGradeCellsConflict`), DOM-парсинг клітинок (`isCellHistoryDot`, `isCellAbsentMark`, `hasActualGrade`), рендеринг UI (`toggleDropdown`, corner-tags), `MutationObserver`, інтервали та діагностику (`logGradebookDiagnostics`).
2. **Циклічні залежності між сторами та утилітами:**
   - `useMandatoryGradeModalStore.ts` / `useCopyGradesStore.ts` ↔ `automationCoordinator.ts`.
   - `useSettingsStore.ts` ↔ `studentStatusDOM.ts` ↔ `lessonStatusDOM.ts`.
   - Вимушені приховані звʼязки через `window.dispatchEvent` (`ha:settings-applied`, `ha:students-updated`, `ha:locationchange`, `ha:thematic-refresh`, `ha:debug-calendar`) для обходу циклів.
3. **Побічні ефекти всередині Zustand-сторів і React-компонентів:**
   - `useSettingsStore.ts` (`applySettingsToDOM`) напряму мутує `document.body.classList`, чистить DOM-класи й запускає синхронізацію календаря.
   - `useMandatoryGradeModalStore.ts` виконує top-level `chrome.storage.local.get` при імпорті модуля (L212).
   - `CopyGradesAutomation.tsx` (L90–103) створює `MutationObserver` безпосередньо всередині React-компонента.
4. **Розпорошений `PerformanceObserver`:** 4 окремі модулі (`studentStatusApi.ts`, `thematicAssessmentInspection.ts`, `calendar/lifecycle.ts`, `requestLogger.ts`) незалежно слухають `PerformanceObserver` і дублюють `getSchoolIdFromPerformance()`.
5. **Імперативний життєвий цикл у `src/content.tsx` (`handleNavigation`):** ручні виклики 5–7 `destroy*()` у кожній гілці `if/else`.

### 2. Безпека та приватність
1. **`[Critical]` `VITE_SYNC_SECRET` вбудовується в клієнтський бандл (`src/utils/serverSync.ts:8-9`):** будь-хто може витягти секрет із `.zip` у Chrome Web Store і звертатися до `api.vdovareize.me/human/{userId}` за будь-яким числовим `userId`.
2. **`[Critical / Privacy]` `userDiagnostic.ts` (`initUserDiagnostic` у `src/content.tsx:190`):** сканує ключі `auth`, `token`, `session`, `user` у `localStorage`/`sessionStorage` і вішає `window.__haInspectUser` навіть у production-збірці.
3. **`[Medium]` Використання `innerHTML` замість безпечного DOM API:** `updateNotice.ts:37-44` (інтерполяція `prevVersion`/`currentVersion`), `studentStatusDOM.ts:534-543`, `lessonStatusDOM.ts:137-146`, `mandatoryGradeMenu.ts:110-118`, `content.tsx:83`.
4. **`[Low]` Постійний `setInterval(checkUser, 2000)` у `src/assets/main-world.js:26`:** не зупиняється після того, як `userId` уже знайдено.

### 3. Константи та магічні числа
1. **Невикористані константи у `src/constants/config.ts`:** `MIN_RATING = 1`, `MAX_RATING = 12` оголошені, але оцінки `1..12` і `1..6` захардкоджені у `studentStatusDOM.ts:364`, `gradebookAutomation.ts:31,36`, `useMandatoryGradeModalStore.ts:87,120`, `MandatoryGradeModal.tsx:175`.
2. **Розкидані таймаути та інтервали:** десятки магічних чисел (`50`, `80`, `180`, `200`, `220`, `300`, `500`, `800`, `1000`, `1500`, `2000`, `5000`, `8000`, `30000`) у `navigation.ts`, `serverSync.ts`, `lessonHomeworkReview.ts`, `thematicAssessmentInspection.ts`, `calendar/lifecycle.ts`, `updateNotice.ts`.
3. **Неповне використання `src/constants/selectors.ts`:** селектори `.gradebook-container__table2-row`, `.gradebook-narrow__cell`, `.smart-cell`, `.bem-user__name` і класи `ha-status-dots-btn`, `ha-lesson-status-tag` дублюються локально замість імпорту з `selectors.ts`.

### 4. Дублювання коду
1. **Dropdown-меню статусу:** ~80 рядків майже ідентичного коду в `studentStatusDOM.ts:690-772` та `lessonStatusDOM.ts:109-189`.
2. **Пошук клітинок рядка журналу (`.gradebook-narrow__cell` з fallback на `.smart-cell`):** продубльовано 5 разів (`studentStatusDOM.ts`, `mandatoryGradeAutomation.ts`, `gradebookAutomation.ts`, `columnContourHighlight.ts`, `gradebook.ts`).
3. **Назви та регекспи українських місяців:** продубльовані у 3 файлах (`studentStatusDOM.ts`, `mandatoryGradeMenu.ts`, `gradebookAutomation.ts`).
4. **Числове читання оцінки (`getCellComparableGrade` vs `getCellNumericGrade`), `getSchoolIdFromPerformance` (2 рази), нормалізація ПІБ (`replace(/\s+/g, ' ').trim()` у 7 файлах).**

### 5. Строгість TypeScript, витоки памʼяті та тести
1. **Витоки слухачів/таймерів при SPA-навігації:**
   - `studentStatusDOM.ts:909-943`: `attachMonthSwitchListener()` додає `ha:locationchange`, `popstate`, `click`, які ніколи не знімаються у `destroyStudentStatusDOM()`.
   - `mandatoryGradeMenu.ts:27-53`: `mousedown` і `click` на `document` не знімаються у `destroyMandatoryGradeMenu()`.
   - `calendar/lifecycle.ts:260`: локальний `renderDebounce` не скасовується у `destroyCalendarAutomation()`.
   - `calendarInspection.ts:250-276`: модульні слухачі `keydown` (`Alt+C`), `message`, `ha:inspect` без cleanup.
   - `studentStatusApi.ts:144`: `perfObserver` не відключається при навігації, якщо запит не відбувся.
2. **Небезпечні приведення типів і `any`:** `calendar/rules.ts:16` (`task: any`), `calendar/client.ts:284` (`t: any`), `gradebook.ts:95` (`as HTMLElement` без null-check).
3. **Прогалини в тестах:** `calendar/client.ts`, `calendar/dom.ts`, `thematicAssessmentInspection.ts`, `studentStatusApi.ts`, `gradebookCellAutomation.ts`, `mandatoryGradeMenu.ts`, `automationCoordinator.ts`.

---

## Частина 2. Обговорення між ролями (3 раунди)

### Раунд 1 — Тріаж і заперечення Імплементатора (`executing-plans`)
Імплементатор оцінює кожне зауваження з точки зору вартості впровадження, ризику регресій і реальної користі:
- **Щодо `VITE_SYNC_SECRET`:** виправлення потребує змін на сервері `api.vdovareize.me` (OAuth/сесійна перевірка Human.ua), чого немає в цьому репозиторії. У межах поточного рефакторингу клієнта це реалізувати неможливо — потрібно зафіксувати як окрему задачу для бекенду.
- **Щодо `syncStorage.ts` vs `ha_mandatory_excluded_students`:** переносити `ha_mandatory_excluded_students` у `chrome.storage.sync` небезпечно, бо список ПІБ по всіх класах знову наблизить payload до жорсткого ліміту `8 KB` на ключ у `chrome.storage.sync` (що вже спричиняло баг відкату статусів у `v1.19.1`). Краще залишити ці ключі в `chrome.storage.local` через єдиний типізований хелпер локального сховища.
- **Щодо `main-world.js` history-bridge та `thematicAssessmentInspection.ts`:** перенесення `patchHistory()` у `main-world.js` та переписування `thematicAssessmentInspection.ts` несуть підвищений ризик поламати навігацію Angular без E2E-тестів у реальному браузері, тоді як `500ms` polling працює стабільно. Але зупиняти `setInterval` у `main-world.js` після знаходження `userId` — тривіально і варто зробити.
- **Щодо тихих `catch {}`:** додавати логування в кожен `catch {}` навколо `chrome.storage` або `sessionStorage` не дасть користі в проді, бо `terser` вирізає `console.*`; достатньо прибрати небезпечні `!` / `as HTMLElement` і типізувати `any`.

### Раунд 2 — Контраргументи та компроміси Архітектора й Ревʼюера
- **Ревʼюер:** погоджується винести `VITE_SYNC_SECRET` у бекенд-беклог, але наполягає на негайному виправленні **клієнтської безпеки та витоків**:
  1. Вимкнути `initUserDiagnostic()` та `calendarInspection` у production-збірці (`if (import.meta.env.DEV)`), щоб діагностичні сканери `localStorage` не висіли в проді.
  2. Прибрати `innerHTML` з інтерполяцією даних (`updateNotice.ts`, `studentStatusDOM.ts`, `lessonStatusDOM.ts`, `mandatoryGradeMenu.ts`) і замінити на `createElement` + `textContent`.
  3. Полагодити всі 5 витоків слухачів/таймерів (`studentStatusDOM.ts`, `mandatoryGradeMenu.ts`, `calendar/lifecycle.ts`, `studentStatusApi.ts`).
- **Архітектор:** погоджується відкласти `main-world.js` history-bridge та переписування `thematicAssessmentInspection.ts`, але наполягає на **структурному мінімумі для безпечного рефакторингу**:
  1. Розірвати циклічні залежності `useSettingsStore ↔ studentStatusDOM ↔ lessonStatusDOM` та `automationCoordinator ↔ stores` (через `store.subscribe(...)` або реєстр у `content.tsx`).
  2. Декомпозувати `studentStatusDOM.ts` (1119 рядків): винести чисті правила (`gradebookRules.ts` — дати, місяці, `MANDATORY_ASSESSMENT_REGEX`, перевірки клітинок), спільний `statusDropdownDOM.ts`, і прибрати 5-кратне дублювання пошуку клітинок.
  3. Централізувати константи (`MIN_RATING`/`MAX_RATING`, `TIMING`, `GRADEBOOK_SELECTORS`, українські місяці, нормалізацію ПІБ).
  4. Винести `MutationObserver` із React-компонента `CopyGradesAutomation.tsx` в окремий утилітний модуль.

### Раунд 3 — Фінальний консенсус (Рішення)
Усі три ролі узгодили фінальний перелік: що реалізуємо зараз, що відкладаємо, а що відхиляємо.

---

## Частина 3. Узгоджений план дій

### P0 — Зробити обовʼязково на старті (Безпека, витоки памʼяті, гігієна)
| ID | Задача | Файли | Очікуваний результат |
|---|---|---|---|
| **P0-1** | Обмежити `initUserDiagnostic()` та діагностичні інспектори dev-режимом (`import.meta.env.DEV`) | `src/content.tsx`, `src/utils/userDiagnostic.ts`, `src/utils/calendarInspection.ts` | У production-бандлі немає автоматичного сканування `localStorage` на токени та зайвих слухачів `Alt+C` |
| **P0-2** | Замінити `innerHTML` з динамічними даними на `createElement` + `textContent` | `src/utils/updateNotice.ts`, `src/utils/studentStatusDOM.ts`, `src/utils/lessonStatusDOM.ts`, `src/utils/mandatoryGradeMenu.ts` | Повне усунення потенційного DOM-XSS |
| **P0-3** | Виправити витоки слухачів, таймерів та `Observer`-ів при SPA-навігації | `src/utils/studentStatusDOM.ts`, `src/utils/mandatoryGradeMenu.ts`, `src/utils/calendar/lifecycle.ts`, `src/utils/studentStatusApi.ts`, `src/assets/main-world.js` | Чистий `destroy*()` без накопичення слухачів; `main-world.js` зупиняє інтервал після знаходження `userId` |
| **P0-4** | Замінити `any` та небезпечні `as HTMLElement` без null-check | `src/utils/calendar/rules.ts`, `src/utils/calendar/client.ts`, `src/utils/gradebook.ts` | Строга типізація без потенційних `TypeError` |

### P1 — Основний архітектурний рефакторинг (Розбиття, константи, дедуплікація, тести)
| ID | Задача | Файли | Очікуваний результат |
|---|---|---|---|
| **P1-1** | Централізувати константи: межі оцінок (`1..12`, `1..6`), `TIMING`, `GRADEBOOK_SELECTORS`, `UK_MONTHS`, нормалізацію ПІБ | `src/constants/config.ts`, `src/constants/selectors.ts`, `src/utils/formatters.ts` | Нуль дублювання селекторів, місяців та магічних чисел оцінок/таймаутів |
| **P1-2** | Виділити спільні примітиви журналу: `getRowGradeCells()`, `getCellNumericGrade()` та єдиний `statusDropdownDOM.ts` | `src/utils/gradebook.ts`, `src/utils/statusDropdownDOM.ts`, `src/utils/studentStatusDOM.ts`, `src/utils/lessonStatusDOM.ts` | Мінус ~200 рядків дубльованого коду |
| **P1-3** | Декомпозувати `studentStatusDOM.ts` (1119 рядків): винести чисті правила (`gradebookRules.ts`) і діагностику | `src/utils/gradebookRules.ts`, `src/utils/studentStatusDOM.ts`, `src/utils/thematicAssessmentInspection.ts`, `src/components/MandatoryGradeModal/MandatoryGradeModal.tsx` | Чіткий поділ на чисту доменну логіку та DOM-адаптер; просте юніт-тестування |
| **P1-4** | Розірвати циклічні залежності сторів (`useSettingsStore ↔ DOM`, `automationCoordinator ↔ stores`) та винести `MutationObserver` із `CopyGradesAutomation.tsx` | `src/stores/useSettingsStore.ts`, `src/stores/useCopyGradesStore.ts`, `src/stores/useMandatoryGradeModalStore.ts`, `src/utils/automationCoordinator.ts`, `src/components/Automation/CopyGradesAutomation.tsx`, `src/content.tsx` | Чисті стори та React-компоненти без циклів імпортів; видалення `ha:settings-applied` |
| **P1-5** | Уніфікувати `getSchoolIdFromPerformance()` та обсервер навігації модулів сторінок (`PageModule` реєстр у `content.tsx`) | `src/utils/humanApiObserver.ts`, `src/utils/studentStatusApi.ts`, `src/utils/thematicAssessmentInspection.ts`, `src/content.tsx` | Єдина точка для `schoolId` і декларативний `init`/`destroy` сторінок |
| **P1-6** | Додати тести для критичних непокритих модулів | `src/utils/calendar/client.test.ts`, `src/utils/calendar/dom.test.ts`, `src/utils/gradebookCellAutomation.test.ts`, `src/utils/mandatoryGradeMenu.test.ts`, `src/utils/automationCoordinator.test.ts` | Страхування регресій на всіх ключових сценаріях перед/після рефакторингу |

### P2 — Відкладено (Поза поточним рефакторингом)
- **Заміна `VITE_SYNC_SECRET` на дзеркальну серверну автентифікацію (`api.vdovareize.me`):** критично для продакшн-безпеки, але потребує змін на бекенді (окрема задача поза цим репо).
- **Перенесення `patchHistory()` у `main-world.js`:** `500ms` polling у `navigation.ts` стабільний, зміна має сенс лише разом з окремим E2E-тестуванням.
- **Глибокий рефакторинг `thematicAssessmentInspection.ts` та тести React-компонентів:** варто робити після стабілізації P1.

### Won't Do — Відхилено за результатами обговорення
- **Перенесення `ha_mandatory_excluded_students` у `chrome.storage.sync`:** відхилено, щоб не перевищувати 8 КБ ліміт `QUOTA_BYTES_PER_ITEM` у `chrome.storage.sync`.
- **Масове логування у кожному `catch {}` для `storage`:** відхилено, оскільки `terser` прибирає `console.*` у prod-збірці, а ігнорування недоступного `sessionStorage`/`storage` на сторінці є очікуваним fallback.
