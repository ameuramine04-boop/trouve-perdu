const api = axios.create({
  baseURL: 'http://localhost:3000/api',
});

const CATEGORY_LABELS = {
  electronique: 'Électronique',
  document: 'Document',
  vetement: 'Vêtement',
  cle: 'Clé',
  autre: 'Autre',
};

const TYPE_LABELS = {
  perdu: 'Perdu',
  trouve: 'Trouvé',
};

const STATUS_LABELS = {
  actif: 'Actif',
  restitue: 'Restitué',
};

const form = document.getElementById('item-form');
const formTitle = document.getElementById('form-title');
const itemIdInput = document.getElementById('item-id');
const titleInput = document.getElementById('title');
const descriptionInput = document.getElementById('description');
const typeInput = document.getElementById('type');
const categoryInput = document.getElementById('category');
const locationInput = document.getElementById('location');
const eventDateInput = document.getElementById('eventDate');
const submitBtn = document.getElementById('submit-btn');
const cancelEditBtn = document.getElementById('cancel-edit-btn');
const feedbackBox = document.getElementById('feedback');

const filterSearch = document.getElementById('filter-search');
const filterType = document.getElementById('filter-type');
const filterCategory = document.getElementById('filter-category');
const filterStatus = document.getElementById('filter-status');
const resetFiltersBtn = document.getElementById('reset-filters-btn');

const itemsCount = document.getElementById('items-count');
const itemsList = document.getElementById('items-list');

function getErrorMessage(error) {
  return error.response?.data?.message || 'Une erreur est survenue lors de la communication avec le serveur.';
}

function showFeedback(message, isError = false) {
  feedbackBox.textContent = message;
  feedbackBox.className = `feedback ${isError ? 'error' : 'success'}`;
}

function clearFeedback() {
  feedbackBox.textContent = '';
  feedbackBox.className = 'feedback hidden';
}

function getCurrentFilters() {
  const params = {};
  if (filterSearch.value.trim()) params.search = filterSearch.value.trim();
  if (filterType.value) params.type = filterType.value;
  if (filterCategory.value) params.category = filterCategory.value;
  if (filterStatus.value) params.status = filterStatus.value;
  return params;
}

function resetForm() {
  form.reset();
  itemIdInput.value = '';
  typeInput.disabled = false;
  formTitle.textContent = 'Publier une annonce';
  submitBtn.textContent = 'Publier';
  cancelEditBtn.classList.add('hidden');
}

function startEdit(item) {
  clearFeedback();
  const id = item._id ?? item.id;
  itemIdInput.value = id;
  titleInput.value = item.title;
  descriptionInput.value = item.description;
  typeInput.value = item.type;
  typeInput.disabled = true;
  categoryInput.value = item.category;
  locationInput.value = item.location;
  eventDateInput.value = item.eventDate;

  formTitle.textContent = 'Modifier une annonce';
  submitBtn.textContent = 'Enregistrer';
  cancelEditBtn.classList.remove('hidden');
  form.scrollIntoView({ behavior: 'smooth' });
}

function formatDate(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return date.toLocaleDateString('fr-FR');
}

function renderItems(items) {
  itemsList.innerHTML = '';
  itemsCount.textContent = `${items.length} annonce${items.length > 1 ? 's' : ''} trouvée${items.length > 1 ? 's' : ''}`;

  if (items.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'empty-state';
    empty.textContent = 'Aucune annonce ne correspond aux critères sélectionnés.';
    itemsList.appendChild(empty);
    return;
  }

  items.forEach((item) => {
    const id = item._id ?? item.id;
    const isReturned = item.status === 'restitue';

    const card = document.createElement('article');
    card.className = `item-card ${isReturned ? 'restitue' : ''}`;

    const header = document.createElement('div');
    header.className = 'item-header';

    const titleEl = document.createElement('h3');
    titleEl.className = 'item-title';
    titleEl.textContent = item.title;

    const badges = document.createElement('div');
    badges.className = 'badges';

    const typeBadge = document.createElement('span');
    typeBadge.className = `badge badge-${item.type}`;
    typeBadge.textContent = TYPE_LABELS[item.type] || item.type;

    const catBadge = document.createElement('span');
    catBadge.className = 'badge badge-category';
    catBadge.textContent = CATEGORY_LABELS[item.category] || item.category;

    const statusBadge = document.createElement('span');
    statusBadge.className = `badge badge-${item.status}`;
    statusBadge.textContent = STATUS_LABELS[item.status] || item.status;

    badges.append(typeBadge, catBadge, statusBadge);
    header.append(titleEl, badges);

    const descEl = document.createElement('p');
    descEl.className = 'item-description';
    descEl.textContent = item.description;

    const metaEl = document.createElement('div');
    metaEl.className = 'item-meta';
    let metaText = `Lieu : ${item.location} • Date de l'événement : ${item.eventDate}`;
    if (isReturned && item.returnedAt) {
      metaText += ` • Restitué le : ${formatDate(item.returnedAt)}`;
    }
    metaEl.textContent = metaText;

    const actionsEl = document.createElement('div');
    actionsEl.className = 'item-actions';

    if (!isReturned) {
      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'btn btn-secondary';
      editBtn.textContent = 'Modifier';
      editBtn.addEventListener('click', () => startEdit(item));

      const returnBtn = document.createElement('button');
      returnBtn.type = 'button';
      returnBtn.className = 'btn btn-success';
      returnBtn.textContent = 'Déclarer restitué';
      returnBtn.addEventListener('click', () => handleReturn(id));

      actionsEl.append(editBtn, returnBtn);
    } else {
      const deleteBtn = document.createElement('button');
      deleteBtn.type = 'button';
      deleteBtn.className = 'btn btn-danger';
      deleteBtn.textContent = 'Supprimer';
      deleteBtn.addEventListener('click', () => handleDelete(id));

      actionsEl.append(deleteBtn);
    }

    card.append(header, descEl, metaEl, actionsEl);
    itemsList.appendChild(card);
  });
}

async function loadItems() {
  try {
    const response = await api.get('/items', { params: getCurrentFilters() });
    renderItems(response.data);
  } catch (error) {
    showFeedback(getErrorMessage(error), true);
  }
}

async function handleFormSubmit(event) {
  event.preventDefault();
  clearFeedback();

  const editId = itemIdInput.value;

  try {
    if (editId) {
      const payload = {
        title: titleInput.value,
        description: descriptionInput.value,
        category: categoryInput.value,
        location: locationInput.value,
        eventDate: eventDateInput.value,
      };
      await api.patch(`/items/${editId}`, payload);
      showFeedback('Annonce modifiée avec succès.');
    } else {
      const payload = {
        title: titleInput.value,
        description: descriptionInput.value,
        type: typeInput.value,
        category: categoryInput.value,
        location: locationInput.value,
        eventDate: eventDateInput.value,
      };
      await api.post('/items', payload);
      showFeedback('Annonce publiée avec succès.');
    }

    resetForm();
    await loadItems();
  } catch (error) {
    showFeedback(getErrorMessage(error), true);
  }
}

async function handleReturn(id) {
  clearFeedback();
  try {
    await api.patch(`/items/${id}/return`);
    if (itemIdInput.value === String(id)) {
      resetForm();
    }
    showFeedback('Objet déclaré comme restitué.');
    await loadItems();
  } catch (error) {
    showFeedback(getErrorMessage(error), true);
  }
}

async function handleDelete(id) {
  const confirmed = window.confirm('Confirmez-vous la suppression définitive de cette annonce restituée ?');
  if (!confirmed) return;

  clearFeedback();
  try {
    await api.delete(`/items/${id}`);
    showFeedback('Annonce supprimée.');
    await loadItems();
  } catch (error) {
    showFeedback(getErrorMessage(error), true);
  }
}

form.addEventListener('submit', handleFormSubmit);
cancelEditBtn.addEventListener('click', () => {
  clearFeedback();
  resetForm();
});

filterSearch.addEventListener('input', loadItems);
filterType.addEventListener('change', loadItems);
filterCategory.addEventListener('change', loadItems);
filterStatus.addEventListener('change', loadItems);

resetFiltersBtn.addEventListener('click', () => {
  filterSearch.value = '';
  filterType.value = '';
  filterCategory.value = '';
  filterStatus.value = '';
  loadItems();
});

loadItems();