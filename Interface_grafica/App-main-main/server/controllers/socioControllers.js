const connectDB = require('../config/db');
const ITEMS_PER_PAGE = 12;

// Função para formatar a data de nascimento para o formato adequado para exibição em um campo de entrada de data
function formatDateForDisplay(dateString) {
  const dob = new Date(dateString);
  // Obtendo o formato "AAAA-MM-DD" necessário para o campo de entrada de data
  const formattedDOB = dob.toISOString().split('T')[0];
  return formattedDOB;
}
 
// Esta função gera uma cláusula ORDER BY SQL com base nos parâmetros sortField e sortOrder
function getOrderByClause(sortField, sortOrder) {
  const orderDirection = sortOrder === 'desc' ? 'DESC' : 'ASC';
  switch (sortField) {
    case 'primeiro_nome':
      return `ORDER BY primeiro_nome ${orderDirection}`;
    case 'ultimo_nome':
      return `ORDER BY ultimo_nome ${orderDirection}`;
    case 'numero_modalidades':
      return `ORDER BY numero_modalidades ${orderDirection}`;
    case 'data_nascimento':
      return `ORDER BY data_nascimento ${orderDirection}`;
    case 'idade':
      return `ORDER BY idade ${orderDirection}`;
    case 'codigo_postal':
      return `ORDER BY codigo_postal ${orderDirection}`;
    case 'numero_telemovel':
      return `ORDER BY numero_telemovel ${orderDirection}`;
    default:
      return `ORDER BY primeiro_nome ${orderDirection}`; 
  }
}

// Esta função controla a lógica para renderizar a página inicial que lista todos os sócios.
exports.homepage = async (req, res) => {
  const locals = {
    title: "Academia",
    description: 'Página para exibir os sócios',
    searchAction: '/search/socio',
    showSearchBar: true
  };
  const message = req.flash('info');

  try {
    const page = parseInt(req.query.page) || 1;

    const sortField = req.query.sort || ''; // Obter o campo de ordenação da consulta
    const sortOrder = req.query.order || 'asc'; // Obter a ordem de ordenação da consulta
    const orderByClause = getOrderByClause(sortField, sortOrder); // Obter a cláusula de ordenação SQL

    const connection = await connectDB();
    const [socios] = await connection.query(`
    SELECT socio.*, COUNT(socio_modalidade.id_modalidade) AS numero_modalidades
    FROM socio
    LEFT JOIN socio_modalidade ON socio.id = socio_modalidade.id_socio
    GROUP BY socio.id
    ${orderByClause}  
  `);
    await connection.end();

    const totalCount = socios.length;
    const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE);

    const offset = (page - 1) * ITEMS_PER_PAGE;
    const paginatedSocios = socios.slice(offset, offset + ITEMS_PER_PAGE);

    // Formatando a data de nascimento para cada sócio usando formatDateForDisplay
    const formattedSocios = paginatedSocios.map(socio => {
      const modalidadesArray = socio.modalidades ? socio.modalidades.split(',') : [];
      return {
        ...socio,
        data_nascimento: formatDateForDisplay(socio.data_nascimento),
        modalidades: modalidadesArray
      };
    });

    res.render('socio', { locals,socios: formattedSocios, currentPage: page, totalPages, message, sortField,sortOrder  });
  } catch (error) {
    console.error(error);
    res.status(500).send('Internal Server Error' + error.message);
  }
};


// Esta função controla a renderização da página para adicionar um novo sócio.
exports.addSocio = async (req, res) => {
  try {
    const connection = await connectDB();
    const [modalidadesCategorias] = await connection.query('SELECT nome_modalidade, categoria FROM modalidade');
    await connection.end();
    const message = req.flash('info');
    const locals = {
      title: "Academia",
      description: 'Novo socio',
      searchAction: '/search/socio',
      showSearchBar: false,
      message,
      modalidade_categoria: modalidadesCategorias.map(mc => `${mc.nome_modalidade} - ${mc.categoria}`)
    };

    res.render('socios/add', locals);
  } catch (error) {
    console.error(error);
    res.status(500).send('Internal Server Error' + error.message);
  }
};
//Esta função lida com a submissão do formulário para adicionar um novo sócio
exports.postSocio = async (req, res) => {
  // Extrair modalidades do corpo da requisição
  const modalidades = req.body.modalidade_categoria;

  try {
    // Verificar se modalidades foram enviadas na requisição
    if (!modalidades || modalidades.length === 0) {
      req.flash('info', 'Por favor, selecione pelo menos uma modalidade.');
      return res.redirect('/socios/add');
    }

    // Criar um conjunto (Set) para armazenar modalidades únicas
    const modalidadesUnicas = new Set(modalidades);

    // Verificar se o tamanho do conjunto de modalidades únicas é diferente do comprimento do array de modalidades
    if (modalidadesUnicas.size !== modalidades.length) {
      // Se os tamanhos forem diferentes, significa que existem modalidades duplicadas
      // Retornar uma resposta de erro indicando que as modalidades devem ser únicas
      req.flash('info', 'As modalidades e categorias não devem ser repetidas.');
      return res.redirect('/socios/add');    }

    // Verificar se o código postal existe na base de dados
    const codigoPostal = req.body.codigo_postal;
    const connection_codigo = await connectDB();
    const [postalResults] = await connection_codigo.query('SELECT COUNT(*) AS count FROM codigo_postal WHERE codigo_postal = ?', [codigoPostal]);

    if (postalResults[0].count === 0) {
      req.flash('info', 'O código postal fornecido não existe na base de dados.');
      await connection_codigo.end();
      return res.redirect('/socios/add');
    }

    // Continuar com a criação do novo sócio
    const newSocio = {
      primeiro_nome: req.body.firstName,
      ultimo_nome: req.body.lastName,
      tag_id: req.body.tag_id,
      data_nascimento: req.body.data_nascimento,
      codigo_postal: req.body.codigo_postal,
      numero_telemovel: req.body.numero_telemovel,
    };

    // Calculando a idade com base na data de nascimento
    const dob = new Date(req.body.data_nascimento);
    const ageDiffMs = Date.now() - dob.getTime();
    const ageDate = new Date(ageDiffMs);
    const idade = Math.abs(ageDate.getUTCFullYear() - 1970);
    
    newSocio.idade = idade;

    const connection = await connectDB();
    const [results] = await connection.query('INSERT INTO socio SET ?', newSocio);
    const socioId = results.insertId;

    // Processar todas as modalidades enviadas no formulário
    for (const modalidadeCategoria of modalidades) {
      const [modalidade, categoria] = modalidadeCategoria.split(' - ');

      // Inserir cada modalidade selecionada na tabela socio_modalidade
      await connection.query('INSERT INTO socio_modalidade (id_socio, id_modalidade) SELECT ?, id_modalidade FROM modalidade WHERE nome_modalidade = ? AND categoria = ?', [socioId, modalidade, categoria]);
    }

    await connection.end();
    
    const nomecompleto = `${newSocio.primeiro_nome} ${newSocio.ultimo_nome}`;
    req.flash('info', `${nomecompleto} foi adicionado com sucesso.`);
    console.log('Um novo sócio foi adicionado. ID:', socioId);

    res.redirect('/socio');
  } catch (error) {
    console.error('Erro:', error);
    res.status(500).send('Internal Server Error' + error.message);
  }
};



// Esta função controla a lógica para renderizar a página de visualização de um sócio específico.
exports.view = async (req, res) => {
  const locals = {
    title: "Academia",
    description: "Ver sócio",
    searchAction: '/search/socio',
    showSearchBar: false,
    formatDateForDisplay: formatDateForDisplay
  };

  try {
    const connection = await connectDB();
    const [socioResults] = await connection.query('SELECT * FROM socio WHERE id = ?', [req.params.id]);
    
    if (!socioResults || socioResults.length === 0) {
      await connection.end();
      return res.status(404).send('Sócio não encontrado');
    }
    
    const socio = socioResults[0];
    const data_nascimento = formatDateForDisplay(socio.data_nascimento);
    
    const [modalidadeCategoriaResults] = await connection.query('SELECT m.nome_modalidade, m.categoria FROM modalidade m JOIN socio_modalidade sm ON m.id_modalidade = sm.id_modalidade WHERE sm.id_socio = ?', [req.params.id]);
    
    const [pagamentoResults] = await connection.query('SELECT * FROM pagamento WHERE id_socio = ? ORDER BY data_pagamento DESC LIMIT 1', [req.params.id]);
    
    await connection.end();

    let modalidadeCategoria = '';
    if (modalidadeCategoriaResults && modalidadeCategoriaResults.length > 0) {
      modalidadeCategoria = modalidadeCategoriaResults.map(item => `${item.nome_modalidade} - ${item.categoria}`).join(', ');
    }

    let pagamento = {};
    if (pagamentoResults && pagamentoResults.length > 0) {
      pagamento = pagamentoResults[0];
    }

    res.render("socios/view", {
      locals,
      socio,
      data_nascimento,
      modalidadeCategoria,
      pagamento
    });
  } catch (error) {
    console.log(error);
    res.status(500).send('Internal Server Error' + error.message);
  }
};

// Esta função lida com a atualização do status de pagamento de um sócio.
exports.updatePaymentStatus = async (req, res) => {
  const { id_socio, status_pagamento, data_pagamento, data_vencimento, valor, metodo_pagamento } = req.body;

  try {
    const connection = await connectDB();

    // Verificar se existe algum pagamento para o id_socio
    const [rows] = await connection.query(
      'SELECT COUNT(*) AS count FROM pagamento WHERE id_socio = ?',
      [id_socio]
    );

    if (rows[0].count > 0) {
      // Se existir, faz o update
      await connection.query(
        'UPDATE pagamento SET status_pagamento = ?, data_pagamento = ?, data_vencimento = ?, valor = ?, metodo_pagamento = ? WHERE id_socio = ? ORDER BY data_pagamento DESC LIMIT 1',
        [status_pagamento, data_pagamento, data_vencimento, valor, metodo_pagamento, id_socio]
      );
    } else {
      // Se não existir, faz o insert
      await connection.query(
        'INSERT INTO pagamento (id_socio, status_pagamento, data_pagamento, data_vencimento, valor, metodo_pagamento) VALUES (?, ?, ?, ?, ?, ?)',
        [id_socio, status_pagamento, data_pagamento, data_vencimento, valor, metodo_pagamento]
      );
    }

    await connection.end();
    res.redirect(`/socios/view/${id_socio}`);
  } catch (error) {
    console.log(error);
    res.status(500).send('Internal Server Error' + error.message);
  }
};

// Esta função controla a renderização da página para editar os detalhes de um sócio.
exports.edit = async (req, res) => {
  try {
    const connection = await connectDB();

    // Consulta para obter todas as modalidades e categorias
    const [modalidadesCategorias] = await connection.query('SELECT nome_modalidade, categoria FROM modalidade');

    // Consulta para obter as modalidades associadas ao sócio
    const [socioModalidades] = await connection.query('SELECT sm.id_modalidade, m.nome_modalidade, m.categoria FROM socio_modalidade sm JOIN modalidade m ON sm.id_modalidade = m.id_modalidade WHERE sm.id_socio = ?', [req.params.id]);

    // Consulta para obter os dados do sócio
    const [results] = await connection.query('SELECT * FROM socio WHERE id = ?', [req.params.id]);

    await connection.end();

    const socio = results[0];

    if (!socio) {
      return res.status(404).send('Sócio não encontrado');
    }

    // Criar um array com as modalidades associadas ao sócio
    const modalidadesSocio = socioModalidades.map(item => `${item.nome_modalidade} - ${item.categoria}`);

    // Criar um array para armazenar as modalidades não associadas ao sócio
    const modalidadesRestantes = [];

    // Iterar sobre todas as modalidades e categorias e verificar se estão associadas ao sócio
    modalidadesCategorias.forEach(modalidadeCategoria => {
      const modalidadeStr = `${modalidadeCategoria.nome_modalidade} - ${modalidadeCategoria.categoria}`;
      if (!modalidadesSocio.includes(modalidadeStr)) {
        modalidadesRestantes.push(modalidadeStr);
      }
    });

    // Concatenar as modalidades associadas ao sócio com as restantes
    const modalidadesOrdenadas = [...modalidadesSocio, ...modalidadesRestantes];

    // Formatar a data de nascimento para exibição
    const data_nascimento = formatDateForDisplay(socio.data_nascimento);

    const locals = {
      title: "Academia",
      description: "Editar Sócio",
      searchAction: '/search/socio',
      showSearchBar: false,
      message: req.flash('info'),
      formatDateForDisplay: formatDateForDisplay,
      modalidade_categoria: modalidadesSocio, // Usar apenas as modalidades associadas ao sócio
      modalidadesCategorias: modalidadesCategorias,
      socio,
      data_nascimento
    };

    res.render("socios/edit", locals);
  } catch (error) {
    console.log(error);
    res.status(500).send('Internal Server Error' + error.message);
  }
};

//Esta função lida com a submissão do formulário de edição de um sócio.
exports.editPost = async (req, res) => {
  try {
    const updatedSocio = {
      primeiro_nome: req.body.firstName,
      ultimo_nome: req.body.lastName,
      tag_id: req.body.tag_id,
      data_nascimento: req.body.data_nascimento,
      codigo_postal: req.body.codigo_postal,
      numero_telemovel: req.body.numero_telemovel,
    };

    // Calculando a idade com base na data de nascimento
    const dob = new Date(req.body.data_nascimento);
    const ageDiffMs = Date.now() - dob.getTime();
    const ageDate = new Date(ageDiffMs);
    const idade = Math.abs(ageDate.getUTCFullYear() - 1970);

    updatedSocio.idade = idade;

    const connection = await connectDB();
    
    // Atualiza os dados do sócio
    await connection.query('UPDATE socio SET ? WHERE id = ?', [updatedSocio, req.params.id]);

    // Remove as associações anteriores com as modalidades
    await connection.query('DELETE FROM socio_modalidade WHERE id_socio = ?', [req.params.id]);

    // Associa o sócio com as novas modalidades selecionadas
    const modalidadesSelecionadas = req.body.modalidade_categoria;
    if (modalidadesSelecionadas && modalidadesSelecionadas.length > 0) {
      for (const modalidadeCategoria of modalidadesSelecionadas) {
        const [nomeModalidade, categoriaModalidade] = modalidadeCategoria.split(' - ');
        const [modalidadeRow] = await connection.query('SELECT id_modalidade FROM modalidade WHERE nome_modalidade = ? AND categoria = ?', [nomeModalidade.trim(), categoriaModalidade.trim()]);
        const idModalidade = modalidadeRow[0].id_modalidade;
        await connection.query('INSERT INTO socio_modalidade (id_socio, id_modalidade) VALUES (?, ?)', [req.params.id, idModalidade]);
      }
    }

    await connection.end();
    
    const nomecompleto = `${updatedSocio.primeiro_nome} ${updatedSocio.ultimo_nome}`;
    req.flash('info', `${nomecompleto} foi editado/a com sucesso.`);
    res.redirect(`/socios/edit/${req.params.id}`);
    console.log("Redirecionado");
  } catch (error) {
    console.log(error);
    res.status(500).send('Internal Server Error' + error.message);
  }
};




// Esta função lida com a exclusão de um sócio da base de dados.
exports.deleteSocio = async (req, res) => {
  try {
    // Buscar as informações do sócio 
    const connection = await connectDB();
    const [socio] = await connection.query('SELECT primeiro_nome, ultimo_nome FROM socio WHERE id = ?', [req.params.id]);
    await connection.end();

    // Extraindo o primeiro e último nome do sócio
    const { primeiro_nome, ultimo_nome } = socio[0];

    // Exlcuir do sócio
    const deleteConnection = await connectDB();
    await deleteConnection.query('DELETE FROM socio WHERE id = ?', [req.params.id]);
    await deleteConnection.end();

    req.flash('info', `${primeiro_nome} ${ultimo_nome} foi removido/a com sucesso.`);
    res.redirect('/socio');
  } catch (error) {
    console.log(error);
    res.status(500).send('Internal Server Error' + error.message);
  }
};

//Esta função controla a lógica para pesquisar sócios com base em um termo de pesquisa.
exports.searchSocio = async (req, res) => {
  const locals = {
    title: "Academia",
    description: "Pesquisar sócio",
    searchAction: '/search/socio',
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
    let sql = 'SELECT socio.*, COUNT(socio_modalidade.id_modalidade) AS num_modalidades FROM socio ';
    sql += 'LEFT JOIN socio_modalidade ON socio.id = socio_modalidade.id_socio ';
    sql += 'LEFT JOIN modalidade ON socio_modalidade.id_modalidade = modalidade.id_modalidade ';
    sql += 'WHERE ';
    const params = [];
    for (let i = 0; i < searchKeywords.length; i++) {
      if (i > 0) sql += 'AND '; // Adiciona um AND entre cada palavra-chave, exceto a primeira
      sql += '(socio.primeiro_nome LIKE ? OR socio.ultimo_nome LIKE ?) ';
      params.push(`%${searchKeywords[i]}%`, `%${searchKeywords[i]}%`);
    }

    // Adicione a cláusula GROUP BY para agrupar por sócio
    sql += 'GROUP BY socio.id ';

    // Adicione a cláusula ORDER BY com os parâmetros de ordenação
    sql += orderByClause;

    const [socios] = await connection.query(sql, params);
    await connection.end();
    console.log(socios);

    const totalCount = socios.length;
    const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE);

    const offset = (page - 1) * ITEMS_PER_PAGE;
    const paginatedSocios = socios.slice(offset, offset + ITEMS_PER_PAGE);

    // Formata a data de nascimento para cada sócio usando formatDateForDisplay
    const formattedSocios = paginatedSocios.map(socio => {
      return { ...socio, data_nascimento: formatDateForDisplay(socio.data_nascimento) };
    });

    res.render("search/socio", {socios: formattedSocios, locals, currentPage: page, totalPages});
  } catch (error) {
    console.error('Erro durante a pesquisa:', error);
    console.log(error);
    res.status(500).send('Internal Server Error' + error.message);
  }
};
