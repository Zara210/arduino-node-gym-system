const connectDB = require('../config/db');
const ITEMS_PER_PAGE = 12;

// Função para formatar a data de nascimento para o formato adequado para exibição em um campo de entrada de data
function formatDateForDisplay(dateString) {
  const dob = new Date(dateString);
  const formattedDOB = dob.toISOString().split('T')[0];
  return formattedDOB;
}

function getOrderByClause(sortField, sortOrder) {
  const orderDirection = sortOrder === 'desc' ? 'DESC' : 'ASC';
  switch (sortField) {
    case 'primeiro_nome':
        return `ORDER BY primeiro_nome ${orderDirection}`;
    case 'ultimo_nome':
        return `ORDER BY ultimo_nome ${orderDirection}`;
    case 'codigo_postal':
        return `ORDER BY codigo_postal ${orderDirection}`;
    case 'data_nascimento':
        return `ORDER BY data_nascimento ${orderDirection}`;
    case 'idade':
        return `ORDER BY idade ${orderDirection}`;
    case 'numero_telemovel':
        return `ORDER BY n_telemovel ${orderDirection}`;
    default:
      return `ORDER BY primeiro_nome ${orderDirection}`; 
  }
}

exports.homepage = async (req, res) => {
  const locals = {
    title: "Academia",
    description: 'Página para exibir os treinadores',
    searchAction: '/search/treinador',
    showSearchBar: true
  };
  const message = req.flash('info');

  try {
    const page = parseInt(req.query.page) || 1;

    const sortField = req.query.sort || '';
    const sortOrder = req.query.order || 'asc'; 
    const orderByClause = getOrderByClause(sortField, sortOrder); 

    const connection = await connectDB();
    const [treinadores] = await connection.query(`
    SELECT treinador.*, COUNT(treinador_modalidade.id_modalidade) AS numero_modalidades
    FROM treinador
    LEFT JOIN treinador_modalidade ON treinador.id_treinador = treinador_modalidade.id_treinador
    GROUP BY treinador.id_treinador
    ${orderByClause}
  `);
    await connection.end();

    const totalCount = treinadores.length;
    const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE);

    const offset = (page - 1) * ITEMS_PER_PAGE;
    const paginatedTreinadores = treinadores.slice(offset, offset + ITEMS_PER_PAGE);

    // Formatando a data de nascimento para cada treinador usando formatDateForDisplay
    const formattedTreinadores = paginatedTreinadores.map(treinador => {
      const modalidadesArray = treinador.modalidades ? treinador.modalidades.split(',') : [];
      return {
        ...treinador,
        data_nascimento: formatDateForDisplay(treinador.data_nascimento),
        modalidades: modalidadesArray
      };
    });

    res.render('treinador', { locals, treinadores: formattedTreinadores, currentPage: page, totalPages, message, sortField, sortOrder });
  } catch (error) {
    console.error(error);
    res.status(500).send('Internal Server Error' + error.message);
  }
};


//Adcionar/Criar Treinador
exports.addTreinador = async (req, res) => {
  try {
    const connection = await connectDB();
    const [modalidadesCategorias] = await connection.query('SELECT nome_modalidade, categoria FROM modalidade');
    await connection.end();
    const message = req.flash('info');
    const locals = {
      title: "Academia",
      description: 'Novo Treinador',
      searchAction: '/search/treinador',
      showSearchBar: false,
      message,
      modalidade_categoria: modalidadesCategorias.map(mc => `${mc.nome_modalidade} - ${mc.categoria}`)
    };

    res.render('treinadores/add', locals);
  } catch (error) {
    console.error(error);
    res.status(500).send('Internal Server Error' + error.message);
  }
};
exports.postTreinador= async (req, res) => {
  // Extrair modalidades do corpo da requisição
  const modalidades = req.body.modalidade_categoria;

  try {
    // Verificar se modalidades foram enviadas na requisição
    if (!modalidades || modalidades.length === 0) {
      req.flash('info', 'Por favor, selecione pelo menos uma modalidade.');
      return res.redirect('/treinadores/add');
    }

    // Criar um conjunto (Set) para armazenar modalidades únicas
    const modalidadesUnicas = new Set(modalidades);

    // Verificar se o tamanho do conjunto de modalidades únicas é diferente do comprimento do array de modalidades
    if (modalidadesUnicas.size !== modalidades.length) {
      // Se os tamanhos forem diferentes, significa que existem modalidades duplicadas
      // Retornar uma resposta de erro indicando que as modalidades devem ser únicas
      req.flash('info', 'As modalidades e categorias não devem ser repetidas.');
      return res.redirect('/treinadores/add');    }

    // Continuar com a criação do novo treinador
    const newTreinador = {
      primeiro_nome: req.body.firstName,
      ultimo_nome: req.body.lastName,
      tag_id: req.body.tag_id,
      data_nascimento: req.body.data_nascimento,
      codigo_postal: req.body.codigo_postal,
      n_telemovel: req.body.numero_telemovel,
      especialidade: req.body.especialidade
    };

    // Calculando a idade com base na data de nascimento
    const dob = new Date(req.body.data_nascimento);
    const ageDiffMs = Date.now() - dob.getTime();
    const ageDate = new Date(ageDiffMs);
    const idade = Math.abs(ageDate.getUTCFullYear() - 1970);
    
    newTreinador.idade = idade;

    const connection = await connectDB();
    const [results] = await connection.query('INSERT INTO treinador SET ?', newTreinador);
    const treinadorID = results.insertId;

    // Processar todas as modalidades enviadas no formulário
    for (const modalidadeCategoria of modalidades) {
      const [modalidade, categoria] = modalidadeCategoria.split(' - ');

      // Inserir cada modalidade selecionada na tabela treinador_modalidade
      await connection.query('INSERT INTO treinador_modalidade (id_treinador, id_modalidade) SELECT ?, id_modalidade FROM modalidade WHERE nome_modalidade = ? AND categoria = ?', [treinadorID, modalidade, categoria]);
    }

    await connection.end();
    
    const nomecompleto = `${newTreinador.primeiro_nome} ${newTreinador.ultimo_nome}`;
    req.flash('info', `${nomecompleto} foi adicionado/a com sucesso.`);
    console.log('Um novo treinador foi adicionado. ID:', treinadorID);

    res.redirect('/treinador');
  } catch (error) {
    console.error('Erro:', error);
    res.status(500).send('Internal Server Error' + error.message);
  }
};



// Ver Treinador
exports.view = async (req, res) => {
  const locals = {
    title: "Gym",
    description: "Ver Treinador",
    searchAction: '/search/treinador',
    showSearchBar: false,
    formatDateForDisplay: formatDateForDisplay 
  };

  try {
    const connection = await connectDB();
    const [treinadorResults] = await connection.query('SELECT * FROM treinador WHERE id_treinador = ?', [req.params.id]);
    
    // Verificar se o treinador foi encontrado
    if (!treinadorResults || treinadorResults.length === 0) {
      await connection.end();
      return res.status(404).send('Treinador não encontrado');
    }
    
    const treinador = treinadorResults[0]; // Assume que o resultado é um array com apenas um cliente

    // Formatando a data de nascimento para exibição
    const data_nascimento = formatDateForDisplay(treinador.data_nascimento);
      
    // Consulta para obter a modalidade e categoria associadas ao treinador
    const [modalidadeCategoriaResults] = await connection.query('SELECT m.nome_modalidade, m.categoria FROM modalidade m JOIN treinador_modalidade tm ON m.id_modalidade = tm.id_modalidade WHERE tm.id_treinador = ?', [req.params.id]);
    await connection.end();

    let modalidadeCategoria = '';
    if (modalidadeCategoriaResults && modalidadeCategoriaResults.length > 0) {
      modalidadeCategoria = modalidadeCategoriaResults.map(item => `${item.nome_modalidade} - ${item.categoria}`).join(', ');
    }

    res.render("treinadores/view", {
      locals,
      treinador,  
      data_nascimento,
      modalidadeCategoria // Passa a modalidade e categoria para o template
    });
  } catch (error) {
    console.log(error);
    res.status(500).send('Internal Server Error' + error.message);
  }
};



exports.edit = async (req, res) => {
  try {
    console.log(req.params.id);
    const connection = await connectDB();

    // Consulta para obter todas as modalidades e categorias
    const [modalidadesCategorias] = await connection.query('SELECT nome_modalidade, categoria FROM modalidade');

    // Consulta para obter as modalidades associadas ao treinador
    const [treinadorModalidades] = await connection.query('SELECT tm.id_modalidade, m.nome_modalidade, m.categoria FROM treinador_modalidade tm JOIN modalidade m ON tm.id_modalidade = m.id_modalidade WHERE tm.id_treinador = ?', [req.params.id]);

    // Consulta para obter os dados do treinador
    const [results] = await connection.query('SELECT * FROM treinador WHERE id_treinador = ?', [req.params.id]);

    await connection.end();

    const treinador = results[0];

    if (!treinador) {
      return res.status(404).send('Treinadors não encontrado');
    }

    // Criar um array com as modalidades associadas ao treinador
    const modalidadesTreinador= treinadorModalidades.map(item => `${item.nome_modalidade} - ${item.categoria}`);

    // Criar um array para armazenar as modalidades não associadas ao treinador
    const modalidadesRestantes = [];

    // Iterar sobre todas as modalidades e categorias e verificar se estão associadas ao treinador
    modalidadesCategorias.forEach(modalidadeCategoria => {
      const modalidadeStr = `${modalidadeCategoria.nome_modalidade} - ${modalidadeCategoria.categoria}`;
      if (!modalidadesTreinador.includes(modalidadeStr)) {
        modalidadesRestantes.push(modalidadeStr);
      }
    });

    // Concatenar as modalidades associadas ao treinador com as restantes
    const modalidadesOrdenadas = [...modalidadesTreinador, ...modalidadesRestantes];

    // Formatando a data de nascimento para exibição
    const data_nascimento = formatDateForDisplay(treinador.data_nascimento);

    const locals = {
      title: "Academia",
      description: "Editar Treinador",
      searchAction: '/search/treinadores',
      showSearchBar: false,
      message: req.flash('info'),
      formatDateForDisplay: formatDateForDisplay,
      modalidade_categoria: modalidadesTreinador, // Usar apenas as modalidades associadas ao treinador
      modalidadesCategorias: modalidadesCategorias,
      treinador,
      data_nascimento
    };

    res.render("treinadores/edit", locals);
  } catch (error) {
    console.log(error);
    res.status(500).send('Internal Server Error' + error.message);
  }
};


exports.editPost = async (req, res) => {
  try {
    const updatedTreinador = {
      primeiro_nome: req.body.firstName,
      ultimo_nome: req.body.lastName,
      tag_id: req.body.tag_id,
      data_nascimento: req.body.data_nascimento,
      codigo_postal: req.body.codigo_postal,
      n_telemovel: req.body.numero_telemovel,
      especialidade: req.body.especialidade
    };

    // Calculando a idade com base na data de nascimento
    const dob = new Date(req.body.data_nascimento);
    const ageDiffMs = Date.now() - dob.getTime();
    const ageDate = new Date(ageDiffMs);
    const idade = Math.abs(ageDate.getUTCFullYear() - 1970);
    updatedTreinador.idade = idade;

    // Check if the postal code exists in the database
    const connections = await connectDB();
    const [postalCodeCheck] = await connections.query('SELECT * FROM codigo_postal WHERE codigo_postal = ?', [req.body.codigo_postal]);
    await connections.end();

    if (postalCodeCheck.length === 0) {
      // Postal code does not exist, redirect with error message
      req.flash('info', 'O código postal não existe na base de dados.');
      return res.redirect(`/treinadores/edit/${req.params.id}`);
    }

    const connection = await connectDB();
    
    // Atualiza os dados do treinador
    await connection.query('UPDATE treinador SET ? WHERE id_treinador = ?', [updatedTreinador, req.params.id]);

    // Remove as associações anteriores com as modalidades
    await connection.query('DELETE FROM treinador_modalidade WHERE id_treinador = ?', [req.params.id]);

    // Associa o treinador com as novas modalidades selecionadas
    const modalidadesSelecionadas = req.body.modalidade_categoria;
    if (modalidadesSelecionadas && modalidadesSelecionadas.length > 0) {
      for (const modalidadeCategoria of modalidadesSelecionadas) {
        const [nomeModalidade, categoriaModalidade] = modalidadeCategoria.split(' - ');
        const [modalidadeRow] = await connection.query('SELECT id_modalidade FROM modalidade WHERE nome_modalidade = ? AND categoria = ?', [nomeModalidade.trim(), categoriaModalidade.trim()]);
        const idModalidade = modalidadeRow[0].id_modalidade;
        await connection.query('INSERT INTO treinador_modalidade (id_treinador, id_modalidade) VALUES (?, ?)', [req.params.id, idModalidade]);
      }
    }

    await connection.end();
    
    const nomecompleto = `${updatedTreinador.primeiro_nome} ${updatedTreinador.ultimo_nome}`;
    req.flash('info', `${nomecompleto} foi editado/a com sucesso.`);
    res.redirect(`/treinadores/edit/${req.params.id}`);
    console.log("Redirecionado");
  } catch (error) {
    console.log(error);
    res.status(500).send('Internal Server Error' + error.message);
  }
};




// Remover o treinador
exports.delete= async (req, res) => {
  try {
    // Buscar as informações do treinador 
    const connection = await connectDB();
    const [treinador] = await connection.query('SELECT primeiro_nome, ultimo_nome FROM treinador WHERE id_treinador = ?', [req.params.id]);
    await connection.end();

    // Extraindo o primeiro e último nome do treinador
    const { primeiro_nome, ultimo_nome } = treinador[0];

    // Exlcuir do treinador
    const deleteConnection = await connectDB();
    await deleteConnection.query('DELETE FROM treinador WHERE id_treinador = ?', [req.params.id]);
    await deleteConnection.end();

    req.flash('info', `${primeiro_nome} ${ultimo_nome} foi removido/a com sucesso.`);
    res.redirect('/treinador');
  } catch (error) {
    console.log(error);
    res.status(500).send('Internal Server Error' + error.message);
  }
};
exports.search = async (req, res) => {
  const locals = {
    title: "Gym",
    description: "Pesquisar treinador",
    searchAction: '/search/treinador',
    showSearchBar: true
  };
 
  try {
    const page = parseInt(req.query.page) || 1;

    let searchTerm = req.body.searchTerm;

    // Dividir a entrada do utilizador em palavras-chave separadas por espaço
    const searchKeywords = searchTerm.split(" ").filter(Boolean); // Filtrando para remover strings vazias

    // Defina a cláusula orderByClause com base nos parâmetros de ordenação
    const sortField = req.query.sort || ''; // Obter o campo de ordenação da consulta
    const sortOrder = req.query.order || 'asc'; // Obter a ordem de ordenação da consulta
    const orderByClause = getOrderByClause(sortField, sortOrder); // Obter a cláusula de ordenação SQL

    const connection = await connectDB();

    // Construindo a consulta SQL dinamicamente com base nas palavras-chave e na cláusula de ordenação
    let sql = 'SELECT treinador.*, COUNT(treinador_modalidade.id_modalidade) AS num_modalidades FROM treinador ';
    sql += 'LEFT JOIN treinador_modalidade ON treinador.id_treinador = treinador_modalidade.id_treinador ';
    sql += 'LEFT JOIN modalidade ON treinador_modalidade.id_modalidade = modalidade.id_modalidade ';
    sql += 'WHERE ';
    const params = [];
    for (let i = 0; i < searchKeywords.length; i++) {
      if (i > 0) sql += 'AND '; // Adiciona um AND entre cada palavra-chave, exceto a primeira
      sql += '(treinador.primeiro_nome LIKE ? OR treinador.ultimo_nome LIKE ?) ';
      params.push(`%${searchKeywords[i]}%`, `%${searchKeywords[i]}%`);
    }

    // Adicione a cláusula GROUP BY para agrupar por treinador
    sql += 'GROUP BY treinador.id_treinador ';

    // Adicione a cláusula ORDER BY com os parâmetros de ordenação
    sql += orderByClause;

    const [treinadores] = await connection.query(sql, params);
    await connection.end();
    console.log(treinadores);

    const totalCount = treinadores.length;
    const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE);

    const offset = (page - 1) * ITEMS_PER_PAGE;
    const paginatedTreinadores = treinadores.slice(offset, offset + ITEMS_PER_PAGE);

    // Formatando a data de nascimento para cada treinador usando formatDateForDisplay
    const formattedTreinadores= paginatedTreinadores.map(treinador => {
      return { ...treinador, data_nascimento: formatDateForDisplay(treinador.data_nascimento) };
    });

    res.render("search/treinador", {treinadores: formattedTreinadores, locals, currentPage: page, totalPages});
  } catch (error) {
    console.error('Erro durante a pesquisa:', error);
    console.log(error);
    res.status(500).send('Internal Server Error' + error.message);
  }
};
