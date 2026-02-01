const express = require('express');
const router = express.Router();
const socioController = require('../controllers/socioControllers');

router.get('/socio', socioController.homepage);
router.get('/socios/add', socioController.addSocio);
router.post('/socios/add', socioController.postSocio);
router.get('/socios/view/:id?', socioController.view);
router.get('/socios/edit/:id?', socioController.edit);
router.put('/socios/edit/:id', socioController.editPost);
router.delete('/socios/edit/:id?', socioController.deleteSocio);
router.post('/search/socio', socioController.searchSocio);
router.post('/socios/updatePaymentStatus', socioController.updatePaymentStatus);

module.exports = router;
