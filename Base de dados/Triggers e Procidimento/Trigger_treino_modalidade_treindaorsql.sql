DELIMITER //

CREATE TRIGGER adiciona_treino_para_modalidade_treinador
AFTER INSERT ON treino
FOR EACH ROW
BEGIN
    INSERT INTO treinador_treino (id_treinador, id_treino)
    SELECT tm.id_treinador, NEW.id_treino
    FROM treinador_modalidade tm
    WHERE tm.id_modalidade = NEW.id_modalidade;
END;
//

DELIMITER ;

DELIMITER //

CREATE TRIGGER atualiza_treino_para_modalidade_treinador
AFTER UPDATE ON treino
FOR EACH ROW
BEGIN
    DELETE FROM treinador_treino
    WHERE id_treino = OLD.id_treino;

    INSERT INTO treinador_treino (id_treinador, id_treino)
    SELECT tm.id_treinador, NEW.id_treino
    FROM treinador_modalidade tm
    WHERE tm.id_modalidade = NEW.id_modalidade;
END;
//

DELIMITER ;

DELIMITER //

CREATE TRIGGER exclui_treino_para_modalidade_treinador
AFTER DELETE ON treino
FOR EACH ROW
BEGIN
    DELETE FROM treinador_treino
    WHERE id_treino = OLD.id_treino;
END;
//

DELIMITER ;
