 -- Tabela para Códigos Postais
CREATE TABLE codigo_postal (
    codigo_postal VARCHAR(10) PRIMARY KEY,
    cidade VARCHAR(255),
    distrito VARCHAR(255)
);

-- Tabela para Calendário
CREATE TABLE calendario (
    id_calendario INTEGER PRIMARY KEY, 
    db_data DATE NOT NULL,
    ano INTEGER NOT NULL,
    mes INTEGER NOT NULL,
    dia INTEGER NOT NULL,
    trimestre INTEGER NOT NULL,
    semana INTEGER NOT NULL,
    dia_nome VARCHAR(9) NOT NULL,
    mes_nome VARCHAR(9) NOT NULL,
    dia_util BOOLEAN NOT NULL, 
    UNIQUE td_amd_idx (ano, mes, dia),
    UNIQUE td_dbdate_idx (db_data)
);


-- Tabela para socios
CREATE TABLE socio (
    id INT PRIMARY KEY AUTO_INCREMENT,
    tag_id VARCHAR(50) UNIQUE,
    primeiro_nome VARCHAR(255) NOT NULL,
    ultimo_nome VARCHAR(255) NOT NULL,
    codigo_postal VARCHAR(25),
    data_nascimento DATE,
    idade INT,
    numero_telemovel INT,
    FOREIGN KEY (codigo_postal) REFERENCES codigo_postal(codigo_postal) ON DELETE SET NULL
);

-- Tabela para Treinadores
CREATE TABLE treinador (
    id_treinador INT PRIMARY KEY AUTO_INCREMENT,
    tag_id VARCHAR(50) UNIQUE,
    primeiro_nome VARCHAR(255) NOT NULL,
    ultimo_nome VARCHAR(255) NOT NULL,
    especialidade VARCHAR(255),
    codigo_postal VARCHAR(25),
    data_nascimento DATE,
    idade INT,
    n_telemovel INT,
    FOREIGN KEY (codigo_postal) REFERENCES codigo_postal(codigo_postal) ON DELETE SET NULL
);


-- Tabela para Registro de Acesso
CREATE TABLE registro_de_acesso (
    id_registro INT PRIMARY KEY AUTO_INCREMENT,
    id_socio INT,
    id_treinador INT, 
    id_calendario INT,
    data_hora_entrada DATETIME,
    data_hora_saida DATETIME,
    FOREIGN KEY (id_socio) REFERENCES socio(id) ON DELETE CASCADE,
    FOREIGN KEY (id_calendario) REFERENCES calendario(id_calendario) ON DELETE CASCADE,
    FOREIGN KEY (id_treinador) REFERENCES treinador(id_treinador) ON DELETE CASCADE 
);

-- Tabela para Pagamentos
CREATE TABLE pagamento (
    id_pagamento INT PRIMARY KEY AUTO_INCREMENT,
    id_socio INT,
    data_pagamento DATE NOT NULL,
    data_vencimento DATE DEFAULT NULL,
    valor DECIMAL(10, 2) NOT NULL,
    status_pagamento ENUM('pendente', 'pago') DEFAULT 'pendente',
    metodo_pagamento VARCHAR(50),
    FOREIGN KEY (id_socio) REFERENCES socio(id) ON DELETE CASCADE
);

-- Tabela para Modalidades
CREATE TABLE modalidade (
    id_modalidade INT PRIMARY KEY AUTO_INCREMENT,
    nome_modalidade VARCHAR(255) NOT NULL,
    categoria VARCHAR(255) NOT NULL,
    descricao_modalidade TEXT,
    cor VARCHAR(255)
);

-- Tabela para Treinos
CREATE TABLE treino (
    id_treino INT PRIMARY KEY AUTO_INCREMENT,
    id_modalidade INT,
    hora_inicio TIME NOT NULL,
    hora_fim TIME NOT NULL,
    id_calendario INT NOT NULL,
    FOREIGN KEY (id_calendario) REFERENCES calendario(id_calendario)ON DELETE CASCADE,
    FOREIGN KEY (id_modalidade) REFERENCES modalidade(id_modalidade) ON DELETE CASCADE
);



-- Tabela para Associação entre Membros e Treinos
CREATE TABLE socio_treino (
    id_socio INT,
    id_treino INT,
    PRIMARY KEY (id_socio, id_treino),
    FOREIGN KEY (id_socio) REFERENCES socio(id) ON DELETE CASCADE,
    FOREIGN KEY (id_treino) REFERENCES treino(id_treino) ON DELETE CASCADE
);

-- Tabela para Associação entre Membros e Modalidades
CREATE TABLE socio_modalidade (
    id_socio INT,
    id_modalidade INT,
    PRIMARY KEY (id_socio, id_modalidade),
    FOREIGN KEY (id_socio) REFERENCES socio(id) ON DELETE CASCADE,
    FOREIGN KEY (id_modalidade) REFERENCES modalidade(id_modalidade) ON DELETE CASCADE
);

-- Tabela para Associação entre Treinadores e Treinos
CREATE TABLE treinador_treino (
    id_treinador INT,
    id_treino INT,
    PRIMARY KEY (id_treinador, id_treino),
    FOREIGN KEY (id_treinador) REFERENCES treinador(id_treinador) ON DELETE CASCADE,
    FOREIGN KEY (id_treino) REFERENCES treino(id_treino) ON DELETE CASCADE
);

-- Tabela para Associação entre Treinadores e Modalidades
CREATE TABLE treinador_modalidade (
    id_treinador INT,
    id_modalidade INT,
    PRIMARY KEY (id_treinador, id_modalidade),
    FOREIGN KEY (id_treinador) REFERENCES treinador(id_treinador) ON DELETE CASCADE,
    FOREIGN KEY (id_modalidade) REFERENCES modalidade(id_modalidade) ON DELETE CASCADE
);



