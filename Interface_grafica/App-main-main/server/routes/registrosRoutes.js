const express = require('express');
const router = express.Router();
const registrosController = require('../controllers/registrosControllers');

router.get('/registros', registrosController.showRegistrosPage);
router.post('/registros', registrosController.filterRegistrosByDate);
router.post('/search/registros', registrosController.searchRegistros);

module.exports = router;
 