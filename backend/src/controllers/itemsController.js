const prisma = require('../prisma');

const ALLOWED_TYPES = ['perdu', 'trouve'];
const ALLOWED_CATEGORIES = ['electronique', 'document', 'vetement', 'cle', 'autre'];
const ALLOWED_STATUSES = ['actif', 'restitue'];
const CREATE_ALLOWED_FIELDS = ['title', 'description', 'type', 'category', 'location', 'eventDate'];
const UPDATE_ALLOWED_FIELDS = ['title', 'description', 'category', 'location', 'eventDate'];
const LIST_ALLOWED_QUERIES = ['type', 'category', 'status', 'search'];

function isText(value, min, max) {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  return trimmed.length >= min && trimmed.length <= max;
}

function parseItemId(rawId) {
  if (typeof rawId !== 'string' || !/^[1-9]\d*$/.test(rawId)) {
    return null;
  }
  const parsed = Number(rawId);
  if (!Number.isSafeInteger(parsed)) {
    return null;
  }
  return parsed;
}

function getTodayLocalString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function isValidPastDate(value) {
  if (typeof value !== 'string') return false;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

  const [yearStr, monthStr, dayStr] = value.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);

  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    Number.isNaN(date.getTime()) ||
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return false;
  }

  return value <= getTodayLocalString();
}

async function createItem(req, res, next) {
  try {
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      return res.status(400).json({ message: 'Corps de requête invalide' });
    }

    const keys = Object.keys(req.body);
    const unknownOrForbidden = keys.filter((key) => !CREATE_ALLOWED_FIELDS.includes(key));
    if (unknownOrForbidden.length > 0) {
      return res.status(400).json({
        message: `Champs non autorisés : ${unknownOrForbidden.join(', ')}`,
      });
    }

    const { title, description, type, category, location, eventDate } = req.body;

    if (!isText(title, 3, 100)) {
      return res.status(400).json({
        message: 'Le titre est obligatoire et doit contenir entre 3 et 100 caractères',
      });
    }

    if (!isText(description, 10, 500)) {
      return res.status(400).json({
        message: 'La description est obligatoire et doit contenir entre 10 et 500 caractères',
      });
    }

    if (typeof type !== 'string' || !ALLOWED_TYPES.includes(type)) {
      return res.status(400).json({
        message: 'Le type doit être "perdu" ou "trouve"',
      });
    }

    if (typeof category !== 'string' || !ALLOWED_CATEGORIES.includes(category)) {
      return res.status(400).json({
        message: 'La catégorie doit être electronique, document, vetement, cle ou autre',
      });
    }

    if (!isText(location, 3, 100)) {
      return res.status(400).json({
        message: 'Le lieu est obligatoire et doit contenir entre 3 et 100 caractères',
      });
    }

    if (!isValidPastDate(eventDate)) {
      return res.status(400).json({
        message: 'La date de l\'événement doit être valide (YYYY-MM-DD) et non future',
      });
    }

    const created = await prisma.item.create({
      data: {
        title: title.trim(),
        description: description.trim(),
        type,
        category,
        location: location.trim(),
        eventDate,
        status: 'actif',
        returnedAt: null,
      },
    });

    return res.status(201).json(created);
  } catch (err) {
    return next(err);
  }
}

async function listItems(req, res, next) {
  try {
    const queryKeys = Object.keys(req.query);
    const unknownQueries = queryKeys.filter((key) => !LIST_ALLOWED_QUERIES.includes(key));
    if (unknownQueries.length > 0) {
      return res.status(400).json({
        message: `Filtres non autorisés : ${unknownQueries.join(', ')}`,
      });
    }

    const { type, category, status, search } = req.query;
    const where = {};

    if (type !== undefined && type !== '') {
      if (typeof type !== 'string' || !ALLOWED_TYPES.includes(type)) {
        return res.status(400).json({ message: 'Filtre type invalide' });
      }
      where.type = type;
    }

    if (category !== undefined && category !== '') {
      if (typeof category !== 'string' || !ALLOWED_CATEGORIES.includes(category)) {
        return res.status(400).json({ message: 'Filtre category invalide' });
      }
      where.category = category;
    }

    if (status !== undefined && status !== '') {
      if (typeof status !== 'string' || !ALLOWED_STATUSES.includes(status)) {
        return res.status(400).json({ message: 'Filtre status invalide' });
      }
      where.status = status;
    }

    if (search !== undefined && search !== '') {
      if (typeof search !== 'string') {
        return res.status(400).json({ message: 'Paramètre search invalide' });
      }
      const trimmedSearch = search.trim();
      if (trimmedSearch.length > 0) {
        where.title = {
          contains: trimmedSearch,
        };
      }
    }

    const items = await prisma.item.findMany({
      where,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });

    return res.status(200).json(items);
  } catch (err) {
    return next(err);
  }
}

async function updateItem(req, res, next) {
  try {
    const itemId = parseItemId(req.params.id);
    if (itemId === null) {
      return res.status(400).json({ message: 'Identifiant invalide' });
    }

    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      return res.status(400).json({ message: 'Corps de requête invalide' });
    }

    const keys = Object.keys(req.body);
    if (keys.length === 0) {
      return res.status(400).json({ message: 'Aucune donnée à modifier' });
    }

    const forbidden = keys.filter((key) => !UPDATE_ALLOWED_FIELDS.includes(key));
    if (forbidden.length > 0) {
      return res.status(400).json({
        message: `Champs non modifiables : ${forbidden.join(', ')}`,
      });
    }

    const item = await prisma.item.findUnique({
      where: { id: itemId },
    });

    if (!item) {
      return res.status(404).json({ message: 'Annonce introuvable' });
    }

    if (item.status !== 'actif') {
      return res.status(409).json({ message: 'Annonce déjà restituée' });
    }

    const data = {};

    if (Object.prototype.hasOwnProperty.call(req.body, 'title')) {
      if (!isText(req.body.title, 3, 100)) {
        return res.status(400).json({
          message: 'Le titre doit contenir entre 3 et 100 caractères',
        });
      }
      data.title = req.body.title.trim();
    }

    if (Object.prototype.hasOwnProperty.call(req.body, 'description')) {
      if (!isText(req.body.description, 10, 500)) {
        return res.status(400).json({
          message: 'La description doit contenir entre 10 et 500 caractères',
        });
      }
      data.description = req.body.description.trim();
    }

    if (Object.prototype.hasOwnProperty.call(req.body, 'category')) {
      if (typeof req.body.category !== 'string' || !ALLOWED_CATEGORIES.includes(req.body.category)) {
        return res.status(400).json({
          message: 'La catégorie doit être electronique, document, vetement, cle ou autre',
        });
      }
      data.category = req.body.category;
    }

    if (Object.prototype.hasOwnProperty.call(req.body, 'location')) {
      if (!isText(req.body.location, 3, 100)) {
        return res.status(400).json({
          message: 'Le lieu doit contenir entre 3 et 100 caractères',
        });
      }
      data.location = req.body.location.trim();
    }

    if (Object.prototype.hasOwnProperty.call(req.body, 'eventDate')) {
      if (!isValidPastDate(req.body.eventDate)) {
        return res.status(400).json({
          message: 'La date de l\'événement doit être valide (YYYY-MM-DD) et non future',
        });
      }
      data.eventDate = req.body.eventDate;
    }

    const updated = await prisma.item.update({
      where: { id: itemId },
      data,
    });

    return res.status(200).json(updated);
  } catch (err) {
    return next(err);
  }
}

async function returnItem(req, res, next) {
  try {
    const itemId = parseItemId(req.params.id);
    if (itemId === null) {
      return res.status(400).json({ message: 'Identifiant invalide' });
    }

    if (req.body && typeof req.body === 'object' && Object.keys(req.body).length > 0) {
      return res.status(400).json({ message: 'Aucun champ attendu pour la restitution' });
    }

    const item = await prisma.item.findUnique({
      where: { id: itemId },
    });

    if (!item) {
      return res.status(404).json({ message: 'Annonce introuvable' });
    }

    if (item.status === 'restitue') {
      return res.status(409).json({ message: 'Objet déjà restitué' });
    }

    const updated = await prisma.item.update({
      where: { id: itemId },
      data: {
        status: 'restitue',
        returnedAt: new Date(),
      },
    });

    return res.status(200).json(updated);
  } catch (err) {
    return next(err);
  }
}

async function deleteItem(req, res, next) {
  try {
    const itemId = parseItemId(req.params.id);
    if (itemId === null) {
      return res.status(400).json({ message: 'Identifiant invalide' });
    }

    const item = await prisma.item.findUnique({
      where: { id: itemId },
    });

    if (!item) {
      return res.status(404).json({ message: 'Annonce introuvable' });
    }

    if (item.status === 'actif') {
      return res.status(409).json({ message: 'Restituez l\'objet avant de supprimer l\'annonce' });
    }

    await prisma.item.delete({
      where: { id: itemId },
    });

    return res.status(204).send();
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  createItem,
  listItems,
  updateItem,
  returnItem,
  deleteItem,
  parseItemId,
  isText,
  isValidPastDate,
  ALLOWED_TYPES,
  ALLOWED_CATEGORIES,
  ALLOWED_STATUSES,
};