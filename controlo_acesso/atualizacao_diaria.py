import mysql.connector
from datetime import date, datetime
import pandas as pd

def calcular_idade(data_nascimento):
    data_nascimento = datetime.strptime(data_nascimento, "%Y-%m-%d").date()
    data_atual = date.today()
    idade = data_atual.year - data_nascimento.year - ((data_atual.month, data_atual.day) < (data_nascimento.month, data_nascimento.day))
    return idade

def atualizar_idade_socios(cursor):
    try:
        cursor.execute("SELECT id, data_nascimento FROM socio")
        resultados = cursor.fetchall()

        for id_socio, data_nascimento in resultados:
            idade = calcular_idade(str(data_nascimento))
            cursor.execute('UPDATE socio SET idade = %s WHERE id = %s', (idade, id_socio))
            print(f"Sócio {id_socio}: Idade atualizada para {idade} anos")
    
    except mysql.connector.Error as err:
        print(f"Erro ao atualizar idade dos sócios: {err}")
        raise

def verificar_e_atualizar_pagamentos(cursor):
    try:
        data_hoje = date.today()
        print("Data de hoje:", data_hoje)

        cursor.execute("SELECT id_pagamento, id_socio FROM pagamento WHERE data_vencimento <= %s AND status_pagamento = 'pago'", (data_hoje,))
        pagamentos_a_atualizar = cursor.fetchall()

        for id_pagamento, id_socio in pagamentos_a_atualizar:
            cursor.execute("UPDATE pagamento SET status_pagamento = 'pendente' WHERE id_pagamento = %s", (id_pagamento,))
            print(f"Pagamento atualizado para 'pendente' para o sócio com ID {id_socio} (ID Pagamento: {id_pagamento})")
    
    except mysql.connector.Error as err:
        print(f"Erro ao atualizar pagamentos: {err}")
        raise

def exportar_registros_hoje_para_excel(cursor):
    try:
        data_hoje = date.today()
        data_hoje_str = data_hoje.strftime("%Y_%m_%d")
        arquivo_excel = f"registros_acesso_{data_hoje_str}.xlsx"
        data_hoje_int = int(data_hoje.strftime("%Y%m%d"))
        print("Exportando registros com data de entrada de hoje:", data_hoje_int)

        query = """
        SELECT ra.id_registro, ra.id_socio, ra.id_treinador, s.primeiro_nome AS socio_primeiro_nome, s.ultimo_nome AS socio_ultimo_nome, 
               t.primeiro_nome AS treinador_primeiro_nome, t.ultimo_nome AS treinador_ultimo_nome, ra.data_hora_entrada, ra.data_hora_saida
        FROM registro_de_acesso ra
        LEFT JOIN socio s ON ra.id_socio = s.id
        LEFT JOIN treinador t ON ra.id_treinador = t.id_treinador
        WHERE DATE_FORMAT(ra.data_hora_entrada, '%Y%m%d') = %s
        """
        cursor.execute(query, (data_hoje_int,))
        registros = cursor.fetchall()

        if registros:
            colunas = ["id_registro", "id_socio", "id_treinador", "primeiro_nome", "ultimo_nome", "data_hora_entrada", "data_hora_saida"]
            data = []
            for registro in registros:
                if registro[1]:  # Se id_socio não for None
                    primeiro_nome = registro[3]
                    ultimo_nome = registro[4]
                else:  # Se id_treinador não for None
                    primeiro_nome = registro[5]
                    ultimo_nome = registro[6]
                
                data.append([registro[0], registro[1] or '', registro[2] or '', primeiro_nome, ultimo_nome, registro[7], registro[8]])
            
            df = pd.DataFrame(data, columns=colunas)
            df.to_excel(arquivo_excel, index=False)
            print(f"Registros exportados com sucesso para {arquivo_excel}")
        else:
            print("Nenhum registro encontrado com data de entrada de hoje.")
    
    except mysql.connector.Error as err:
        print(f"Erro ao exportar registros: {err}")
        raise

def main():
    try:
        print("Conectando à base de dados...")
        with mysql.connector.connect(host="localhost", user="root", password="", database="ginasio_") as conexao:
            print("Conexão bem-sucedida!")
            with conexao.cursor() as cursor: 
                atualizar_idade_socios(cursor)
                verificar_e_atualizar_pagamentos(cursor)
                exportar_registros_hoje_para_excel(cursor)
                conexao.commit()

    except mysql.connector.Error as err:
        print(f"Erro MySQL: {err}")

if __name__ == "__main__":
    main()
