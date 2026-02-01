const connectDB = require('../config/db');
// Buscar as modalidades e suas categorias
const ModalidadesCategorias = async () => {
    const connection = await connectDB();
    const [modalidadesRows] = await connection.query('SELECT * FROM modalidade');
    
    const modalidades = [];
    
    // Para cada modalidade, procra suas categorias correspondentes
    for (const row of modalidadesRows) {
        const [categoriasRows] = await connection.query('SELECT DISTINCT categoria FROM modalidade WHERE id_modalidade = ?', [row.id_modalidade]);
        const categorias = categoriasRows.map(categoriaRow => categoriaRow.categoria);
        
        modalidades.push({
            id_modalidade: row.id_modalidade,
            nome_modalidade: row.nome_modalidade,
            categorias: categorias
        });
    }
    
    await connection.end();

    return modalidades;
};

// Função para renderizar a página do calendário
exports.homepageCalendar = async (req, res) => {
    try {

        const modalidades = await ModalidadesCategorias();
        const modalidade_categoria = modalidades.map(modalidade => {
            return modalidade.categorias.map(categoria => `${modalidade.nome_modalidade} - ${categoria}`);
        }).flat();


        const locals = {
            title: 'Academia',
            description: 'Página para exibir o Calendário',
            showSearchBar: false,
            modalidade_categoria: modalidade_categoria
        };

        res.render('calendar', locals);
    } catch (error) {
        console.error('Erro ao buscar modalidades e categorias:', error);
        res.status(500).json({ message: 'Erro ao buscar modalidades e categorias.' });
    }
};
// Função para recuperar os dias de treino da base de dados
exports.treinos = async (req, res) => {
    try {
        // Buscar as modalidades e categorias
        const modalidades = await ModalidadesCategorias();

        const connection = await connectDB();
        const [rows] = await connection.query(`
        SELECT treino.*, modalidade.nome_modalidade, modalidade.categoria, modalidade.cor, DATE(calendario.db_data) as db_data
        FROM treino
        INNER JOIN calendario ON treino.id_calendario = calendario.id_calendario
        INNER JOIN modalidade ON treino.id_modalidade = modalidade.id_modalidade        
        `);

        console.log(rows)
        await connection.end();
        
        // Formatar os dados dos eventos
        const events = rows.map(row => ({
            id: row.id_treino,
            title: `${row.nome_modalidade} - ${row.categoria}`, 
            start: new Date(row.db_data).toISOString().slice(0, 10) + 'T' + row.hora_inicio,
            end: new Date(row.db_data).toISOString().slice(0, 10) + 'T' + row.hora_fim,
            color: row.cor || '#6e9fe9',
            modalidade_categoria: `${row.nome_modalidade} - ${row.categoria}` 
        }));
         // Exibir os eventos na console
         console.log(events);

        // Retornar os eventos formatados
        res.json(events);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: error.message });
    }
};



exports.atualizarEvento = async (req, res) => {
    const { idTreino, modalidade, categoria, horaInicio, horaTermino } = req.body;

    console.log('Dados do dia controller:', idTreino, modalidade, categoria, horaInicio, horaTermino);
    try {
        console.log('Iniciando atualização do evento...'); // Verifica se a função está sendo chamada corretamente

        const connection = await connectDB();

        // Obter o ID da modalidade
        const [modalidadeRow] = await connection.query(`
            SELECT id_modalidade
            FROM modalidade
            WHERE nome_modalidade = ? AND categoria = ?
        `, [modalidade, categoria]);

        if (!modalidadeRow || modalidadeRow.length === 0) {
            throw new Error('Modalidade não encontrada.');
        }

        const modalidadeId = modalidadeRow[0].id_modalidade;

        // Atualiza o evento na tabela de treino
        const [result] = await connection.query(`
            UPDATE treino
            SET id_modalidade = ?, hora_inicio = ?, hora_fim = ?
            WHERE id_treino = ?
        `, [modalidadeId, horaInicio, horaTermino, idTreino]);

        await connection.end();

        console.log('Resultado da atualização:', result); // Verifica o resultado da consulta

        res.redirect('/calendar');

    } catch (error) {
        console.error('Erro ao atualizar o evento:', error); 
        res.status(500).send('Erro ao atualizar o evento na base de dados.');
    }
};

exports.atualizarPosicaoEvento = async (req, res) => {
    const { idTreino, novaDataInicio } = req.body;

    try {
        console.log('Iniciando atualização do evento...');

        const connection = await connectDB();

        // Atualiza o evento na tabela de treino com a nova data
        const [result] = await connection.query(`
            UPDATE treino
            INNER JOIN calendario ON treino.id_calendario = calendario.id_calendario
            SET treino.id_calendario = (SELECT id_calendario FROM calendario WHERE db_data = ?)
            WHERE treino.id_treino = ?
        `, [novaDataInicio, idTreino]);

        await connection.end();

        console.log('Resultado da atualização:', result);

        res.redirect('/calendar');

    } catch (error) {
        console.error('Erro ao atualizar o evento:', error);
        res.status(500).send('Erro ao atualizar o evento na base de dados.');
    }
};
// Função para adicionar um novo treino
exports.addNovoTreino = async (req, res) => {
    const { modalidade_categoria, horaInicio, horaTermino, dataSelecionada } = req.body;

    console.log('Dados recebidos:', modalidade_categoria, horaInicio, horaTermino, dataSelecionada);

    try {
        const connection = await connectDB();

        // Obter o ID do calendário correspondente à data selecionada
        const [calendarioRow] = await connection.query(`
            SELECT id_calendario
            FROM calendario
            WHERE db_data = ?
        `, [dataSelecionada]);

        if (!calendarioRow || calendarioRow.length === 0) {
            throw new Error('Calendário não encontrado para a data selecionada.');
        }

        const id_calendario = calendarioRow[0].id_calendario;

        const [modalidade, categoria] = modalidade_categoria.split(' - ');

        // Obter o ID da modalidade
        const [modalidadeRow] = await connection.query(`
            SELECT id_modalidade
            FROM modalidade
            WHERE nome_modalidade = ? AND categoria = ?
        `, [modalidade, categoria]);

        if (!modalidadeRow || modalidadeRow.length === 0) {
            throw new Error('Modalidade não encontrada.');
        }

        const modalidadeId = modalidadeRow[0].id_modalidade;

        // Insere o novo treino na tabela de treino
        await connection.query(`
            INSERT INTO treino (id_calendario, id_modalidade, hora_inicio, hora_fim)
            VALUES (?, ?, ?, ?)
        `, [id_calendario, modalidadeId, horaInicio, horaTermino]);

        await connection.end();

        res.redirect('/calendar');
    } catch (error) {
        console.error('Erro ao adicionar novo treino:', error);
        res.status(500).json({ message: error.message });
    }
};



exports.eliminarTreino= async (req, res) => {
    const { idTreino } = req.body;

    try {
        console.log('Iniciando exclusão do evento...');

        const connection = await connectDB();

        // Exclui o evento da tabela de treino
        const [result] = await connection.query(`
            DELETE FROM treino
            WHERE id_treino = ?
        `, [idTreino]);

        await connection.end();

        console.log('Resultado da exclusão:', result);

        res.json({ message: 'Evento excluído com sucesso!' });

    } catch (error) {
        console.error('Erro ao excluir o evento:', error);
        res.status(500).json({ message: 'Erro ao excluir o evento na base de dados.' });
    }
};

