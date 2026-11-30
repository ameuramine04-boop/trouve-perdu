const prisma = require('../prisma');

const ALLOWED_TYPES = ['perdu', 'trouve'];
const ALLOWED_CATEGORIES = ['electronique', 'document', 'vetement', 'cle', 'autre'];
const CREATE_ALLOWED_FIELDS = ['title', 'description', 'type', 'category', 'location', 'eventDate'];

function isText(value, min, max) {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  return trimmed.length >= min && trimmed.length <= max;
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

module.exports = {
  createItem,
  isText,
  isValidPastDate,
  ALLOWED_TYPES,
  ALLOWED_CATEGORIES,
};