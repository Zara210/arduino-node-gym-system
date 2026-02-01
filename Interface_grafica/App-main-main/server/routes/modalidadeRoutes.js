const express = require('express');
const router = express.Router();
const modalidadeController = require('../controllers/modalidadeControllers');

router.get('/modalidade', modalidadeController.homepage);
router.get('/modalidades/add', modalidadeController.addModalidade);
router.post('/modalidades/add', modalidadeController.postModalidade);
router.get('/modalidades/view/:id?', modalidadeController.view);
router.get('/modalidades/edit/:id?', modalidadeController.edit);
router.put('/modalidades/edit/:id?', modalidadeController.editPost);
router.delete('/modalidades/edit/:id?', modalidadeController.deleteModalidade);
router.post('/search/modalidade', modalidadeController.searchModalidade);


module.exports = router;
