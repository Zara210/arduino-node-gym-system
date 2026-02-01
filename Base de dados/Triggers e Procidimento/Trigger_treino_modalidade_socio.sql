DELIMITER //
-- Criação do Trigger adiciona_treino_para_modalidade
CREATE TRIGGER adiciona_treino_para_modalidade
AFTER INSERT ON treino
FOR EACH ROW
BEGIN
-- Adiciona as relações correspondentes na tabela socio_treino 
    INSERT INTO socio_treino (id_socio, id_treino)
    SELECT sm.id_socio, NEW.id_treino
    FROM socio_modalidade sm
    WHERE sm.id_modalidade = NEW.id_modalidade;
END;
//

DELIMITER ;


DELIMITER //

CREATE TRIGGER atualiza_treino_para_modalidade
AFTER UPDATE ON treino
FOR EACH ROW
BEGIN
    DELETE FROM socio_treino
    WHERE id_treino = OLD.id_treino;

    INSERT INTO socio_treino (id_socio, id_treino)
    SELECT sm.id_socio, NEW.id_treino
    FROM socio_modalidade sm
    WHERE sm.id_modalidade = NEW.id_modalidade;
END;
//

DELIMITER ;


DELIMITER //

CREATE TRIGGER exclui_treino_para_modalidade
AFTER DELETE ON treino
FOR EACH ROW
BEGIN
    DELETE FROM socio_treino
    WHERE id_treino = OLD.id_treino;
END;
//

DELIMITER ;

