# Представление данных `sf-view`

`sf-view` собирает панель, содержимое и пагинацию в один Smart-композит.
Данные записей и разрешения приходят от приложения через
`simai.dataview-port`. В описании композиции остаются только структура, слоты и
настройки. Несколько представлений на странице не делят запросы и состояние.

## Подключение

```html
<sf-view aria-label="Документы">
  <sf-view-table slot="content" aria-label="Документы" toolbar="false"></sf-view-table>
  <sf-pagination slot="pagination" appearance="field" top="false" bottom="false"></sf-pagination>
</sf-view>
```

Слоты `toolbar`, `content`, `pagination` необязательны: у каждого есть
встроенный вариант. В `content` передайте `sf-view-table`; в `pagination` —
`sf-pagination`. Внешняя панель может вызвать `changeQuery({search, filters,
sort, page, per_page})` или отправить события таблицы. У таблицы параметр
`toolbar="false"` скрывает её собственную панель, когда панель уже находится
в отдельном слоте.

После определения элемента приложение привязывает адаптер:

```js
const view = document.querySelector('sf-view');
view.setHostPort({
  version: '1.1.0',
  capabilities: ['saved-views', 'shared-saved-views', 'row-actions'],
  raise(intent, payload, {signal}) {
    return appDataViewPort.raise(intent, payload, {signal});
  },
});
```

`raise` может вернуть ответ сразу или через Promise. Он обязан возвращать один
из `applied`, `conflict`, `refused`, `unavailable`. Приложение проверяет права,
допустимые поля, действие и ревизии до записи. Оно не должно доверять
видимости кнопки или присланному браузером количеству записей.

При `query.change` компонент передаёт `sequence` и текущий запрос. Ответ
`applied` должен содержать `records`, `columns`, `total`, `echo`; записи несут
`id`, `revision`, `actions`. Только ответ с последним `sequence` меняет экран.
Если хост посчитал записи приблизительно, он добавляет `total_exact: false`:
вид показывает число как «~N», а перед действием под фильтром сначала
запрашивает точное число (`query.count`).
Состояния `loading`, `populated`, `empty`, `error` доступны через `data-state`
и событие `sf-view-state`. При ошибке старые строки сохраняются, а
`sf-view-answer` объясняет отказ или конфликт. После удаления экземпляра
ожидающий ответ не применяется; повторное подключение запрашивает данные заново.

## Части и лист

С 1.6.0 `sf-view` не несёт в своём бандле `sf-view-table`, `sf-pagination` и
`sf-toast`: их определяет Loader из их собственных бандлов по связям правила
(`cl-view-table`, `cl-pagination`, `cl-toast` лениво), а представление просит Loader о
том, что ещё не определено, и рисует ответ заново, когда часть определена. Свой
лист представления — `data-view.css` — это его первая отрисовка (заготовка);
стили таблицы и строки страниц приходят с их листами. Страница, подключающая
`data-view.css` вручную, получает существующий лист.

## Колонки выбора и настроек

Колонку флажков и колонку настроек представление включает по своему `chrome`
(`select`, `settings`). Таблица, на которой страница сама написала
`selectable="false"` или `settings="false"`, их не получает: представление
запоминает, что было написано до него (`data-sf-host-selectable`,
`data-sf-host-settings`), как и для `row-actions`, и заготовка первой
отрисовки рисует те же колонки. Колонка настроек `sf-view-table` к тому же не
рисуется, когда открывать в ней нечего: нет настроек колонок, действий строки
и перестановки строк.

Флажки нужны, чтобы отметить записи для группового действия, поэтому без
групповых действий (`bulkActions` или `actions` у `sf-pagination`) их нет ни
в таблице, ни в карточках, ни в календаре (с 1.31.0). Страница, которая сама
назвала `select` в `chrome`, флажки оставляет: выбор нужен ей самой.

## Что можно выключить (с 1.32.0)

Каждую часть головы и низа списка хост может убрать — атрибутом, документом
представления или вызовом. Слова те же, что у `chrome`:

| Часть | Слово | В какой строке |
|---|---|---|
| Поиск | `search` | голова (`toolbar`) |
| «Фильтр» с полями фильтра и его сохранением | `filter` | голова (`toolbar`) |
| «Вид» (до 1.35.0 «Настроить вид») и «Поля» (у таблицы до 1.45.0 «Колонки») | `look` | голова (`toolbar`) |
| «По 10 ▾» (размер страницы) | `page-size` | низ (`pagination`) |

`chrome`, в котором нет ни одной из этих частей, оставляет их все — так
прежние страницы рисуют то же, что рисовали. Названа хоть одна часть — список
полный: части, которой в нём нет, нет и на экране:

```html
<!-- в голове только поиск, внизу страницы без «По 10» -->
<sf-view head="list" chrome="toolbar search pagination"></sf-view>
<!-- всё, кроме поиска -->
<sf-view head="list" chrome="toolbar filter look pagination page-size"></sf-view>
```

То же в документе представления — `head.chrome` (только части: `["search",
"page-size"]`, чего нет в списке — того нет), и вызовом: `view.chrome = ["toolbar", "search", "pagination"]`
или `view.setChrome([...])`; `null` возвращает всё. «Фильтр» уходит и сам,
когда хост не описал ни одного поля для фильтра. Строка головы, в которой
ничего не осталось, не рисуется, и пустой полосы нет.

Строки меню «Вид» задаёт `head.look` (или `view.look = [...]`):
ключи настроек — `columns` (кнопка «Поля», до 1.45.0 у таблицы «Колонки»), `density`, `single_line`,
`lines`, `paging`, `row_actions` (таблица), `lane_field`, `empty_lanes`,
`card_fields` (канбан), `size`, `card_labels`, `paging`, `card_fields`
(карточки), `date_field`, `color_field` (календарь). Строки, которой
нет в списке, нет в окне; `locked` строку не прячет, а делает недоступной.

У таблицы без меню строки и без групповых действий нет и первой колонки (с
`sf-view-table` 1.31.0): раньше она оставалась пустой полосой 57 px.

## Первая отрисовка

До первого ответа хоста представление показывает заготовку той же формы,
что и список с данными: панель, шапку и строки таблицы, на узком экране —
компактный список карточек, и строку страниц. Когда данные приходят, ничего
не сдвигается. Число строк — страница, которую запрашивает список: размер, сохранённый
человеком, иначе `page-size` строки страниц, напечатанной страницей (с ним же
уходит первый запрос), но не больше `row-cap`; без них — `row-cap`, иначе 10. Число столбцов
задаёт `expected-columns` (по умолчанию 4): это форма заготовки, а не
ограничение — столбцы приносит ответ хоста. Страница или сервер, который
выводит коллекцию, знает её столбцы и пишет их число:

```html
<sf-view aria-label="Связанные" chrome="" row-cap="5" expected-columns="2">
  <sf-view-table slot="content" aria-label="Связанные" toolbar="false"></sf-view-table>
</sf-view>
```

Если строка страниц, напечатанная страницей, называет число записей (`total`),
заготовка рисует не больше записей, чем осталось с текущей страницы: список из
10 записей при странице 12 — это 10 строк заготовки. `total="0"` — заполнитель
до первого ответа, а не число записей: заготовка его не учитывает.

Как выглядит запись компактного списка на телефоне, знает хост: `list-shape` на
представлении (или на его `sf-view-table`) называет число строк каждой части
записи, начиная с названия, через пробел или запятую. `list-shape="1 1 2 1"` —
название в одну строку и три поля, третье в две строки. Заготовка рисует эту
форму, и список не сдвигается, когда приходят записи. Без подсказки заготовка
— название и `list-fields` полей, каждое на своей строке (109 px на 390): так
стоят значения длиной в фразу. Короткие значения (стадия, сумма, город) список
ставит по два-три в строку, и запись ниже — для такого списка подсказка
обязательна: название и три коротких поля в две строки — `list-shape="1 1 1"`
(85 px на 390), иначе список при приходе записей станет короче. До 12 частей по
1–8 строк; `list-shape="resource"` — строка списка ресурсов (строка
названия и вспомогательная строка под ней, 52 px). Иное значение подсказкой не считается.

```html
<sf-view aria-label="Заказы" list-shape="1 1 2">
  <sf-view-table slot="content" aria-label="Заказы"></sf-view-table>
  <sf-pagination slot="pagination" page-size="12" total="10"></sf-pagination>
</sf-view>
```

Таблица выбирает между таблицей и карточками по ширине своего контейнера
(`list-below`, 600 px); заготовка, напечатанная сервером, выбирает по той же
ширине через container query. Свой `list-below` у таблицы заготовка не
учитывает.

Если первая страница уже есть у сервера, он печатает её вместе со страницей —
настройкой `first-answer` в острове `data-sf-settings`, в той же форме, что
ответ хоста на `query.change` (`records` с `revision` у каждой записи, `total`
или `has_next`, `echo`, `columns`). Представление рисует её сразу, без
заготовки, и список работает до подключения порта; порт затем отвечает на тот
же запрос в фоне, без состояния загрузки. Тот же ответ (та же `revision`, если её
называют оба, иначе те же строки, число и столбцы) ничего на странице не меняет;
другой принимается на месте: строки по `id`, перерисовываются только изменённые,
без заготовки и загрузки между ними. Возможности порта представление знает до
порта: из порта, объявленного в элементе (`<script type="application/json"
data-sf-port>` с `port`, `version`, `url`, `capabilities` и `first: {intent,
payload}`, стандарт §4.9), или из `capabilities` рядом с ответом в `first-answer`.
Первая отрисовка — окончательная: панель и действия строк рисуются один раз, и
порт, пришедший с теми же возможностями, ничего не перерисовывает. Перепроверяется
напечатанный запрос — `first-answer.query`, иначе `first.payload.query` объявленного
порта, — а не `echo` ответа; без напечатанного ответа первый запрос представления —
объявленный, так что ранний вызов, начатый страницей, — его собственный (один
запрос). Напечатанный запрос — только значения по умолчанию: размер страницы и
сортировка, сохранённые человеком в этом браузере, идут поверх него. Тогда
представление спрашивает своё настоящее состояние; ранний ответ берётся, только
если совпадает, иначе уходит обычный запрос, а напечатанный ответ на другой
запрос не рисуется (заготовка остаётся до ответа):

```html
<sf-view aria-label="Каталог">
  <script type="application/json" data-sf-settings>
    {"first-answer": {"records": [{"id": "1", "revision": "r1", "title": "Первая"}],
      "total": 2400, "echo": {"page": 1, "per_page": 20},
      "columns": [{"key": "title", "label": "Название"}]}}
  </script>
  <sf-view-table slot="content" aria-label="Каталог"></sf-view-table>
  <sf-pagination slot="pagination" appearance="field" page-size="20"></sf-pagination>
</sf-view>
```

## Низ списка (с версии 1.13.0)

Низ списка — одна строка: «41–60 из 240 · По 20 ▾ · ‹ [3] из 12 ›». Диапазон
и размер страницы рисует само представление, переход по страницам —
`sf-pagination` в виде `appearance="field"`. Кнопки на краях гаснут, а не
пропадают, поэтому ширина строки не меняется, пока человек листает. Размер
страницы — тихая кнопка «По 20 ▾» с меню; выбранный размер человек сохраняет,
как и сортировку. Если хост умеет считать по запросу, а число неточное или
неизвестно, после диапазона стоит «посчитать». На узком экране поле страниц
переносится на свою строку и стоит в её конце.

У карточек тот же низ, что у таблицы (с 1.32.0, LV2-6): «1–24 из 48 · По 24 ▾ ·
‹ [1] из 2 ›» под сеткой, по 24 карточки на странице, если хост не дал своё
число (`layouts.cards.per_page`); размер, выбранный человеком в этой строке,
карточки сохраняют. Своей кнопки «Показать ещё» у сетки, пока строка страниц
есть, нет.

Строка страниц без `appearance`, которую дала страница, получает
`appearance="field"`: прежний вид без `appearance` (совместимый низ
`sf-pagination`) снимается 2027-01-01. Состояние по-прежнему хранит строка
страниц: `page-sizes`, слова (`page-size-label`, `show-count-label`) и
события `sf-pagination-change` и `sf-pagination-count` работают как раньше.

У доски и карточек (с версии 1.26.0) строки страниц нет: каждая колонка
доски и сетка карточек заканчиваются своей кнопкой «Показать ещё». Но низ
списка и у них говорит, сколько записей: «1–80 из 120» — записи на экране из
всех, что насчитал хост, теми же словами, что у таблицы (слова `range` и
`range-many` у `sf-pagination`). Размера страницы и стрелок там нет. У
пустого, упавшего или закрытого списка строки нет, как и у таблицы.

Размер страницы по умолчанию (с версии 1.26.0) — 20: если страница не задала
ни `page-size`, ни `page-sizes`, первый запрос просит `per_page: 20`, а меню
размеров — ровно «По 10 · По 20 · По 50 · По 100» (решение владельца
2026-11-20; раньше было 25 и меню 10/20/25/50/100). С версии 1.46.0 свой
набор размеров можно задать атрибутом самого вида, `page-sizes="10,25,50"`
(целые числа больше нуля через запятую или пробел): вид пишет его в свою
строку страниц, как писал набор по умолчанию. `page-sizes`, заданный самой
строке страниц, по-прежнему главнее. В виде «Показать ещё»
(`appearance="more"`) диапазон считает все записи на экране: «1–12 из 12», а
не последнюю догруженную страницу.

## Подгрузка таблицы (с версии 1.32.0)

Как таблица отдаёт строки, человек выбирает в «Вид» → «Подгрузка»
(решение владельца D1); выбор хранится у каждого вида отдельно. Значения
настройки `paging` (атрибут `paging`, в конфигурации вида
`layouts.table.paging`):

- `both` — «Вместе», по умолчанию: под последней строкой во всю ширину
  списка кнопка «Показать ещё 20», под ней номера страниц, слева «1–20 из
  48». Кнопка дописывает следующую страницу к уже показанным, диапазон
  растёт («1–40 из 48»); переход по номеру показывает одну страницу.
- `more` — только кнопка «Показать ещё», без номеров страниц.
- `pages` — только номера страниц, как до 1.32.0.
- `endless` — «Бесконечно»: следующая страница грузится сама, когда конец
  списка виден. Для таблиц не рекомендуется: до низа списка не добраться.

Там же, в «Вид» таблицы, — «Плотность» (Обычная / Компактная,
решение D4) и «Текст в одну строку» (D5): под шапкой списка у таблицы нет
своей шестерёнки, и раньше их было не выбрать (VR12A-1). Выбор хранится как
вид таблицы у человека, как его хранила шестерёнка. Изменение в «Вид»
показывается сразу и список заново не запрашивает: строки, которые
добавила «Показать ещё», остаются. Шапка списка целиком (строка названия,
поиск, фильтры, способ показа) прилипает к верху страницы или прокручиваемого
блока, в котором стоит список, а заголовок таблицы — под ней (VHF-15).

Порядок: выбор человека, `layouts.table.paging` вида, сохранённый выбор в
настройках браузера, атрибут, `both`. С 1.35.0 та же «Подгрузка» есть у
карточек (`layouts.cards.paging`, свой выбор человека); у доски своя кнопка
«Показать ещё» в каждой колонке, настройка её не касается.

## Голова, низ и «Вид» (с версии 1.35.0)

Вид списка закреплён (решение владельца C404):

- поиск в рамке; «Создать» и меню данных «⋯» (`more_horiz`, C407) на месте;
  поиск, которому не хватает места, встаёт отдельной строкой во всю ширину;
- полоса представления в рамке, в её конце «Поля» (у каждого способа показа
  одно слово с 1.45.0; у таблицы до него «Колонки») и «Вид»;
- низ — последняя полоса таблицы: слева «1–10 из 48», номера страниц по
  центру, «По 10» справа; «Показать ещё» — под последней строкой.

Вид «⋯» задаёт `head.menu` документа представления: `outline` (по умолчанию —
высота и рамка поиска и «Создать»), `tonal` или `ghost` (LV3-9).

«Вид» — меню SIMAI Framework `sf-settings` в виде `drill`; каждая строка
применяется сразу (C405). У каждого способа показа свои строки: у таблицы
плотность, текст в одну строку, линии между столбцами, «Подгрузка» и действия
строки; у канбана поле колонок, пустые колонки и «Поля на карточке»; у
карточек размер, подписи полей, «Подгрузка» и поля; у календаря поле даты и
поле цвета. Окна «Настроить вид» и строки «Для всех моих списков» больше нет:
вид, который человек выбрал, действует во всех его списках того же способа
показа (C408). `openCustomize()` открывает «Вид».

Шестерёнка в заголовке таблицы над «≡» есть всегда, и под шапкой списка тоже
(C406, LV3-21): она открывает то же окно колонок, что «Поля». Под шапкой в
окне только колонки, без строк вида.

Отметки записей сохраняются при переходе по страницам (LV2-2, C295):
групповое действие получает все отметки. У каждого способа показа свои
отметки (C413): таблица, канбан, карточки и календарь помнят свои, когда к ним
возвращаешься, а переключение способа отметки не переносит. «Выбраны все 48»
тоже принадлежит своему способу показа (LV2-7).

Панель групповых действий одна (владелец, 2026-11-22): у таблицы и у карточек
это панель списка, карточки свою не рисуют (`bulk-bar="false"`); у канбана —
его собственная, с «Переместить в…», а панель списка на канбане скрыта. После
переключения на карточки строка страниц остаётся (VR13-1).

`view.bulkActions = []` убирает действия совсем (LV4-3): флажки, панель и
отметки уходят, а действия, которые представление само записало в
`sf-pagination`, снимаются (свою разметку `actions` страница снимает сама).

В окне фильтра у сохранённого набора отметки (закреплён, общий) и «⋯» стоят в
конце строки, значки размера строки; после действия из «⋯» окно остаётся
открытым на сохранённых наборах (LV4-7). «Фильтр», условия и «Очистить» стоят
через один промежуток (C105, LV4-14).

Поиск в голове списка — поле с рамкой, как «⋯» и «Создать», без заливки
(LV4-24). На телефоне строка условий прокручивается вбок без видимой полосы
прокрутки (LV4-25).

## Список ресурсов (с версии 1.11.0)

Представление передаёт таблице свой `layout` (раньше оно само ставило `auto`
списку страницы и `table` встроенному):
`layout="list"` у `sf-view` — список и на широком экране. Вместе с ним до
таблицы доходят `layout-switch`, `list-below`, `quick-actions` и `row-open`
(см. `sf-view-table`, «Список ресурсов»). Роли колонок в списке приходят
из порта: с `simai.dataview-port` 1.15.0 у колонки есть поле `list`
(`status`, `title`, `supporting`, `fact`, `hidden`), и представление
передаёт его таблице как есть:

```js
// ответ хоста на query.change
{columns: [
  {key: 'state', label: 'Состояние', list: 'status'},
  {key: 'name', label: 'Сайт', role: 'title', list: 'title'},
  {key: 'domain', label: 'Домен', list: 'supporting'},
  {key: 'ssl', label: 'SSL', list: 'fact'},
], records: [/* … */]}
```

`list-roles="ключ:роль,…"` — прежний способ для хоста на порте 1.14.0 и
раньше: устаревший псевдоним поля `list` до 2027-01-01, отмечается в
`SF.deprecations`. Роль, которую колонке дал хост, важнее:

```html
<sf-view aria-label="Сайты" preferences-key="sites" layout-switch quick-actions="visit,restart" row-open="row"
         list-roles="state:status,name:title,domain:supporting,kind:supporting,ssl:fact,backup:fact">
  <sf-view-table slot="content" aria-label="Сайты"></sf-view-table>
</sf-view>
```

`layout-switch` рисуется только там, где у таблицы есть панель. Выбор
«Список / Таблица» хранится у человека под `preferences-key`; первая отрисовка
сразу рисует заготовку выбранного вида. `view.save` кладёт его в
`settings.layout` рядом с фильтрами и колонками, а `view.open` возвращает.

## Действия и виды

- Поиск, фильтры, сортировка и окно меняют один `query.change`.
- `view.open` переключает вид и затем запрашивает его записи.
- `view.save` пишет личный вид. В порте 1.1.0 необязательный `level` у каждого
  вида равен `package`, `shared` или `personal`. `package` служит исходным
  уровнем, а не целью записи браузера.
- `view.save_shared` с `target: "shared"` требует отдельной возможности
  `shared-saved-views` и права на запись общего вида.
- `settings.save_personal` и `settings.save_shared` передают ревизию слоя;
  конфликт не стирает текущий ввод.
- Действия записи берутся только из `record.actions`. Для изменения
  передаётся ревизия записи; пакет выбранных записей передаёт все ревизии.
  Действие под фильтром требует подтверждённого `total` и применённых фильтров.
- Массовое действие над выбранными записями (`sf-pagination-apply` из панели
  пагинации, прежнее имя `sf-action-apply`) всегда идёт в `bulk.apply_selected`, даже если выбрана одна
  запись, и может иметь свой id (`bulk_delete`), которого нет в `actions`
  записи: право на пакет проверяет хост. Вид только проверяет, что каждая
  выбранная запись есть в текущей выдаче, и прикладывает её ревизию;
  отсутствующая запись отклоняется на месте. Действие строки
  (`sf-table-action-intent`) по-прежнему должно быть в `actions` записи и
  идёт в `record.mutate` или `record.open`.

## Выбор строк и полоса действий (с версии 1.29.0)

Пока в таблице отмечены строки, под списком стоит полоса групповых действий
SIMAI Framework `sf-bulk-actions` (решение C295; пара ui-b654460cad2a и новее):
«Выбрано N», действия кнопками (до трёх, остальные и удаление — в «⋯»),
«Выбрать все N», если хост умеет действие под фильтром, и крестик. На
телефоне полоса в одну строку: одна кнопка-значок и «⋯». Полоса прилипает к
низу окна, пока список длиннее экрана.

```html
<sf-view collection="orders">
  <sf-view-table slot="content"></sf-view-table>
  <sf-pagination slot="pagination" actions="archive:В архив|publish:Опубликовать|delete:Удалить"></sf-pagination>
</sf-view>
<script>
  // или так, со значками для кнопок полосы:
  view.bulkActions = [
    {id: 'archive', label: 'В архив', icon: 'archive'},
    {id: 'publish', label: 'Опубликовать', icon: 'public'},
    {id: 'delete', label: 'Удалить', icon: 'delete'},
  ];
</script>
```

С версии 1.46.0 тот же список можно записать атрибутом самого вида — JSON,
как у свойства (так его может напечатать сервер, например в замке разметки):

```html
<sf-view collection="orders" bulk-actions='[{"id":"archive","label":"В архив","icon":"archive"},{"id":"delete","label":"Удалить"}]'>
  <sf-view-table slot="content"></sf-view-table>
</sf-view>
```

Атрибут читается при подключении и при каждом изменении; свойство, заданное
позже, действует, пока атрибут не изменится снова. Значение, которое не
является списком JSON, не берётся: вид говорит об этом в консоли. Атрибут
убран — его действия уходят.

Что приходит хосту — те же намерения порта, что и раньше:

| Человек делает | Хост получает |
|:---|:---|
| нажал действие при отмеченных строках | `bulk.apply_selected` {`action_id`, `record_ids`, `revisions`} |
| «Выбрать все N», затем действие | `bulk.apply_under_filter` {`action_id`, `filters`, `confirmed_total`} (оценку «~N» вид сначала уточняет через `query.count`) |
| крестик или Escape в списке или в полосе | ничего: вид снимает отметки сам |

Ответ хоста вид показывает в самой полосе:

- `applied` — «Готово 2 из 2» для экранного диктора, полоса уходит;
- `refused`, `conflict` или `unavailable` — «Готово 0 из 2 · 2 не удалось»,
  «Подробнее» (список строк с причиной: слова хоста, а для строк из
  `conflicts` — «Данные успели изменить…») и «Повторить для 2»; строки
  остаются отмеченными. Такой отказ не дублируется уведомлением в углу.

События вида не меняются: `sf-view-answer` по-прежнему несёт каждый ответ,
`sf-data-view-deleted` — после применённого удаления. Слова и действия — те же
настройки строки страниц (`actions`, `selected-label`, `actions-region-label`)
или `bulkActions`; значок действия берётся из `bulkActions`. Опасное действие
(`delete`, `remove`, `destroy`, `trash`) — последнее в «⋯», красное; вопрос
перед ним задаёт хост (`confirm_required`), как и раньше.

Подтверждение может спросить причину (порт 1.17.0, `data.confirm.reason`
`{offered, required, max_length, hint}`; решение владельца C460). Тогда это
окно вопроса C39: `sf-modal size="question"` с `sf-confirm appearance="window"`
(красное для `delete`, `remove`, `destroy`, `trash`), слова хоста — на
плашке, под ними поле `sf-input-textarea` «Причина изменения» с подсказкой
хоста (иначе «Попадёт в историю записи»), счётчиком от 80 % предела (500,
если хост не назвал) и отметкой обязательности; фокус — на «Отмена». Пустое
обязательное поле и слишком длинная причина держат окно с ошибкой под полем,
ничего не отправлено. Нажатие держит окно в ожидании (поле только для
чтения), пока хост не ответит; действие повторяется с `confirm` и `reason`
(без пробелов по краям, только непустая). Принято — окно закрывается. Отказ
`reason_required`, `reason_invalid` или `approval_reason_invalid` оставляет
то же окно: написанное сохранено, слова хоста — под полем. Новый
`confirm_required` спрашивает в том же окне с новыми словами хоста.
Подтверждение без причины — прежнее окно вида.

На паре без `sf-bulk-actions` остаётся прежняя полоса: список действий,
«Применить», «Для всех» и крестик.

## Шапка списка (с версии 1.17.0)

`head="list"` включает шапку списка по решениям C297, C299, C300 и C301; без
атрибута вид рисует панель таблицы, как раньше. `heading` даёт название
списка (иначе `aria-label`).

- Строка заголовка (с версии 1.25.0, C393, C394): только название; число
  записей — внизу, у страниц (C388).
- Строка действий: значок представления (`view_quilt`, первым; подсказка и
  имя «Представление: <имя>», точка `badge-dot` при несохранённых
  изменениях, цвет `--sf-primary` при открытом не основном представлении,
  `aria-expanded` и вид нажатой кнопки, пока зона открыта; значок контурный в
  обоих состояниях), «Фильтр», поля фильтра
  (кнопка поля и крестик, цвет при условии, число значений; условие словами
  — только в подсказке и окне), «Очистить», кнопки сохранения фильтра
  (с 1.45.0, решение C440: у выбранного и изменённого набора «Сохранить» —
  пишет в этот набор — и «Сбросить изменения»; без набора, но с условиями —
  «Сохранить фильтр», имя спрашивается под кнопкой и предлагается по
  условиям; во вкладке «Сохранённые» последний пункт «+ Сохранить текущий как
  новый», без условий он недоступен; смена набора поверх несохранённых
  условий показывает строку «Несохранённые условия убраны · Вернуть»; окно
  стоит под своей кнопкой, кнопка нажата, открыто одно окно), поиск до 20rem, «Создать»
  (единственная залитая кнопка; другие пункты — в её меню) и «⋯» (поля
  записи, права, экспорт — только при правах из `describe().permissions`).
  Шестерёнки в таблице нет. У строки два состояния (с 1.31.0): всё в одну
  строку, пока «Фильтр», поля фильтра, поиск в 20rem, «Создать» и «⋯»
  помещаются; иначе две строки — сверху поиск во всю ширину с «Создать» и
  «⋯» в конце, под ним «Фильтр» и поля. Третьего состояния (поиск один в
  конце второй строки) нет. Заголовок списка — ступень заголовка, в
  компактной плотности он не уменьшается (решение C44).
- Зона «Представление» (с версии 1.25.0, вариант Д): под строкой действий в
  своей рамке (`--sf-outline-variant`, `--sf-radius--surface`) — имя
  открытого представления с меню по уровням (системные, для всех, мои),
  способ показа (`sf-segmented`, только способы из `describe().layouts`),
  «Поля» (у таблицы окно колонок, до 1.45.0 кнопка «Колонки»; у доски,
  карточек и календаря окно полей записи с поиском, с 1.45.0 поля карточки
  не строки «Вид»), «Вид» и, когда представление изменено, «Сохранить»
  и рядом отдельная кнопка «Сбросить изменения» (с 1.45.0, решение C440,
  VL-105): «Сохранить» сохраняет сразу, без меню — общее представление для
  всех при `shared_settings` и возможности хоста `shared-saved-views`,
  иначе (системное, общее без права или без этой возможности) — как своё
  при `saved-views`; без них «Сохранить» нет (с 1.45.1), а изменение в
  «Вид» и «Поля» сразу становится своим. Новое представление —
  пункт «+» в списке представлений («Для всех» в нём тоже только при
  `shared-saved-views`). Изменение в «Вид» видно сразу и ждёт
  «Сохранить»; «Сбросить изменения» возвращает сохранённое и ничего не
  пишет (VL-115). Открыта зона или нет —
  хранится за человеком под `preferences-key` (`SF.Preferences`, как размер
  страницы). Вид значка — `appearance="toggle"` SIMAI Framework, где он есть
  в паре; иначе тот же вид своими правилами.
- Поиск и фильтры складываются (И), значения одного поля — ИЛИ. Поиск в
  сохранённый фильтр не попадает.
- Телефон (уже 600px своей ширины: карточка, открытая рядом, отнимает свою; с 1.31.0, как у таблицы): в строке действий значок представления, «Фильтр»,
  поиск, «+» и «⋯»; в зоне имя представления, значок способа показа и
  «Вид»; поля фильтра —
  одна строка с прокруткой; каждое окно — нижняя панель `sf-drawer`. На
  компьютере окна — `sf-popover`.
- Хост отвечает `describe()` на порте (`fields`, `layouts`, `permissions`)
  и отдаёт в данных `saved_filters`, `view_config`, `locked`.
- Намерения: `filter.save`, `filter.update`, `filter.rename`, `filter.share`,
  `filter.default`, `filter.delete`; `settings.save {layer, view, type, patch,
  base_revision}` (личное — сразу, общее — только при `shared_settings`);
  `view.create_record {item}`. Состояние шапки —
  `query`: `filters_chosen`, `filters`, `saved_filter`, `search`, `view`.
- «⋯ → Настройки полей записи» (право `permissions.record_fields`, C301)
  открывает первую запись списка в карточке сразу в режиме настройки
  (`openRecordSettings()`, C311 (1)): одна раскладка карточки на сущность
  для таблицы, доски, карточек, календаря и страницы записи (C311 (3)).
  Отдельной панели полей и запроса `entity.fields.save` больше нет (с версии
  1.20.0). Без карточки рядом со списком страница слышит `settings-open`
  `{id: "record-fields"}`.
- Меню заголовка колонки под шапкой (с версии 1.19.0): сортировка, «Закрепить»,
  «Скрыть колонку», «Все колонки…» и ширина, как у таблицы без шапки (C296);
  «Все колонки…» открывает окно колонок, как шестерёнка (с 1.35.0, C406).
  Страница открывает «Вид» сама через `openCustomize()`.
- События: `sf-view-display-change` (отменяемое) и `sf-view-settings-open`.
- Окончательная форма данных придёт с `view-config/1`; до неё шапка не
  закрепляет формат.

## Канбан (с версии 1.17.0)

В интерфейсе этот способ показа называется «Канбан» (с версии 1.31.1;
раньше — «Доска»); в коде он по-прежнему `board`.

`layout="board"` (слово Larena `kanban` читается так же) рисует
`sf-view-board`; неизвестный способ показа один раз предупреждает и рисует
таблицу. Запрос доски один (C304): `window {lanes, per_lane, totals}`, и хост
отвечает первыми карточками каждой колонки вместе с итогами всех колонок —
числом и суммами денег, которые названы в настройках доски
(`view_config.layouts.board.totals`). Второго запроса за суммами нет (с версии
1.19.0); `totals` в окне называет известные виду итоги, а в первом запросе,
пока настроек доски вид ещё не знает, — только `count`: хост отдаёт итоги по
своим настройкам.

Страница, которая поставила свою `sf-view-table` и написала
`layout="board"`, получает доску: таблица ждёт вне слотов и возвращается с
«Таблицей»; вид один раз пишет об этом в консоль.

## Смена способа показа (с версии 1.18.0)

«Таблица» и «Канбан» в шапке списка меняют способ показа сразу, без
перезагрузки: `switchLayout(kind)` ставит один способ вместо другого —
таблицу, доску, карточки или календарь, — спрашивает хоста один раз запросом
нового способа (у доски — окно колонок `window {lanes, per_lane}`, у
календаря — окно дней, у карточек — своя страница `per_page`, 24 по
умолчанию) и до ответа рисует то, что уже известно. Отмеченные записи и
открытая рядом карточка остаются при каждом переходе. Запись, которая была
первой на экране, на экране и остаётся (с 1.32.0, LV2-8): новый способ
открывается на той своей странице, где она есть, со своим размером страницы —
со второй страницы таблицы («21–40 из 48») карточки открываются на
«1–24 из 48», а обратно таблица — снова на «21–40»: эта запись держится при переходах туда и обратно, пока человек не перелистнёт страницу или не изменит запрос. Номер страницы и записи на
экране всегда совпадают. Таблица, которую
поставила сама страница (со своими полями фильтра и пунктами «Создать»), на
время другого способа убирается из слотов и возвращается с «Таблицей». Тот же
обмен делает атрибут `layout`, записанный после отрисовки.
`canDrawLayout(kind)` отвечает, может ли страница нарисовать этот способ:
элемент определён или его правило известно загрузчику. Способа, которого нет
на странице, в переключателе шапки нет совсем (не серая кнопка).

Поле фильтра в шапке открывает окно фильтра SIMAI Framework
(`SF.fieldRenderers.filterWindow`), если оно есть в подключённой версии;
иначе — собственное окно шапки. Пока условие задано, кнопка поля выделена,
число выбранных значений видно на ней только когда оно больше нуля, а само
условие словами — в подсказке.
Сохранённый вид, сохранённый доской, открывается доской.

## Карточка рядом со списком (с версии 1.17.0)

`record-card="<id>"` называет панель `sf-view-properties` на странице.
Запись, открытая из таблицы, списка или доски (`sf-view-open`, если его не
отменили), открывается в этой карточке рядом со списком: с 64rem — колонкой
без затемнения (вид помечает себя `data-sf-drawer-dock-host`, если страница
ничего не пометила), строка отмечена текущей. Alt+↓ / Alt+↑ в карточке идут
по порядку вида (`recordBeside(id, direction)`; у доски — по колонкам слева
направо), из списка — так же, пока карточка открыта (с версии 1.19.0).
Закрытие (× или Escape) закрывает карточку — вид ставит ей `open="false"` — и
возвращает фокус строке; открытая запись видна в таблице заливкой primary
12 % (в тёмной теме 24 %). Без `record-card` вид, как раньше, передаёт хосту
`record.open`. Когда хост закрывает свою панель записи (событие
`sf-view-properties-close`, × или Escape) и фокус падает на страницу, вид
возвращает его строке записи (с версии 1.26.0); если хост сам поставил фокус
куда-то, вид его не трогает.

Таблица внутри вида знает число записей под фильтром (с версии 1.19.0): вид
пишет ей `total` и `row-offset`, у сетки `aria-rowcount` — число записей и
строка заголовка, у строк второй и дальше страниц `aria-rowindex` — их место в
списке.

## Port 1.5.0: a write answered with its record, and a view that remembers its fields

Port 1.16.0 (from sf-view 1.26.0; simai/ui-source feat/view-port-levels, rides
group build 15) is accepted beside 1.0.0..1.15.0; the contract the view declares as
current stays 1.15.0 until the pinned pair carries 1.16.0. Two things, both additive:

- **Levels of saved views.** `saved_views[].level` is `system`, `shared` or
  `personal`; the list head's views menu groups them so. `package`, the 1.15.0 name
  of `system`, is read as `system` until 2027-01-01. A system view is never written:
  its change is saved as a new view.
- **The person's layer.** A host that announces `personal-preferences` (a signed-in
  person) sends `data.preferences` `{revision, page_size?, view_zone?, view?}` with
  its first answer. The view takes the page size from it (asking once more if the
  first query had another one) and opens or closes the view zone by it; a change of
  the page size or of the zone raises `preferences.save` with only the changed
  fields against the layer's revision, and goes once more against the
  `current_revision` of a conflict. Without the capability (a guest, any earlier
  port) both stay in the browser (SF.Preferences under `preferences-key`), as before.
  The browser keeps a copy either way for the first paint.
- **The view opened last** (from sf-view 1.27.0). `data.preferences.view` names the
  saved view the person opened last. On the layer's first answer the view opens it
  by itself, as the views menu does, unless the list already shows it (also over a
  view the page names in its first query), and that query carries the layer's page
  size. Opening another view raises `preferences.save {view}`, so the next visit
  opens it.
- **The view opened last, without a layer** (from sf-view 1.48.0; owner 2026-12-04).
  A host that keeps no layer of the person (a guest, a port before 1.16.0) changes
  nothing: a list with `preferences-key` keeps the view opened last under that key,
  in the field `lastView`, beside the sort and the page size (SF.Preferences: this
  browser, and the person's own store where the host plugs one in with
  `SF.Preferences.useHost`), and opens it again when the connected port first answers
  the host's `saved_views`. The field `view` under the same key is the table's own
  look (density, lines) and is not touched. So it is kept per list (two lists on a
  page, two keys). **Where the host keeps no store of its own, the last view is kept
  per browser, not per person: two people who share one browser profile share it.**
  A host store, when there is one (the person's layer, or `SF.Preferences.useHost`,
  as Larena has), wins: with a layer the layer is read and the browser's copy is not
  (owner decision C464). Four rules hold for both:
  - a view the host no longer lists (deleted, no longer permitted) is not opened and
    nothing is said, the default view shows; a view the host still lists but refuses
    to open (or whose opening fails) ends the same way: the list stays on the view
    it showed, named as such, no notice, and the view is no longer kept (the
    browser's field is dropped, the layer gets `preferences.save {view: null}`), so
    the next load does not try it again;
  - the person's last view wins over a view the page names itself (the printed
    query, the declared port's first query, a query asked before the first answer),
    as since 1.27.0 (owner decision C464); only a view the list already shows is not
    opened again;
  - without a printed first answer the first paint ends on the kept view, never on
    the default one for a frame;
  - a page that prints its first answer draws it at once, and the kept view opens
    when the port connects and answers, whether its answer is the printed one or
    not: one visible switch, from the printed view to the kept one. A page that
    knows the person's last view avoids it by printing that view (its rows, and
    `first-answer.query.view.id`): the list already shows it and nothing is opened.
    A layer printed inside the first answer is read (the view zone) but nothing is
    asked by it before the port is there.

  No `preferences-key`, nothing is kept.

Port [1.5.0](../../core/contracts/ports/simai.dataview-port/1.5.0/port.json) adds two things, both additive. The 24 cases
of the [1.4.0 kit](../../core/contracts/ports/simai.dataview-port/1.4.0/kit/manifest.json) are byte for byte the first 24
of the [1.5.0 kit](../../core/contracts/ports/simai.dataview-port/1.5.0/kit/manifest.json), so a host that passed 1.4.0
has two cases to run.

**A write may answer with the record it changed.** An `applied` answer to
`record.mutate` that carries `records` and nothing else — no `echo`, no `total`,
no `columns` — is a patch of exactly those rows:

```js
async raise(intent, payload) {
  if (intent === 'record.mutate') {
    const record = await this.publish(payload.record_ids[0]);
    return {answer: 'applied', data: {records: [record]}};  // one row is rewritten
  }
}
```

The view writes those rows and leaves the page, the scroll and the selection as
they are. A host that answers with nothing still has the page read again, which
is what every host did before this version. A record the page does not hold
cannot be patched into it, so the view falls back to a query.

The page can do the same itself, whatever port version the host declares:

```js
view.updateRecord('17', {status: 'published', revision: 'r2'});
```

**A saved view carries the filter fields it was showing.** `view.save` sends
`settings.filter_fields` — the keys of the filter fields, in order — and the
host stores `settings` as it is given. When that view is opened, the component
puts those fields back from `saved_views[].settings.filter_fields`.

With the list head (`head="list"`, from 1.26.0) the view's fields are the head's
filter fields: opening a view puts its `settings.filter_fields` on the head row
(with the field of every condition it sets) whether or not the host echoes
`filters_chosen`, and the default view's fields are on the row from the first
answer. A view that keeps none starts with the fields its conditions name, never
the fields the person had on the view they left. Adding or removing a field of a
view that keeps its fields (a system or shared one; a personal view saves at
once) marks it changed («Изменено»), as a changed condition does.

## Nothing found, and what went wrong

An empty result is shown by the table, in its own body. The view announces it to
a screen reader through its status region, which has no box of its own, so a
search that finds nothing moves nothing on the page.

A refusal, a conflict or an unreachable host is a notice over the top of the
card — an `sf-alert` the view puts in its own `notice` slot — which shifts
nothing. Its text is a sentence: a host that sends `message` is quoted as it is,
a reason the component knows is translated, and the reason code itself goes on a
second line for whoever reads codes. `notify(text, {kind, code})` shows one, and
`notify("")` takes it away; the next good answer clears it too.

A list the host refused or could not give says the host's own sentence when the
answer to `query.change` carries a non-empty `message`: it is the title of the
table's empty state (no access) or error state (could not load) and the line the
status region announces, drawn as text, never markup. An `unavailable` list with
a message raises no error notice — the state already says why, e.g. «Список
готовится…» while a large storage's list is built. Without a message the view
keeps its own words («Данные временно недоступны») and the notice.

A refused list is «no access» only when it was refused for access: the reason is
missing, `forbidden`, `access_denied`, `scope_denied`, or a host's own name ending
in `_access_denied` or `_scope_denied`. Then the rows go, and so do the toolbar,
the selection and «Создать». Any other reason is about the query — `query_invalid`
for a search longer than the host takes, a filter it does not allow: the list
shows the error state with the host's `message` as text, or «Запрос не выполнен»
without one, and the toolbar, the search the person typed and the filters stay,
so the query can be corrected in place. No notice is raised over it.

## Port 1.2.0: the column that leads a record

Port [1.2.0](../../core/contracts/ports/simai.dataview-port/1.2.0/port.json) adds one optional column property, `role`,
whose only value is `title`. It marks the column that leads the record. The view
pins that column beside the box and the row menu while the rows scroll
sideways, and a reader names a row by it.

The step is additive: the twenty cases of the [1.2.0
kit](../../core/contracts/ports/simai.dataview-port/1.2.0/kit/manifest.json) are the nineteen of 1.1.0, byte for byte,
plus one case for the role, so a host that passed 1.1.0 has only the new case to
run. `sf-view` still accepts a host declaring 1.0.0 or 1.1.0; such a host
simply never sends the role, and then only the box and the row menu are pinned.
At most one column carries it — a second one is a host defect, and the view pins
the first it finds.

Pinning does not replace the person's own column settings: a column pinned by
hand through `sticky` keeps working exactly as before, independently of the role.

Порт [1.1.0](../../core/contracts/ports/simai.dataview-port/1.1.0/port.json) и его [kit](../../core/contracts/ports/simai.dataview-port/1.1.0/kit/manifest.json)
содержат точные требования. В 1.1.0 сохранены байты всех 18 исходных случаев
1.0.0; добавлен отдельный случай для разрешения общей записи. [Манифест
компонента](smart.manifest.json) объявляет точный хеш порта и пару версий.
`smart.view-table` остаётся прежним ID таблицы; новый композит имеет ID
`smart.view` и тег `sf-view`.

## Former tag

Until 2027-01-01 the former tag `sf-data-view` is a dated alias of `sf-view`
(rename plan R2, 2026-11-03): markup with the old tag upgrades as this element,
the Loader forwards the former rule name `cl-data-view` to `cl-view`, and each
use is noted once in `SF.deprecations`. Write the new tag in new markup.

Every event keeps its former name beside the new one, with the same detail:
`sf-data-view-open`, `sf-data-view-deleted`, `sf-data-view-answer`, `sf-data-view-state`, `sf-data-view-tree`, `sf-data-view-files-drop`, `sf-data-view-saved-view-intent`, `sf-data-view-list-open`.

A page asks the view to save a shared saved view with `save` on the view
itself (vocabulary 1.1.5 §9, sf-view 1.12.0):

```js
view.dispatchEvent(new CustomEvent('sf-view-save', {detail: {kind: 'view', key: 'team', label: 'Команда'}}));
```

The view raises `view.save_shared`; a detail of another `kind` is left alone.
The former name `sf-view-saved-view-intent` (and `sf-data-view-saved-view-intent`)
is still heard until 2027-01-01, its detail read as a view, and each use is
noted in `SF.deprecations`. The new name sent without `kind` is read as a view
too and is not noted.

The public CSS variables (`--sf-data-view-*`) and the class names keep the former name.
