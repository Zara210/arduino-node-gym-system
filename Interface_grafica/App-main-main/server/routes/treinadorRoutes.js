const express = require('express');
const router = express.Router();
const treinadorController = require('../controllers/treinadorControllers');

router.get('/treinador', treinadorController.homepage);
router.get('/treinadores/add', treinadorController.addTreinador);
router.post('/treinadores/add', treinadorController.postTreinador);
router.get('/treinadores/view/:id?', treinadorController.view);
router.get('/treinadores/edit/:id?', treinadorController.edit);
router.put('/treinadores/edit/:id', treinadorController.editPost);
router.delete('/treinadores/edit/:id?', treinadorController.delete);
router.post('/search/treinador', treinadorController.search);

module.exports = router;
