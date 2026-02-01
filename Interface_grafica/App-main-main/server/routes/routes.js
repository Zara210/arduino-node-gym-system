const connectDB = require('../config/db');
const express = require('express');
const router = express.Router();
const socioRoutes = require('./socioRoutes');
const treinadorRoutes = require('./treinadorRoutes');
const registrosRoutes = require('./registrosRoutes');
const modalidadeRoutes = require('./modalidadeRoutes');
const dia_treinoRoutes = require('./dia_treinoRoutes');
const calendarioRoutes = require('./calendarioRoutes');


// Incluindo as rotas específicas
router.use(socioRoutes);
router.use(treinadorRoutes);
router.use(registrosRoutes);
router.use(modalidadeRoutes);
router.use(dia_treinoRoutes);
router.use(calendarioRoutes); 

// Middleware de log
router.use((req, res, next) => {
    console.log('Parâmetros da Rota:', req.params);
    next();
});

module.exports = router;
