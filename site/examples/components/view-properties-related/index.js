// A card whose second section is one related list. The record (record.load)
// names the group with kind: 'related' and carries no rows for it: the card
// puts an sf-view into the group, and that list asks the page for a port of
// its own (sf-host-port-request with context.owner 'property-view'). The page
// answers it with the list port it already has for the collection.
const client = {
  record_id: 'client-k12',
  collection: 'crm.clients',
  revision: 7,
  label: 'ООО «Северный ветер»',
  sections: [
    {
      key: 'main',
      label: 'Общее',
      groups: [
        {
          key: 'company',
          label: 'Компания',
          columns: 2,
          fields: [
            {key: 'name', label: 'Название', propertyType: 'string', value: 'ООО «Северный ветер»', width: 'half'},
            {key: 'city', label: 'Город', propertyType: 'string', value: 'Мурманск', width: 'half'},
          ],
        },
      ],
    },
    {
      key: 'sites',
      label: 'Сайты клиента',
      groups: [
        {key: 'sites', label: 'Сайты клиента', kind: 'related', rowCap: 3},
      ],
    },
  ],
};

const sites = [
  {id: 's1', revision: '1', address: 'severny-veter.example', kind: 'Основной сайт', actions: []},
  {id: 's2', revision: '1', address: 'shop.severny-veter.example', kind: 'Магазин', actions: []},
  {id: 's3', revision: '1', address: 'partners.severny-veter.example', kind: 'Кабинет партнёра', actions: []},
  {id: 's4', revision: '1', address: 'docs.severny-veter.example', kind: 'Документация', actions: []},
  {id: 's5', revision: '1', address: 'promo.severny-veter.example', kind: 'Промо-страница', actions: []},
];

const log = document.querySelector('[data-log]');
const say = (text) => { if (log) log.textContent = text; };
// The list asks for its rows again after every answer it applied, list.open
// included. The line about the rows is said once, so the line about list.open
// stays on the page after «Показать все».
let rowsAsked = false;

// The list inside the group asks for its port. context says who asks: the
// composite (owner), the record the card shows and the key of the group.
document.addEventListener('sf-host-port-request', (event) => {
  const {component, context} = event.detail ?? {};
  if (context?.owner !== 'property-view' || context.group !== 'sites') return;
  component.setHostPort({
    version: '1.6.0',
    capabilities: [],
    async raise(intent, payload) {
      if (intent === 'list.open') {
        say(`Приложение получило list.open: открыть все сайты записи ${context.record}.`);
        return {answer: 'applied'};
      }
      if (intent !== 'query.change') return {answer: 'applied'};
      if (!rowsAsked) {
        rowsAsked = true;
        say(`Список спросил строки: owner ${context.owner}, record ${context.record}, group ${context.group}.`);
      }
      return {answer: 'applied', sequence: payload.sequence, data: {
        records: sites,
        total: sites.length,
        columns: [
          {key: 'address', label: 'Адрес', role: 'title'},
          {key: 'kind', label: 'Назначение'},
        ],
        echo: {search: '', filters: {}, sort: [], page: 1, per_page: 10},
      }};
    },
  });
});

const initializeClientSitesCard = async () => {
  await customElements.whenDefined('sf-view-properties');
  const card = document.querySelector('#client-sites-card');
  if (!card || card.dataset.exampleReady === 'true') return;
  card.dataset.exampleReady = 'true';
  card.setHostPort({
    version: '1.7.0',
    capabilities: [],
    async raise(intent) {
      if (intent === 'record.load') return {answer: 'applied', record: JSON.parse(JSON.stringify(client))};
      return {answer: 'unavailable', reason: 'unknown-intent'};
    },
  });
};

initializeClientSitesCard();
