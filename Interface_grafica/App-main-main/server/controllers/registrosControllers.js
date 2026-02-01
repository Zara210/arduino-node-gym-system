const connectDB = require('../config/db');
const ITEMS_PER_PAGE = 12; // Definindo a quantidade de registros por página

function getOrderByClause(sortField, sortOrder) {
  if (sortOrder === 'asc') {
    return `ORDER BY id_registro DESC`;
  } else {
    return `ORDER BY id_registro ASC`;
  }
}

// Esta função controla a lógica para renderizar a página inicial que lista todas os registros.
exports.showRegistrosPage = async (req, res) => {
  const locals = {
    title: 'Academia',
    description: 'Página para exibir registros de entrada e saída',
    searchAction: '/search/registros',
    showSearchBar: true
  };
  
  try {
    const page = parseInt(req.query.page) || 1; 

    const sortField = req.query.sort || ''; 
    const sortOrder = req.query.order || 'asc'; 
    const orderByClause = getOrderByClause(sortField, sortOrder); 

    const connection = await connectDB();
    const [totalRegistros] = await connection.query('SELECT COUNT(*) AS total FROM registro_de_acesso WHERE data_hora_entrada IS NOT NULL');
    const totalCount = totalRegistros[0].total; 
    const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE); 

    const offset = (page - 1) * ITEMS_PER_PAGE; // Índice de início dos registros para a página atual

    const [registros] = await connection.query(`
    SELECT 
        registro_de_acesso.id_registro, 
        registro_de_acesso.id_socio,
        registro_de_acesso.id_treinador,
        socio.primeiro_nome AS nome_socio, 
        socio.ultimo_nome AS sobrenome_socio, 
        treinador.primeiro_nome AS nome_treinador,
        treinador.ultimo_nome AS sobrenome_treinador,
        DATE_FORMAT(registro_de_acesso.data_hora_entrada, '%d/%m/%Y') AS data,
        TIME_FORMAT(registro_de_acesso.data_hora_entrada, '%H:%i:%s') AS hora_entrada,
        TIME_FORMAT(registro_de_acesso.data_hora_saida, '%H:%i:%s') AS hora_saida
    FROM 
        registro_de_acesso 
    LEFT JOIN 
        socio ON registro_de_acesso.id_socio = socio.id
    LEFT JOIN 
        treinador ON registro_de_acesso.id_treinador = treinador.id_treinador
    WHERE 
        registro_de_acesso.data_hora_entrada IS NOT NULL 
    ${orderByClause} 
    LIMIT ?, ?
`, [offset, ITEMS_PER_PAGE]);

    await connection.end();
    console.log(registros);
    // Formatar os nomes dos sócios e treinadores
    const registrosFormatados = registros.map(registro => {
      const nome = registro.nome_socio ? `${registro.nome_socio} ${registro.sobrenome_socio}` : `${registro.nome_treinador} ${registro.sobrenome_treinador}`;
      return { ...registro, nome_completo: nome };
    });
    console.log(registrosFormatados);
    // Formatando as datas de entrada e saída
    const formattedRegistros = registrosFormatados.map(registro => {
      const entrada = new Date(registro.data_hora_entrada);
      // Formatando a data de entrada no formato desejado (com horas, minutos e segundos)
      const formattedEntrada = `${entrada.getDate().toString().padStart(2, '0')}-${(entrada.getMonth() + 1).toString().padStart(2, '0')}-${entrada.getFullYear()} ${entrada.getHours().toString().padStart(2, '0')}:${entrada.getMinutes().toString().padStart(2, '0')}:${entrada.getSeconds().toString().padStart(2, '0')}`;
      
      let formattedSaida = 'N/A';
      if (registro.data_hora_saida) {
        const saida = new Date(registro.data_hora_saida);
        // Formatando a data de saída no formato desejado (com horas, minutos e segundos)
        formattedSaida = `${saida.getDate().toString().padStart(2, '0')}-${(saida.getMonth() + 1).toString().padStart(2, '0')}-${saida.getFullYear()} ${saida.getHours().toString().padStart(2, '0')}:${saida.getMinutes().toString().padStart(2, '0')}:${saida.getSeconds().toString().padStart(2, '0')}`;
      }

      return { ...registro, data_hora_entrada: formattedEntrada, data_hora_saida: formattedSaida };
    });

    res.render('registros', { locals, registros: formattedRegistros, currentPage: page, totalPages, sortField,sortOrder });
  } catch (error) {
    console.error('Erro ao buscar registros de entrada e saída:', error);
    res.status(500).send('Internal Server Error');
  }
};

// Esta função filtra que lista todas as modalidades dea cordo com a data selecionada.
exports.filterRegistrosByDate = async (req, res) => {
  const selectedDate = req.body.data; 
  const locals = {
    title: 'Academia',
    description: 'Página para exibir registros de entrada e saída',
    searchAction: '/search/registros',
    showSearchBar: true
  };

  try {
    console.log('Data selecionada:', selectedDate);

    const connection = await connectDB();

    // Obter o número total de registros para calcular o total de páginas
    const [totalRegistros] = await connection.query('SELECT COUNT(*) AS total FROM registro_de_acesso WHERE data_hora_entrada IS NOT NULL');
    const totalCount = totalRegistros[0].total; 
    const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE);

    // Obtendo a página atual a partir do parâmetro de consulta (query parameter)
    const page = parseInt(req.query.page) || 1; 

    const sortField = req.query.sort || ''; 
    const sortOrder = req.query.order || 'asc'; 
  

    // Calculando o índice de início dos registros para a página atual
    const offset = (page - 1) * ITEMS_PER_PAGE;

    let query = `
    SELECT 
      registro_de_acesso.id_registro, 
      registro_de_acesso.id_socio,
      registro_de_acesso.id_treinador,
      socio.primeiro_nome AS nome_socio, 
      socio.ultimo_nome AS sobrenome_socio, 
      treinador.primeiro_nome AS nome_treinador,
      treinador.ultimo_nome AS sobrenome_treinador,
      DATE_FORMAT(registro_de_acesso.data_hora_entrada, '%d/%m/%Y') AS data,
      TIME_FORMAT(registro_de_acesso.data_hora_entrada, '%H:%i:%s') AS hora_entrada,
      TIME_FORMAT(registro_de_acesso.data_hora_saida, '%H:%i:%s') AS hora_saida
    FROM 
        registro_de_acesso 
    LEFT JOIN 
        socio ON registro_de_acesso.id_socio = socio.id
    LEFT JOIN 
        treinador ON registro_de_acesso.id_treinador = treinador.id_treinador
    WHERE 
        registro_de_acesso.data_hora_entrada IS NOT NULL `;

    const queryParams = [];

    // Se uma data foi selecionada, adicionamos uma cláusula WHERE à consulta SQL
    if (selectedDate) {
      query += ' AND DATE(registro_de_acesso.data_hora_entrada) = ?';
      // Ajuste para o formato AAAA-MM-DD
      queryParams.push(selectedDate);
    }

    // Adicionar LIMIT e OFFSET à consulta SQL
    query += ' LIMIT ? OFFSET ?';
    queryParams.push(ITEMS_PER_PAGE, offset);

    console.log('Consulta SQL:', query); // log para a consulta SQL gerada

    // Executar consulta SQL com os parâmetros
    const [registros, fields] = await connection.query(query, queryParams);

    // Encerranr a conexão com bd
    await connection.end();

    console.log('Registros filtrados:', registros); // log para os registros filtrados

    // Formatar os nomes dos sócios e treinadores
    const registrosFormatados = registros.map(registro => {
      const nome = registro.nome_socio ? `${registro.nome_socio} ${registro.sobrenome_socio}` : `${registro.nome_treinador} ${registro.sobrenome_treinador}`;
      return { ...registro, nome_completo: nome };
    });

    res.render('registros', { registros: registrosFormatados, locals, currentPage: page, totalPages, sortField, sortOrder });
  } catch (error) {
    console.error('Erro ao filtrar registros por data:', error);
    res.status(500).send('Internal Server Error');
  }
};

// Esta função controla a lógica para pesquisar registros com base em um termo de pesquisa.
exports.searchRegistros = async (req, res) => {
  const locals = {
    title: "Academia",
    description: "Pesquisar registros de acesso",
    searchAction: '/search/registros',
    showSearchBar: true
  };

  try {
    const page = parseInt(req.query.page) || 1;
    const searchTerm = req.body.searchTerm; 

    const sortField = req.query.sort || '';
    const sortOrder = req.query.order || 'asc';
    const orderByClause = getOrderByClause(sortField, sortOrder); 

    const connection = await connectDB();
    const [registros] = await connection.query(`
    SELECT 
        registro_de_acesso.id_registro, 
        registro_de_acesso.id_socio,
        registro_de_acesso.id_treinador,
        socio.primeiro_nome AS nome_socio, 
        socio.ultimo_nome AS sobrenome_socio, 
        treinador.primeiro_nome AS nome_treinador,
        treinador.ultimo_nome AS sobrenome_treinador,
        DATE_FORMAT(registro_de_acesso.data_hora_entrada, '%d/%m/%Y') AS data,
        TIME_FORMAT(registro_de_acesso.data_hora_entrada, '%H:%i:%s') AS hora_entrada,
        TIME_FORMAT(registro_de_acesso.data_hora_saida, '%H:%i:%s') AS hora_saida
    FROM 
        registro_de_acesso 
    LEFT JOIN 
        socio ON registro_de_acesso.id_socio = socio.id
    LEFT JOIN 
        treinador ON registro_de_acesso.id_treinador = treinador.id_treinador
    WHERE 
        registro_de_acesso.data_hora_entrada IS NOT NULL
        AND (socio.primeiro_nome LIKE ? OR socio.ultimo_nome LIKE ? OR treinador.primeiro_nome LIKE ? OR treinador.ultimo_nome LIKE ?)
        ${orderByClause} `, 
        [`%${searchTerm}%`, `%${searchTerm}%`, `%${searchTerm}%`, `%${searchTerm}%`]);

  // Formatar os nomes dos sócios e treinadores
  const registrosFormatados = registros.map(registro => {
    const nome = registro.nome_socio ? `${registro.nome_socio} ${registro.sobrenome_socio}` : `${registro.nome_treinador} ${registro.sobrenome_treinador}`;
    return { ...registro, nome_completo: nome };
  });
      

    await connection.end();

    const totalCount = registros.length;
    const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE);

    res.render("search/registros", {
      registros: registrosFormatados,
      locals,
      currentPage: page,
      totalPages,
      sortField,sortOrder
    });
  } catch (error) {
    console.error('Erro durante a pesquisa:', error);
    res.status(500).send('Internal Server Error');
  }
};
