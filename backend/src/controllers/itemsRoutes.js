const express = require('express');
const { createItem, listItems, updateItem } = require('../controllers/itemsController');

const router = express.Router();

router.post('/', createItem);
router.get('/', listItems);
router.patch('/:id', updateItem);

module.exports = router;