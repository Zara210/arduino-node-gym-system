require('dotenv').config();

// Importa o módulo Express e express-ejs-layouts
const express = require('express');
const expressLayout = require('express-ejs-layouts');
const methodOverride = require('method-override');
const session = require('express-session');
const flash = require('connect-flash');
const connectDB = require('./server/config/db');

const app = express();

const port = process.env.PORT || 3000;

connectDB();

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(methodOverride('_method'));
app.use(express.static('public'));

// Configuração do middleware session
app.use(
    session({
        secret:'secret',
        resave: false,
        saveUninitialized: true,
    })
);

// Configuração do middleware flash
app.use(flash({ sessionKeyName: 'flashMessage' }));

// Configura o uso de layouts EJS
app.use(expressLayout);
app.set('layout', './layouts/main');
app.set('view engine', 'ejs');

// Configuração de rotas
app.use('/', require('./server/routes/routes'));

// Rota 404
app.get('*', (req, res) => {
   res.status(404).render('404'); 
});

app.listen(port, () => {
    console.log('App na porta ', port);
});

// Adiciona logs de depuração para capturar erros não tratados
process.on('uncaughtException', (error) => {
    console.error('Uncaught Exception:', error);
    process.exit(1); 
});

process.on('unhandledRejection', (reason, promise) => {
    console.error('Unhandled Rejection at:', promise, 'reason:', reason);
    process.exit(1); 
});
