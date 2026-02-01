import socket
import datetime
import mysql.connector
 
def conectar_base():
    try:
        conexao = mysql.connector.connect(
            host="localhost",
            user="root",
            password="",
            database="ginasio_"
        )
        return conexao, conexao.cursor()
    except mysql.connector.Error as e:
        print('Erro ao conectar à base de dados:', e)
        raise

def fechar_conexao(conexao, cursor):
    try:
        if conexao.is_connected():
            cursor.close()
            conexao.close()
    except mysql.connector.Error as e:
        print("Erro ao fechar a conexão:", e)
        raise

def obter_id_calendario(cursor, data_atual):
    cursor.execute("SELECT id_calendario FROM calendario WHERE db_data = %s", (data_atual,))
    resultado = cursor.fetchone()
    print('id_calendario:', resultado)
    if resultado:
        return resultado[0]
    else:
        return None
    
def verificar_dia_de_treino(cursor, id_calendario):
    try:
        cursor.execute("SELECT id_treino FROM treino WHERE id_calendario = %s", (id_calendario,))
        id_treino = cursor.fetchall()
        print('id_treino', id_treino)
        if id_treino:
            return id_treino[0]
        else:
            print('Não é dia de treino ou não está no horário de abertura')
            return None
    except Exception as e:
        print(f"Erro ao verificar dia de treino: {e}")
        return None


# Função para verificar se o sócio tem o pagamento em dia
def verificar_status_pago(id_socio, cursor):
    try:
        print('id_socio:',id_socio)
        cursor.execute(
            "SELECT status_pagamento FROM pagamento WHERE id_socio = %s ORDER BY data_pagamento DESC LIMIT 1",(id_socio,))
        status_pagamento = cursor.fetchone()
        print('status_pagamento:', status_pagamento)

        if status_pagamento[0] == 'pago':
            print('pago')
            return True
        else:
            print('pendente')
            return False
    except Exception as e:
        print(f"Erro ao verificar status de pagamento: {e}")
        return False

def verificar_associacao_socio_treino(id_socio, cursor):
    try:
        agora = datetime.datetime.now().time()
        print('id_socio:', id_socio)
        cursor.execute("""SELECT * FROM socio_treino st 
                        JOIN treino t ON st.id_treino = t.id_treino 
                        WHERE st.id_socio = %s AND %s BETWEEN t.hora_inicio AND t.hora_fim""",
                       (id_socio, agora))
        associacoes_existentes = cursor.fetchall()
        if associacoes_existentes:
            print('Associacoes existentes:', associacoes_existentes)
            return True
        else:
            print('Não existe associação entre o sócio e o treino no horário atual')
            return False
    except Exception as e:
        print(f"Erro ao verificar associação socio-treino: {e}")
        return False
    

def verificar_associacao_treinador_treino(id_treinador, cursor):
    try:
        agora = datetime.datetime.now().time()
        print('id_treinador:', id_treinador)
        cursor.execute("""SELECT * FROM treinador_treino tt 
                        JOIN treino t ON tt.id_treino = t.id_treino 
                        WHERE tt.id_treinador = %s AND %s BETWEEN t.hora_inicio AND t.hora_fim""",
                       (id_treinador, agora))
        associacoes_existentes = cursor.fetchall()
        if associacoes_existentes:
            print('Associacoes existentes:', associacoes_existentes)
            return True
        else:
            print('Não existe associação entre o treinador e o treino no horário atual')
            return False
    except Exception as e:
        print(f"Erro ao verificar associação treinador-treino: {e}")
        return False


def registrar_entrada_saida_socio(id_socio, cursor,conexao):
    try:
        print(registrar_entrada_saida_socio)
        data_hora_atual = datetime.datetime.now()
        data_atual = data_hora_atual.date()

        cursor.execute("SELECT id_calendario FROM calendario WHERE db_data = %s", (data_atual,))
        id_calendario = cursor.fetchone()

        # Verifica se já existe um registro em aberto para o sócio na data atual
        cursor.execute(
            "SELECT id_registro FROM registro_de_acesso WHERE id_socio = %s AND data_hora_saida IS NULL",
            (id_socio,))
        registro_existente = cursor.fetchone()

        if registro_existente:
            # Saída registrada
            cursor.execute("UPDATE registro_de_acesso SET data_hora_saida = %s WHERE id_registro = %s",
                            (data_hora_atual, registro_existente[0]))
            print('Saída registrada com sucesso. ID Presença:', registro_existente[0])
        else:
            # Nova entrada registrada
            cursor.execute(
                "INSERT INTO registro_de_acesso (id_socio, id_calendario, data_hora_entrada) VALUES (%s, %s, %s)",
                (id_socio, id_calendario[0], data_hora_atual))
            id_inserido = cursor.lastrowid  # Obtemos o ID da última inserção
            print('Entrada registrada com sucesso. ID Presença:', id_inserido)

        conexao.commit()

    except Exception as e:
        print(f"Erro ao registrar entrada/saída: {e}")


def registrar_entrada_saida_treinador(id_treinador, cursor,conexao):
    try:
        print(registrar_entrada_saida_treinador)
        data_hora_atual = datetime.datetime.now()
        data_atual = data_hora_atual.date()

        cursor.execute("SELECT id_calendario FROM calendario WHERE db_data = %s", (data_atual,))
        id_calendario = cursor.fetchone()

        # Verifica se já existe um registro em aberto para o sócio na data atual
        cursor.execute(
            "SELECT id_registro FROM registro_de_acesso WHERE id_treinador = %s AND data_hora_saida IS NULL",
            (id_treinador,))
        registro_existente = cursor.fetchone()

        if registro_existente:
            # Saída registrada
            cursor.execute("UPDATE registro_de_acesso SET data_hora_saida = %s WHERE id_registro = %s",
                            (data_hora_atual, registro_existente[0]))
            print('Saída registrada com sucesso. ID Presença:', registro_existente[0])
        else:
            # Nova entrada registrada
            cursor.execute(
                "INSERT INTO registro_de_acesso (id_treinador, id_calendario, data_hora_entrada) VALUES (%s, %s, %s)",
                (id_treinador, id_calendario[0], data_hora_atual))
            id_inserido = cursor.lastrowid  # Obtemos o ID da última inserção
            print('Entrada registrada com sucesso. ID Presença:', id_inserido)

        conexao.commit()

    except Exception as e:
        print(f"Erro ao registrar entrada/saída: {e}") 


# Função para obter o estado de acesso com base na tag do sócio ou do treinador
def obter_estado_acesso(tag, cursor):
    try:
        cursor.execute("SELECT id FROM socio WHERE tag_id = %s", (tag,))
        id_socio = cursor.fetchone()
        print('id_socio:', id_socio)
        
        data_hora_atual = datetime.datetime.now()
        data_atual = data_hora_atual.date()
        cursor.execute("SELECT id_calendario FROM calendario WHERE db_data = %s", (data_atual,))
        id_calendario = cursor.fetchone()
        
        if id_socio:
            if id_calendario:
                id_treino = verificar_dia_de_treino(cursor, id_calendario[0])
                if id_treino and verificar_associacao_socio_treino(id_socio[0], cursor):
                    status_pago = verificar_status_pago(id_socio[0], cursor)
                    if status_pago:
                        return 'abrir', id_socio[0],1
                    else:
                        return 'fechar', None,0
                else:
                    print('O sócio não está associado a este dia de treino ou não é permitido neste horário.')
                    return 'fechar', None,0
            else:
                print('A data atual não está presente na tabela calendario.')
                return 'fechar', None,0
        else:
            # Se a tag não estiver associada a um sócio, verifique na tabela de treinadores
            cursor.execute("SELECT id_treinador FROM treinador WHERE tag_id = %s", (tag,))
            id_treinador = cursor.fetchone()
            if id_treinador:
                if id_calendario:
                    id_treino = verificar_dia_de_treino(cursor, id_calendario[0])
                    if id_treino and verificar_associacao_treinador_treino(id_treinador[0], cursor):
                        return 'abrir', id_treinador[0],2  # Retorne 'abrir' e o id do treinador indicando acesso permitido para treinador
                    else:
                        print('O Treiandor não está associado a este dia de treino ou não é permitido neste horário.')
                        return 'fechar', None,0
                else:
                    print('A data atual não está presente na tabela calendario.')
                    return 'fechar', None,0
            else:
                print('Nem um sócio nem um treinador encontrado com a tag fornecida.')
                return 'fechar', None,0
    except Exception as e:
        print(f"Erro ao verificar estado de acesso: {e}")
        return 'erro', None



def main():
    # Criação de um servidor socket TCP/IP
    host = 'ip'
    port = 12345
    server_socket = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    server_socket.bind((host, port))
    server_socket.listen(1)

    print(f"Aguardando conexões em {host}:{port}")  

    while True:
        client_socket, addr = server_socket.accept()
        print(f"Conexão recebida de {addr}")

        data = client_socket.recv(1024).decode('utf-8').strip()
        tag = data.split('\n')[0]
        print('tag:', tag)

        conexao, cursor = conectar_base()

        resposta, id,number = obter_estado_acesso(tag, cursor)
        client_socket.send(resposta.encode('utf-8'))

        if resposta == 'abrir' and id is not None and number == 1:
            registrar_entrada_saida_socio(id, cursor,conexao)

        if resposta == 'abrir' and id is not None and number == 2:
            registrar_entrada_saida_treinador(id, cursor,conexao)

        fechar_conexao(conexao, cursor)
        client_socket.close()

main()
