-- Criação do Trigger exclui_relacao_sociomodalidade
DELIMITER //
CREATE TRIGGER exclui_relacao_sociomodalidade
AFTER DELETE ON socio_modalidade
FOR EACH ROW
BEGIN
    -- Exclui as relações correspondentes na tabela socio_treino 
    DELETE st FROM socio_treino st
    JOIN treino t ON st.id_treino = t.id_treino
    WHERE st.id_socio = OLD.id_socio AND t.id_modalidade = OLD.id_modalidade;
END;
//
DELIMITER ;

DELIMITER //



DELIMITER //

-- Criação do Trigger adiciona_relacao_sociomodalidade
CREATE TRIGGER adiciona_relacao_sociomodalidade
AFTER INSERT ON socio_modalidade
FOR EACH ROW
BEGIN
    -- Adiciona as relações correspondentes na tabela socio_treino 
    INSERT INTO socio_treino (id_socio, id_treino)
    SELECT sm.id_socio, t.id_treino
    FROM socio_modalidade sm
    JOIN treino t ON sm.id_modalidade = t.id_modalidade
    WHERE sm.id_socio = NEW.id_socio AND sm.id_modalidade = NEW.id_modalidade;
END;
//

DELIMITER ;

DELIMITER //

-- Criação do Trigger atualiza_relacao_sociomodalidade
CREATE TRIGGER atualiza_relacao_sociomodalidade
AFTER UPDATE ON socio_modalidade
FOR EACH ROW
BEGIN
    -- Remover relações antigas na tabela socio_treino
    DELETE FROM socio_treino
    WHERE id_socio = OLD.id_socio AND id_treino IN (
        SELECT t.id_treino
        FROM treino t
        WHERE t.id_modalidade = OLD.id_modalidade
    );

    -- Adicionar novas relações na tabela socio_treino
    INSERT INTO socio_treino (id_socio, id_treino)
    SELECT NEW.id_socio, t.id_treino
    FROM treino t
    WHERE t.id_modalidade = NEW.id_modalidade;
END;
//

DELIMITER ;


