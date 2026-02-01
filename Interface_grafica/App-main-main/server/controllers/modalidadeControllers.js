const connectDB = require('../config/db');
const ITEMS_PER_PAGE = 12;

// Esta função gera uma cláusula ORDER BY SQL com base nos parâmetros sortField e sortOrder
function getOrderByClause(sortField, sortOrder) {
  const orderDirection = sortOrder === 'desc' ? 'DESC' : 'ASC';
  switch (sortField) {
    case 'nome_modalidade':
      return `ORDER BY nome_modalidade ${orderDirection}`;
    case 'categoria':
      return `ORDER BY categoria ${orderDirection}`;
    case 'num_membros':
      return `ORDER BY num_membros ${orderDirection}`;
    default:
      return `ORDER BY nome_modalidade ${orderDirection}`; 
  }
}

// // Esta função controla a lógica para renderizar a página inicial que lista todas as modalidades.
exports.homepage = async (req, res) => {
  const message = req.flash('info');
  const locals = {
      title: "Academia",
      description: "Pesquisar modalidade",
      searchAction: '/search/modalidade',
      showSearchBar: true
  };
  try {
      const page = parseInt(req.query.page) || 1;

      const sortField = req.query.sort || ''; // Obter o campo de ordenação da consulta
      const sortOrder = req.query.order || 'asc'; // Obter a ordem de ordenação da consulta
      const orderByClause = getOrderByClause(sortField, sortOrder); // Obter a cláusula de ordenação SQL

      const connection = await connectDB();
      const [modalidades] = await connection.query(`
          SELECT modalidade.*, COUNT(DISTINCT socio_modalidade.id_socio) AS num_membros
          FROM modalidade
          LEFT JOIN socio_modalidade ON modalidade.id_modalidade = socio_modalidade.id_modalidade
          GROUP BY modalidade.id_modalidade
          ${orderByClause} 
      `);
      await connection.end();

      const totalCount = modalidades.length;
      const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE);

      const offset = (page - 1) * ITEMS_PER_PAGE;
      const paginatedModalidades = modalidades.slice(offset, offset + ITEMS_PER_PAGE);

      res.render('modalidade', { locals, modalidades: paginatedModalidades, currentPage: page, totalPages, message, sortField,sortOrder });
  } catch (error) {
      console.error(error);
      res.status(500).send('Internal Server Error' + error.message);
  }
};



//// Esta função controla a renderização da página para adicionar um nova modalidade.
exports.addModalidade = async (req,res) => {
  const locals = {
    title: "Academia",
    description: "Pesquisar modalidade",
    searchAction: '/search/modalidade',
    showSearchBar: false,
    message: req.flash('info') 
  };
  
  try {
    res.render('modalidades/add', locals);
  } catch (error) {
    console.error('Erro:', error);
    res.status(500).send('Internal Server Error' + error.message);
  }
  };

//Esta função lida com a submissão do formulário para adicionar um nova modalidade
exports.postModalidade = async (req, res) => {
  console.log(req.body);

  const novaModalidade = {
    nome_modalidade: req.body.modalidade,
    categoria: req.body.categoria,
    descricao_modalidade: req.body.descricao_modalidade,
  };

  try {
    const connection = await connectDB();
    const [results] = await connection.query('INSERT INTO modalidade SET ?', novaModalidade);
    await connection.end();

    req.flash('info', `A modalidade ${novaModalidade.nome_modalidade} de categoria ${novaModalidade.categoria} foi adicionado com sucesso.`);
    console.log('Um nova modalidade foi adicionada. ID:', results.insertId);
    // Redireciona ou faz qualquer outra coisa após a inserção bem-sucedida
    res.redirect('/modalidade');
  } catch (error) {
    console.error('Erro:', error);
    // Lida com o erro, redireciona para uma página de erro ou retorna uma resposta de erro adequada
    res.status(500).send('Internal Server Error' + error.message);
  }
};


// Esta função controla a lógica para renderizar a página de visualização de uma modalidade específicq.
exports.view = async (req, res) => {
  const locals = {
    title: "Academia",
    description: "Pesquisar modalidade",
    searchAction: '/search/modalidade',
    showSearchBar: false,
  };

  try {
    console.log(req.params.id)
    const connection = await connectDB();
    const [results] = await connection.query(`
      SELECT modalidade.*, COUNT(socio_modalidade.id_socio) AS num_membros
      FROM modalidade
      LEFT JOIN socio_modalidade ON modalidade.id_modalidade = socio_modalidade.id_modalidade
      WHERE modalidade.id_modalidade = ?
      GROUP BY modalidade.id_modalidade
    `, [req.params.id]);
    await connection.end();

    const modalidade = results[0]; // Assume que o resultado é um array com apenas uma modalidade

    if (!modalidade) {
      // Modalidade não encontrada
      return res.status(404).send('Modalidade não encontrada');
    }

    // Passando a função formatDate como variável local para a renderização da visualização
    res.render("modalidades/view", {
      locals,
      modalidade,
    });
    
  } catch (error) {
    console.log(error);
    res.status(500).send('Internal Server Error' + error.message);
  }
};





// Esta função controla a renderização da página para editar os detalhes de uma modalidade.
exports.edit = async (req, res) => {
  const message = req.flash('info');
  const locals = {
    title: "Academia",
    description: "Pesquisar modalidade",
    searchAction: '/search/modalidade',
    showSearchBar: false,
  };
  
  try {
    console.log(req.params.id)
    const connection = await connectDB();
    const [results] = await connection.query('SELECT * FROM modalidade WHERE id_modalidade = ?', [req.params.id]);
    await connection.end();

    const modalidade = results[0]; // Assume que o resultado é um array com apenas um cliente

    if (!modalidade) {
      // Cliente não encontrado
      return res.status(404).send('Modalidade não econtrada');
    }

    // Passando a função formatDate como variável local para a renderização da visualização
    res.render("modalidades/edit", {
      locals,
      modalidade,
      message
    });
  } catch (error) {
    console.log(error);
    res.status(500).send('Internal Server Error' + error.message);
  }
};


// //Esta função lida com a submissão do formulário de edição de uma modalidade.
exports.editPost = async (req, res) => {
  try {
    const updatedModalidade = {
      nome_modalidade: req.body.modalidade,
      categoria: req.body.categoria,
      cor: req.body.cor,
      descricao_modalidade: req.body.descricao_modalidade,
    };

    const connection = await connectDB();
    await connection.query('UPDATE modalidade SET ? WHERE id_modalidade = ?', [updatedModalidade, req.params.id]);
    await connection.end();

    req.flash('info', 'Modalidade editada com sucesso.');
    res.redirect(`/modalidades/edit/${req.params.id}`);
    console.log("redirected");
  } catch (error) {
    console.log(error);
    res.status(500).send('Internal Server Error' + error.message);
  }
};




// Esta função lida com a exclusão de uma modalidade da base de dados.
exports.deleteModalidade = async (req, res) => {
  try {
    const connection = await connectDB();
    
    // Obter informações da modalidade antes de excluir
    const [modalidadeToDelete] = await connection.query('SELECT nome_modalidade, categoria FROM modalidade WHERE id_modalidade = ?', [req.params.id]);
    const nomeModalidade = modalidadeToDelete[0].nome_modalidade;
    const categoriaModalidade = modalidadeToDelete[0].categoria;

    // Excluir a modalidade
    await connection.query('DELETE FROM modalidade WHERE id_modalidade = ?', [req.params.id]);
    await connection.end();

    req.flash('info', `A modalidade ${nomeModalidade} de categoria ${categoriaModalidade} foi removida com sucesso.`);
    console.log('A modalidade foi removida com sucesso.');

    res.redirect('/modalidade');
  } catch (error) {
    console.log(error);
    res.status(500).send('Internal Server Error' + error.message);
  }
};


// Esta função controla a lógica para pesquisar modalidades com base em um termo de pesquisa.
exports.searchModalidade = async (req, res) => {
  const locals = {
    title: "Academia",
    description: "Pesquisar modalidade",
    searchAction: '/search/modalidade',
    showSearchBar: true
  };

  const ITEMS_PER_PAGE = 10; // Defina o número de itens por página conforme necessário

  try {
    const page = parseInt(req.query.page) || 1;
    let searchTerm = req.body.searchTerm;
    const searchNoSpecialChar = searchTerm.replace(/[^a-zA-Z0-9 ]/g, "");

    const connection = await connectDB();
    const [modalidades] = await connection.query(`
      SELECT modalidade.*, COUNT(DISTINCT socio_modalidade.id_socio) AS num_membros
      FROM modalidade
      LEFT JOIN socio_modalidade ON modalidade.id_modalidade = socio_modalidade.id_modalidade
      WHERE modalidade.nome_modalidade LIKE ? OR modalidade.categoria LIKE ?
      GROUP BY modalidade.id_modalidade
    `, [`%${searchNoSpecialChar}%`, `%${searchNoSpecialChar}%`]);

    await connection.end();

    const totalCount = modalidades.length;
    const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE);

    const offset = (page - 1) * ITEMS_PER_PAGE;
    const paginatedModalidades = modalidades.slice(offset, offset + ITEMS_PER_PAGE);

    res.render("search/modalidade", {
      modalidades: paginatedModalidades,
      locals,
      currentPage: page,
      totalPages
    });
  } catch (error) {
    console.error('Erro durante a pesquisa:', error);
    res.status(500).send('Erro durante a pesquisa');
  }
};

