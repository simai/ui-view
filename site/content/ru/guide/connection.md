---
description: Как подключить SIMAI View одной строкой, из npm или из своей копии; версии, совместимость с SIMAI Framework и лицензия.
profile: article
---

# Подключение

Страница подключает SIMAI Framework и называет наборы, которые использует.
Loader сам находит набор, загружает его правила и подгружает только те
компоненты, которые есть на странице.

## Одна строка

<!-- release:cdn -->
```html
<script src="https://cdn.jsdelivr.net/npm/@simai-studio/ui@5.20261204.638/distr/core/js/core.min.js" data-sf-sets="view"></script>
```
<!-- /release:cdn -->

Атрибут `data-sf-sets` перечисляет наборы через пробел. Конкретную версию
набора задают через `@`: `data-sf-sets="view@<версия>"`. Без версии Loader
выбирает по общему индексу совместимости самый новый выпуск набора, который
подходит к подключённому Core.

Набор опубликован в npm как `@simai-studio/view`; Loader берёт его с
jsDelivr.

<!-- release:compat -->
Версия 1.31.0 (выпуск `view-cfc054a18020`) собрана над выпуском SIMAI Framework `ui-1528362d8563` (npm `@simai-studio/ui@5.20261204.638`) и работает с `core.runtime` 1.69.0 или новее.
<!-- /release:compat -->

Ссылка на выпуск закрепляет Core и набор вместе:

<!-- release:cdn-pinned -->
```html
<script src="https://cdn.jsdelivr.net/npm/@simai-studio/ui@5.20261204.638/distr/core/js/core.min.js" data-sf-sets="view@1.31.0"></script>
```
<!-- /release:cdn-pinned -->

## Из своей копии

Если страница раздаёт сборку набора сама — со своего сервера или из своей
сборки сайта, — она указывает адрес до запуска Core:

<!-- release:boot -->
```html
<script>
  window.SF_BOOT_CONFIG = {
    packages: {
      view: {base: '/assets/ui-view/smart', version: '1.31.0'}
    }
  };
</script>
<script src="/assets/ui/distr/core/js/core.min.js"></script>
```
<!-- /release:boot -->

`base` — папка `smart/` сборки набора: в ней лежат `rule.js` и папки
компонентов. Этот сайт подключает набор именно так, из своей сборки.

## Компоненты на странице

После подключения компоненты набора пишут обычной разметкой:

```html
<sf-view-table aria-label="Договоры"></sf-view-table>
```

Данные передают методами компонента (`setColumns`, `setRows`) или через порт
приложения (`setHostPort`) — см. [Основные понятия](../concepts/) и
страницы [компонентов](/ru/components/).

## Из npm

Набор опубликован в npm как `@simai-studio/view`. Пакет нужен, когда
страница раздаёт файлы со своего сервера или собирает их своей сборкой:

<!-- release:npm -->
```bash
npm install @simai-studio/view@1.31.0 @simai-studio/ui@5.20261204.638
```
<!-- /release:npm -->

Готовая сборка набора лежит в `node_modules/@simai-studio/view/dist/`:
паспорт `set.json` и папка `smart/` с `rule.js` и папками компонентов.
Скопируйте `dist/smart/` к себе и укажите её в `SF_BOOT_CONFIG`, как в
разделе [Из своей копии](#из-своей-копии).

## Версии и совместимость

Версия набора — версия его npm-пакета. Каждый выпуск собран и проверен
ровно над одним выпуском SIMAI Framework и называет наименьший Core, с
которым работает.

<!-- release:versions -->
| Набор | Выпуск | Собран над SIMAI Framework | Нужен Core |
|:---|:---|:---|:---|
| 1.31.0 | `view-cfc054a18020` | `ui-1528362d8563` | `core.runtime` 1.69.0 или новее |
| 1.30.1 | `view-e75569bc3251` | `ui-1528362d8563` | `core.runtime` 1.69.0 или новее |
| 1.30.0 | `view-569f5f6306b0` | `ui-1528362d8563` | `core.runtime` 1.69.0 или новее |
| 1.29.1 | `view-24e6695ce876` | `ui-1528362d8563` | `core.runtime` 1.69.0 или новее |
| 1.29.0 | `view-d0581b49e665` | `ui-1528362d8563` | `core.runtime` 1.69.0 или новее |
| 1.28.4 | `view-09476f4276ec` | `ui-1528362d8563` | `core.runtime` 1.69.0 или новее |
| 1.28.3 | `view-6bbc07a96dd2` | `ui-1528362d8563` | `core.runtime` 1.69.0 или новее |
| 1.28.2 | `view-56b41129e943` | `ui-1528362d8563` | `core.runtime` 1.69.0 или новее |
| 1.28.1 | `view-48b890fab0ed` | `ui-1528362d8563` | `core.runtime` 1.69.0 или новее |
| 1.28.0 | `view-bd27b4d12d83` | `ui-1528362d8563` | `core.runtime` 1.69.0 или новее |
| 1.27.1 | `view-63bb9e2a06d7` | `ui-1528362d8563` | `core.runtime` 1.69.0 или новее |
| 1.27.0 | `view-5440809a1c9b` | `ui-1528362d8563` | `core.runtime` 1.69.0 или новее |
| 1.26.1 | `view-85115f400a4d` | `ui-1528362d8563` | `core.runtime` 1.69.0 или новее |
| 1.26.0 | `view-7b688d356069` | `ui-1528362d8563` | `core.runtime` 1.69.0 или новее |
| 1.25.0 | `view-ace1f218e26f` | `ui-1528362d8563` | `core.runtime` 1.69.0 или новее |
| 1.24.3 | `view-db9c184e9e9b` | `ui-1528362d8563` | `core.runtime` 1.69.0 или новее |
| 1.24.2 | `view-38fab65a0621` | `ui-1528362d8563` | `core.runtime` 1.69.0 или новее |
| 1.24.1 | `view-ed6b98b9ab82` | `ui-1528362d8563` | `core.runtime` 1.69.0 или новее |
| 1.24.0 | `view-c47fed16ce1d` | `ui-1528362d8563` | `core.runtime` 1.69.0 или новее |
| 1.23.1 | `view-c8310078fd6b` | `ui-22467e65a6a9` | `core.runtime` 1.69.0 или новее |
| 1.23.0 | `view-63928f9bf333` | `ui-a2bff293ba2a` | `core.runtime` 1.69.0 или новее |
| 1.22.0 | `view-36bd018f8a1a` | `ui-a2bff293ba2a` | `core.runtime` 1.69.0 или новее |
| 1.21.0 | `view-b3726e054f88` | `ui-23a7f858ed53` | `core.runtime` 1.69.0 или новее |
| 1.20.2 | `view-a33b643d6497` | `ui-da57c86bfa12` | `core.runtime` 1.69.0 или новее |
| 1.20.1 | `view-576ff3348e33` | `ui-4f5678e8c0ed` | `core.runtime` 1.69.0 или новее |
| 1.20.0 | `view-7ea7e90364f7` | `ui-73df5d1b4d4c` | `core.runtime` 1.69.0 или новее |
| 1.19.1 | `view-4bbad6d3dc5a` | `ui-73df5d1b4d4c` | `core.runtime` 1.69.0 или новее |
| 1.19.0 | `view-f5d10cd517d2` | `ui-3963bfe39302` | `core.runtime` 1.68.0 или новее |
| 1.18.0 | `view-390e92b1d643` | `ui-b4f79e1c58b7` | `core.runtime` 1.67.0 или новее |
| 1.17.0 | `view-974a2524bd40` | `ui-b4f79e1c58b7` | `core.runtime` 1.67.0 или новее |
| 1.11.0 | `view-2cc3a6afbc95` | `ui-b654460cad2a` | `core.runtime` 1.51.0 или новее |
| 1.10.1 | `view-3dc9ad31d0f4` | `ui-b654460cad2a` | `core.runtime` 1.51.0 или новее |
| 1.10.0 | `view-705a90193256` | `ui-b654460cad2a` | `core.runtime` 1.51.0 или новее |
| 1.9.0 | `view-acd69c85b6aa` | `ui-dc9fc39aeb26` | `core.runtime` 1.51.0 или новее |
| 1.8.3 | `view-0bd7d7284c5a` | `ui-141822273efe` | `core.runtime` 1.51.0 или новее |
| 1.8.2 | `view-054588ce236c` | `ui-141822273efe` | `core.runtime` 1.51.0 или новее |
| 1.8.1 | `view-69a213f6773f` | `ui-141822273efe` | `core.runtime` 1.51.0 или новее |
| 1.8.0 | `view-80e24b1bd7cc` | `ui-141822273efe` | `core.runtime` 1.51.0 или новее |
| 1.7.1 | `view-9eff67bbf11f` | `ui-7fb26d395af2` | `core.runtime` 1.51.0 или новее |
| 1.7.0 | `view-0e589597e2d9` | `ui-2bd5a3ab478a` | `core.runtime` 1.51.0 или новее |
| 1.6.0 | `view-23ed2acf30d7` | `ui-a0370c0c99fb` | `core.runtime` 1.43.0 или новее |
| 1.5.1 | `view-aea031ba718b` | `ui-b4a77681f0a7` | `core.runtime` 1.43.0 или новее |
| 1.5.0 | `view-99763f547560` | `ui-cb287da78ab1` | `core.runtime` 1.43.0 или новее |
| 1.4.0 | `view-99c8dd1585fd` | `ui-0c23f6a0af12` | `core.runtime` 1.25.0 или новее |
| 1.3.0 | `view-cd0d82aeb756` | `ui-1e5ec795a1ce` | `core.runtime` 1.25.0 или новее |
| 1.2.0 | `view-f529c2354b0d` | `ui-1e5ec795a1ce` | `core.runtime` 1.25.0 или новее |
| 1.1.0 | `view-4d7070623fe1` | `ui-62b1d9b6dc8d` | `core.runtime` 1.25.0 или новее |
| 1.0.0 | `view-9c963d217188` | `ui-62b1d9b6dc8d` | `core.runtime` 1.25.0 или новее |
<!-- /release:versions -->

Строка без версии (`data-sf-sets="view"`) берёт самый новый выпуск набора,
который подходит к подключённому Core. Для рабочего сайта закрепите версию
(`data-sf-sets="view@<версия>"`): обновление станет вашим решением, а не
случайностью. Как переходить на новую версию — в разделе
[Обновление версий](../upgrading/).

Наборы не зависят друг от друга: SIMAI View не требует других наборов.

## Лицензия

SIMAI View распространяется по лицензии SIMAI Pro, общей для платных
наборов:

- бесплатно для малого бизнеса — PolyForm Small Business 1.0.0;
- бесплатно для некоммерческого использования — PolyForm Noncommercial 1.0.0;
- остальным — коммерческая лицензия SIMAI по запросу.

Автор и правообладатель — Рим Забаров. Сам SIMAI Framework распространяется
по лицензии Apache-2.0.

## Прежние теги

До 2027-01-01 работают прежние теги: `sf-data-view` (теперь `sf-view`),
`sf-table` (теперь `sf-view-table`) и `sf-property-view` (теперь
`sf-view-properties`). Каждое их использование отмечается в
`SF.deprecations`. Подробнее — в разделе [Обновление версий](../upgrading/).

## См. также

- [Быстрый старт](../quick-start/)
- [Компоненты](/ru/components/)
