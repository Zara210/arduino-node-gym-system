const express = require('express');
const router = express.Router();
const calendarioController = require('../controllers/calendarioController');


router.get('/calendar', calendarioController.homepageCalendar);

// Rota para recuperar os eventos
router.get('/treinos', calendarioController.treinos);

// Rota para atualizar o evento na base de dados
router.post('/atualizarTreino', calendarioController.atualizarEvento);
router.post('/atualizarPosicaoTreino', calendarioController.atualizarPosicaoEvento);
router.post('/eliminarTreino', calendarioController.eliminarTreino);
router.post('/addTreino', calendarioController.addNovoTreino);
module.exports = router;
