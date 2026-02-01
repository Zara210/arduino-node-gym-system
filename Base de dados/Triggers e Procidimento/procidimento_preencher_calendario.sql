-- Altera a configuração de localização para exibição de datas e horas em português
SET lc_time_names = 'pt_PT';

-- Muda o delimitador temporariamente para criar o procedimento armazenado
DELIMITER //

CREATE PROCEDURE preencher_calendario(IN startdate DATE, IN stopdate DATE)
BEGIN
    DECLARE currentdate DATE;

    DELETE FROM calendario;

    SET currentdate = startdate;

    WHILE currentdate < stopdate DO
        INSERT INTO calendario (id_calendario, db_data, ano, mes, dia, trimestre, semana, dia_nome, mes_nome, dia_util)
        VALUES (
            YEAR(currentdate)*10000+MONTH(currentdate)*100 + DAY(currentdate),
            currentdate,
            YEAR(currentdate),
            MONTH(currentdate),
            DAY(currentdate),
            QUARTER(currentdate),
            WEEKOFYEAR(currentdate),
            DATE_FORMAT(currentdate,'%W'),
            DATE_FORMAT(currentdate,'%M'),
            CASE WHEN DAYOFWEEK(currentdate) BETWEEN 2 AND 6 THEN TRUE ELSE FALSE END
        );

        SET currentdate = ADDDATE(currentdate, INTERVAL 1 DAY);
    END WHILE;
END //

-- Restaura o delimitador padrão
DELIMITER ;



SET lc_time_names = 'pt_PT';
CALL preencher_calendario('2024-01-01', '2024-12-31'); -- Substitua as datas conforme necessário
OPTIMIZE TABLE calendario;
