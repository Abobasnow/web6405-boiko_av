'use strict';

const SPECIES_API_URL = 'http://localhost:8000/species';
const REFRESH_INTERVAL_MS = 5 * 60 * 1000;

const tbody = document.getElementById('species-tbody');
const statusEl = document.getElementById('species-status');
const refreshBtn = document.getElementById('species-refresh');

function setStatus(text, type) {
  statusEl.textContent = text;
  statusEl.className = type ? `species-status species-status--${type}` : 'species-status';
}

function renderMessageRow(text, isError) {
  tbody.innerHTML = '';
  const tr = document.createElement('tr');
  tr.className = 'species-table__row';

  const td = document.createElement('td');
  td.colSpan = 4;
  td.className = isError
    ? 'species-table__cell species-table__cell--status species-table__cell--error'
    : 'species-table__cell species-table__cell--status';
  td.textContent = text;

  tr.append(td);
  tbody.append(tr);
}

function renderSpecies(list) {
  if (list.length === 0) {
    renderMessageRow('Список видов пуст.', false);
    return;
  }

  const fragment = document.createDocumentFragment();

  list.forEach((item) => {
    const tr = document.createElement('tr');
    tr.className = 'species-table__row';

    const cells = [
      { text: item.name, align: 'align-left' },
      { text: item.size, align: 'align-center' },
      { text: item.region, align: 'align-center' },
      { text: item.difficulty, align: 'align-right' },
    ];

    cells.forEach((cell) => {
      const td = document.createElement('td');
      td.className = `species-table__cell ${cell.align}`;
      td.textContent = cell.text;
      tr.append(td);
    });

    fragment.append(tr);
  });

  tbody.innerHTML = '';
  tbody.append(fragment);
}

async function loadSpecies() {
  refreshBtn.disabled = true;
  setStatus('Загрузка данных с сервера...', '');

  try {
    const response = await fetch(SPECIES_API_URL);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const result = await response.json();
    renderSpecies(result.data);

    const time = new Date().toLocaleTimeString('ru-RU');
    setStatus(`Обновлено в ${time} (автообновление каждые 5 мин.)`, 'success');
  } catch (error) {
    console.error('Ошибка при загрузке видов:', error);
    setStatus(`Ошибка загрузки: ${error.message}. Проверьте запуск mock-json-server.`, 'error');

    if (tbody.querySelectorAll('td').length <= 1) {
      renderMessageRow('Не удалось загрузить данные с сервера.', true);
    }
  } finally {
    refreshBtn.disabled = false;
  }
}

document.addEventListener('DOMContentLoaded', () => {
  if (!tbody) return;

  refreshBtn.addEventListener('click', loadSpecies);
  loadSpecies();
  setInterval(loadSpecies, REFRESH_INTERVAL_MS);
});