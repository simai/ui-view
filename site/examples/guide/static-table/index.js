// A sample table: sf-view-table standing alone, without sf-view and without a
// port. The page hands it columns and rows; the rows carry no «view» action,
// so the title is plain text and no row opens a record. The columns are
// written as the table reads them (propertyType), not as a port sends them.
const initializeStaticTable = async () => {
  const root = document.querySelector('[data-static-table-demo]');
  if (!root || root.dataset.exampleReady === 'true') return;
  await customElements.whenDefined('sf-view-table');
  root.dataset.exampleReady = 'true';
  const table = root.querySelector('#static-table');
  table.setColumns([
    {key: 'title', label: 'Заказ', role: 'title'},
    {key: 'client', label: 'Клиент', propertyType: 'string'},
    {key: 'status', label: 'Состояние', propertyType: 'choice', options: [
      {value: 'new', label: 'Новый', status: 'info'},
      {value: 'paid', label: 'Оплачен', status: 'success'},
      {value: 'late', label: 'Просрочен', status: 'error'},
    ]},
    {key: 'sum', label: 'Сумма', propertyType: 'money'},
    {key: 'date', label: 'Дата', propertyType: 'date'},
  ]);
  table.setRows([
    {id: 's1', title: 'Заказ № 1001', client: 'ООО «Ромашка»', status: 'paid', sum: 9800, date: '2026-12-01'},
    {id: 's2', title: 'Заказ № 1002', client: 'ИП Иванов', status: 'new', sum: 15400, date: '2026-12-03'},
    {id: 's3', title: 'Заказ № 1003', client: 'ООО «Север»', status: 'late', sum: 2350, date: '2026-11-28'},
    {id: 's4', title: 'Заказ № 1004', client: 'АО «Восток»', status: 'paid', sum: 120000, date: '2026-12-05'},
  ]);
};

initializeStaticTable();
