# Sistema de Controlo de Acesso FID-CE22

![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Python](https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-00000F?style=for-the-badge&logo=mysql&logoColor=white)
![Arduino](https://img.shields.io/badge/Arduino-00979D?style=for-the-badge&logo=arduino&logoColor=white)

Este projeto foi desenvolvido como **Prova de Aptidão Profissional (PAP)** para o curso de Técnico de Gestão e Programação de Sistemas Informáticos. É um ecossistema completo para gestão de ginásios, integrando hardware para controlo de portas e software para gestão administrativa.

---

## Tecnologias Utilizadas

* **Interface Web:** Node.js, Express, EJS, HTML5, CSS3.
* **Backend & Automação:** Python (Sockets TCP/IP para comunicação em tempo real).
* **Base de Dados:** MySQL (Triggers e Procedures para automação de lógica de negócio).
* **Hardware:** Arduino Uno, ESP8266 (WiFi), RFID RC522.

---

## Estrutura do Repositório

* `/Arduino`: Código-fonte (.ino) para o microcontrolador.
* `/Base de dados`: Scripts SQL, Triggers e Procedures.
* `/Interface_grafica`: Aplicação web completa em Node.js.
* `/controlo_acesso`: Scripts Python para processamento de sockets e tarefas diárias.

---

##  Como Testar o Projeto

### 1. Base de Dados (MySQL)
1.  Certificar que tem o **XAMPP** (Apache e MySQL) ativo.
2.  Importa o ficheiro `base_de_dados_v2.sql` no phpMyAdmin.
3.  Executa o procedimento `preencher_calendario` para inicializar os horários.

### 2. Interface de Gestão (Node.js)
1.  Navega até `Interface_grafica/App-main-main`.
2.  Cria um ficheiro `.env` com as credenciais da BD.
3.  Executa:
    ```bash
    npm install
    npm start
    ```
4.  Aceda a `http://localhost:3000`.

### 3. Servidor de Acesso (Python)
1.  Instala a dependência: `pip install mysql-connector-python`.
2.  Configura o IP/Porta no ficheiro `controlo_acesso.py`.
3.  Executa: `python controlo_acesso.py`.

### 4. Hardware (Arduino)
1.  No código `main.ino`, configura o teu `ssid`, `pass` e o IP do servidor Python.
2.  Faz o upload para o Arduino.
3.  **Feedback Visual:** LED Verde (Autorizado), LED Vermelho (Negado).

---

## Funcionalidades em Destaque
* **Automação Diária:** Script Python que atualiza idades e exporta relatórios para Excel.
* **Inteligência na BD:** Triggers que vinculam sócios a treinos automaticamente.
* **Segurança:** Verificação em tempo real de pagamentos e horários via Socket.

---
**Miguel Zara** *Técnico de Gestão e Programação de Sistemas Informáticos (2021/2024)*
