const connectDB = require('../config/db');
const ITEMS_PER_PAGE = 12;


// Esta função controla a lógica para renderizar a página inicial do Cria novos treinos.
exports.homepage = async (req, res) => {
try {
    const message = req.flash('info');
    const connection = await connectDB();
    const [modalidadesRows] = await connection.query('SELECT * FROM modalidade');
    
    const modalidades = [];
    
    // Para cada modalidade, vai bsucar suas categorias correspondentes
    for (const row of modalidadesRows) {
        const [categoriasRows] = await connection.query('SELECT DISTINCT categoria FROM modalidade WHERE id_modalidade = ?', [row.id_modalidade]);
        const categorias = categoriasRows.map(categoriaRow => categoriaRow.categoria);
        
        modalidades.push({
            id_modalidade: row.id_modalidade,
            nome_modalidade: row.nome_modalidade,
            categorias: categorias
        });
    }

    // Criar a variável modalidade_categoria combinando o nome da modalidade e da categoria
    const modalidade_categoria = modalidades.map(modalidade => {
        return modalidade.categorias.map(categoria => `${modalidade.nome_modalidade} - ${categoria}`);
    }).flat();

    await connection.end();

    const locals = {
        title: 'Academia',
        description: 'Adicionar novo treino',
        searchAction: '/search/treino',
        message,
        modalidade_categoria: modalidade_categoria
    };

    res.render('dia_treino', locals);
} catch (error) {
    console.error('Erro:', error);
    res.status(500).send('Internal Server Error' + error.message);
}
};


// Função para converter a data para o formato desejado (ID do calendário)
function formatDate(dateString) {
  const parts = dateString.split('-');
  return parts[0] + parts[1] + parts[2]; // AAAA-MM-DD


}
//Esta função lida com a submissão do formulário para adicionar um novs treinos
exports.postDia_treino = async (req, res) => {
  console.log("Dados recebidos:", req.body);
  console.log(req.body.dias_selecionados)
  try {
    const connection = await connectDB();

    // Dividindo a string modalidade_categoria em nome da modalidade e categoria
    const modalidadeCategoria = req.body.modalidade_categoria;
    const [nomeModalidade, categoria] = modalidadeCategoria.split(' - ');

    // Convertendo as datas fornecidas para o formato desejado (ID do calendário)
    const idCalendarioInicio = formatDate(req.body.data_inicio);
    const idCalendarioFim = req.body.data_fim ? formatDate(req.body.data_fim) : idCalendarioInicio; // Se não houver data fim, use a mesma data de início

    if (idCalendarioInicio > idCalendarioFim) {
      req.flash('info', 'A data de início deve ser anterior à data de término.');
      return res.redirect('/dia_treino'); 
    }

    // Verificação das horas de início e fim
    const horaInicio = req.body.horaInicio;
    const horaTermino = req.body.horaTermino;

    if (!horaInicio || !horaTermino) {
      req.flash('info', 'A hora de início e a hora de término são obrigatórias.');
      return res.redirect('/dia_treino');
    }

    const [horaInicioHour, horaInicioMinute] = horaInicio.split(':').map(Number);
    const [horaTerminoHour, horaTerminoMinute] = horaTermino.split(':').map(Number);

    if (horaInicioHour > horaTerminoHour || (horaInicioHour === horaTerminoHour && horaInicioMinute >= horaTerminoMinute)) {
      req.flash('info', 'A hora de início deve ser anterior à hora de término.');
      return res.redirect('/dia_treino');
    }

    // Obtem os dias selecionados do formulário
    const diasSelecionados = req.body.dias_selecionados.split(',');

    // Criar um novo objeto com os dados atualizados
    const diasTreino = [];
    let totalTreinosAdicionados = 0; // Variável para contar o total de treinos adicionados

    // Verificando se id_calendario_fim está definido
    if (idCalendarioFim) {
      for (let id_calendario = idCalendarioInicio; id_calendario <= idCalendarioFim; id_calendario++) {
        // Verificando se o dia atual está entre os dias selecionados
        const [diaInfo] = await connection.query('SELECT dia_nome FROM calendario WHERE id_calendario = ?', [id_calendario]);
        const diaAtual = diaInfo[0].dia_nome;
        if (diasSelecionados.includes(diaAtual)) {
          // Buscando o id_modalidade correspondente à modalidade e categoria fornecidas
          const [modalidadeRow] = await connection.query('SELECT id_modalidade FROM modalidade WHERE nome_modalidade = ? AND categoria = ?', [nomeModalidade, categoria]);
          const idModalidade = modalidadeRow[0].id_modalidade;

          // Criar o objeto de treino
          const novoTreino = {
            id_modalidade: idModalidade,
            hora_inicio: horaInicio,
            hora_fim: horaTermino,
            id_calendario: id_calendario
          };
          diasTreino.push(novoTreino);

          totalTreinosAdicionados++; // Incrementando o total de treinos adicionados
        }
      }
    }

    // Inserir os treinos na base de dados
    for (let treino of diasTreino) {
      await connection.query('INSERT INTO treino SET ?', treino);
    }

    await connection.end();
    req.flash('info', `Novos treinos foram adicionados: ${totalTreinosAdicionados}`);
    console.log('Novos treinos foram adicionados:', totalTreinosAdicionados);
    
    res.redirect('/dia_treino');
  } catch (error) {
    console.error('Erro:', error);
    res.status(500).send('Internal Server Error' + error.message);
  }
};

// Esta função lida com a exclusão dos treinos da base de dados.
exports.deleteTreino = async (req, res) => {
  console.log("Dados recebidos para eliminar:", req.body);

  try {
    const connection = await connectDB();

    // Convertendo as datas fornecidas para o formato desejado (ID do calendário)
    const idCalendarioInicio = formatDate(req.body.data_inicio);
    const idCalendarioFim = formatDate(req.body.data_fim); // Se não houver data fim, use a mesma data de início

    if (!req.body.data_inicio || !req.body.data_fim) {
      req.flash('info', 'É necessário fornecer ambas as datas para eliminar o treino.');
      return res.redirect('/dia_treino');
    }

    if (idCalendarioInicio > idCalendarioFim) {
      req.flash('info', 'A data de início deve ser anterior à data de término.');
      return res.redirect('/dia_treino');
    }
    console.log(req.body.horaInicio,req.body.horaTermino);
    
    // Obtendo as horas de início e fim da solicitação
    const hora_inicio = req.body.horaInicio;
    const hora_fim = req.body.horaTermino;

    // Verificação da hora de início e fim
    if (hora_inicio == '' && hora_fim == '') {
      if (hora_inicio > hora_fim) {
        req.flash('info', 'A hora de início deve ser anterior à hora de término.');
        return res.redirect('/dia_treino');
      }
    } else {
      req.flash('info', 'Se deseja incluir horário na eliminação do treino, ambas as horas devem estar preenchidas.');
      return res.redirect('/dia_treino');
    }




    // Obtem os dias selecionados do formulário
    const diasSelecionados = req.body.dias_selecionados.split(',');
    console.log(diasSelecionados);

    // Dividindo a string modalidade_categoria em nome da modalidade e categoria
    const modalidadeCategoria = req.body.modalidade_categoria;
    const [nomeModalidade, categoria] = modalidadeCategoria.split(' - ');

    let totalTreinosExcluidos = 0;

    // Buscando o id_modalidade com base no nome da modalidade e categoria
    const [modalidadeRow] = await connection.query('SELECT id_modalidade FROM modalidade WHERE nome_modalidade = ? AND categoria = ?', [nomeModalidade, categoria]);
    const idModalidade = modalidadeRow[0].id_modalidade;

    // Verificando se id_calendario_fim está definido
    if (idCalendarioFim) {
      // Iterando sobre as datas entre id_calendario_inicio e id_calendario_fim
      for (let id_calendario = idCalendarioInicio; id_calendario <= idCalendarioFim; id_calendario++) {
        // Verificando se o dia atual está entre os dias selecionados
        const [diaInfo] = await connection.query('SELECT dia_nome FROM calendario WHERE id_calendario = ?', [id_calendario]);
    
        if (diaInfo && diaInfo.length > 0) {
          const diaAtual = diaInfo[0].dia_nome;
          if (diasSelecionados.includes(diaAtual)) {
            // Construindo a consulta SQL base
            let sqlQuery = 'DELETE FROM treino WHERE id_calendario = ? AND id_modalidade = ?';
            let params = [id_calendario, idModalidade];

            // Verificando se a hora de início e fim foram especificadas
            if (req.body.horaInicio && req.body.horaTermino) {
              sqlQuery += ' AND hora_inicio = ? AND hora_fim = ?';
              params.push(req.body.horaInicio, req.body.horaTermino);
            }

            // Excluindo os treinos do calendário para o dia atual e a modalidade/categoria selecionada
            const [result] = await connection.query(sqlQuery, params);
            totalTreinosExcluidos += result.affectedRows; // Adicionando o número de treinos excluídos ao total
          }
        } else {
            console.log(`Não há informações para o dia com id_calendario ${id_calendario}`);
        }
      }
    }

    await connection.end();
    req.flash('info', `Treinos excluídos com sucesso: ${totalTreinosExcluidos}`);
    console.log('Treinos excluídos com sucesso:', totalTreinosExcluidos);
    
    res.redirect('/dia_treino');
  } catch (error) {
    console.error('Erro:', error);
    res.status(500).send('Internal Server Error' + error.message);
  }
};
