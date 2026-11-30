const express = require('express');
const {
  createItem,
  listItems,
  updateItem,
  returnItem,
  deleteItem,
} = require('../controllers/itemsController');

const router = express.Router();

router.post('/', createItem);
router.get('/', listItems);
router.patch('/:id', updateItem);
router.patch('/:id/return', returnItem);
router.delete('/:id', deleteItem);

module.exports = router;
