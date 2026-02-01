// Inclusão de bibliotecas necessárias
#include <SPI.h>
#include <MFRC522.h>
#include <WiFiEsp.h>
#include "SoftwareSerial.h"

// Definição de pinos
#define RST_PIN     9
#define SS_PIN      10
#define relayPin    7  
#define yellowPin   6  
#define greenPin    3  
#define redPin      2   
#define buzzerPin      8   


// Instância do leitor RFID
MFRC522 mfrc522(SS_PIN, RST_PIN);

// Instância para comunicação serial com o ESP8266
SoftwareSerial softserial(4, 5);  


// Conexao a rede WiFi
char ssid[] = "***"; // pap
char pass[] = "***"; // palavra-passe
char server[] = "********"; // ip-servidor  
int port = 5000; // porta;


WiFiEspClient client;

void setup() {
  Serial.begin(9600);
  softserial.begin(9600);

  pinMode(buzzerPin, OUTPUT);
  pinMode(relayPin, OUTPUT);
  pinMode(yellowPin, OUTPUT);
  pinMode(greenPin, OUTPUT);
  pinMode(redPin, OUTPUT);
  digitalWrite(buzzerPin, HIGH);
  WiFi.init(&softserial);
  SPI.begin();
  mfrc522.PCD_Init();
  conectarWiFi();
}

void loop() {
  if (WiFi.status() != WL_CONNECTED) {
    digitalWrite(yellowPin, HIGH);
    conectarWiFi();
  }

  String rfidData = readRFID();

  if (rfidData.length() > 0) {
    digitalWrite(buzzerPin, LOW);
    delay(175);
    digitalWrite(buzzerPin, HIGH);
    digitalWrite(yellowPin, HIGH);
    if (client.connect(server, port)) {
      Serial.println("Conectado ao servidor");
      delay(600);
      digitalWrite(yellowPin, LOW);
      client.print(rfidData + "\n");
      Serial.println("Dados enviados para o servidor");
      delay(600);
      if (client.available()) {
        controlarLeitorComRelay();
      }
      client.stop();
    } else {
      digitalWrite(yellowPin, LOW);
      delay(600);
      Serial.println("Falha ao conectar ao servidor");
      digitalWrite(yellowPin, HIGH);
      digitalWrite(buzzerPin, LOW);
      delay(1000);
      digitalWrite(yellowPin, LOW);
      digitalWrite(buzzerPin, HIGH);
    }
  }
}

void conectarWiFi() {
  while (WiFi.status() != WL_CONNECTED) {
    Serial.print("Conectando ao WPA SSID: ");
    Serial.println(ssid);
    WiFi.begin(ssid, pass);
    delay(1000);
  }
  digitalWrite(yellowPin, LOW); 
  Serial.println("Conectado ao Wi-Fi");
}

String readRFID() {
  if (mfrc522.PICC_IsNewCardPresent() && mfrc522.PICC_ReadCardSerial()) {
    Serial.println("Tag detetada");
    String uid = "";
    for (byte i = 0; i < mfrc522.uid.size; i++) {
      uid += String(mfrc522.uid.uidByte[i], HEX);
    }
    Serial.println(uid);
    mfrc522.PICC_HaltA();
    mfrc522.PCD_StopCrypto1();
    
    // Verifica se a string não está vazia
    if (uid.length() > 0) {
      return uid;
    }
  }
  return "";  // Retorna uma string vazia se nenhum cartão for detectado
}

void controlarLeitorComRelay() {
  String comando = client.readStringUntil('\n');
  if (comando == "fechar") {
    digitalWrite(relayPin, LOW);
    digitalWrite(redPin, HIGH);
    digitalWrite(buzzerPin, LOW);
    delay(2000);
    Serial.println("Fechado");
    digitalWrite(redPin, LOW);
    digitalWrite(buzzerPin, HIGH);
  } else if (comando == "abrir") {
    digitalWrite(relayPin, HIGH);
    digitalWrite(greenPin, HIGH);
    Serial.println("Aberto");
    delay(2000);
    digitalWrite(relayPin, LOW);
    digitalWrite(greenPin, LOW);
  }
}
