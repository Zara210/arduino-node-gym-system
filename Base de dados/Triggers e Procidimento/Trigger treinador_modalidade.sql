-- Criação do Trigger exclui_relacao_treinador_modalidade
DELIMITER //
CREATE TRIGGER exclui_relacao_treinador_modalidade
AFTER DELETE ON treinador_modalidade
FOR EACH ROW
BEGIN
    -- Exclui as relações correspondentes na tabela socio_treino 
    DELETE tt FROM treinador_treino tt
    JOIN treino t ON tt.id_treino = t.id_treino
    WHERE tt.id_treinador = OLD.id_treinador AND t.id_modalidade = OLD.id_modalidade;
END;
//
DELIMITER ;


DELIMITER //

-- Criação do Trigger adiciona_relacao_treinador_modalidade
CREATE TRIGGER adiciona_relacao_treinador_modalidade
AFTER INSERT ON treinador_modalidade
FOR EACH ROW
BEGIN
    -- Adiciona as relações correspondentes na tabela treinador_treino 
    INSERT INTO treinador_treino (id_treinador, id_treino)
    SELECT tm.id_treinador, t.id_treino
    FROM treinador_modalidade tm
    JOIN treino t ON tm.id_modalidade = t.id_modalidade
    WHERE tm.id_treinador = NEW.id_treinador AND tm.id_modalidade = NEW.id_modalidade;
END;
//

DELIMITER ;

DELIMITER //

-- Criação do Trigger atualiza_relacao_treinadormodalidade
CREATE TRIGGER atualiza_relacao_treinadormodalidade
AFTER UPDATE ON treinador_modalidade
FOR EACH ROW
BEGIN
    -- Remover relações antigas na tabela treinador_treino
    DELETE FROM treinador_treino
    WHERE id_treinador = OLD.id_treinador AND id_treino IN (
        SELECT t.id_treino
        FROM treino t
        WHERE t.id_modalidade = OLD.id_modalidade
    );

    -- Adicionar novas relações na tabela treinador_treino
    INSERT INTO treinador_treino (id_treinador, id_treino)
    SELECT NEW.id_treinador, t.id_treino
    FROM treino t
    WHERE t.id_modalidade = NEW.id_modalidade;
END;
//

DELIMITER ;
