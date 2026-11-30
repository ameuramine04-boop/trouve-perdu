const express = require('express');
const { createItem, listItems } = require('../controllers/itemsController');

const router = express.Router();

router.post('/', createItem);
router.get('/', listItems);

module.exports = router;