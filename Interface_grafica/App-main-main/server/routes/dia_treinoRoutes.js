const express = require('express');
const router = express.Router();
const dia_treinoControllers = require('../controllers/dia_treinoControllers');

router.get('/dia_treino', dia_treinoControllers.homepage);
router.post('/dia_treino', dia_treinoControllers.postDia_treino);
router.post('/eliminar_dia_treino', dia_treinoControllers.deleteTreino);

module.exports = router;
