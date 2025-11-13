/**
 * ESP32 Solar Panel Monitor
 * Mengirim data sensor ke Cloudflare Workers backend
 *
 * Hardware Requirements:
 * - ESP32 Development Board
 * - Voltage Sensor (0-25V)
 * - Current Sensor (ACS712 or similar)
 * - Light Sensor (BH1750 or LDR)
 * - Temperature Sensor (DHT22 or DS18B20)
 */

#include <WiFi.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>

// WiFi Configuration
const char* ssid = "YOUR_WIFI_SSID";
const char* password = "YOUR_WIFI_PASSWORD";

// Backend Configuration
const char* backendUrl = "https://your-worker.workers.dev/api/sensor-data";

// Sensor Pins
#define VOLTAGE_PIN 34      // ADC1_CH6
#define CURRENT_PIN 35      // ADC1_CH7
#define LIGHT_PIN 32        // ADC1_CH4
#define TEMP_PIN 33         // ADC1_CH5

// Calibration Constants
#define VOLTAGE_FACTOR 5.0      // Voltage divider factor
#define CURRENT_FACTOR 0.185    // ACS712-5A: 185mV/A
#define LIGHT_FACTOR 1.0        // LDR to Lux conversion
#define TEMP_FACTOR 0.1         // Temperature sensor factor

// Timing
const unsigned long SEND_INTERVAL = 2000; // 2 seconds
unsigned long lastSendTime = 0;

void setup() {
  Serial.begin(115200);
  delay(1000);

  Serial.println("\n=================================");
  Serial.println("ESP32 Solar Panel Monitor");
  Serial.println("=================================\n");

  // Initialize WiFi
  connectWiFi();

  // Initialize sensor pins
  pinMode(VOLTAGE_PIN, INPUT);
  pinMode(CURRENT_PIN, INPUT);
  pinMode(LIGHT_PIN, INPUT);
  pinMode(TEMP_PIN, INPUT);

  Serial.println("✅ System Initialized");
  Serial.println("📡 Sending data every 2 seconds...\n");
}

void loop() {
  // Check WiFi connection
  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("❌ WiFi disconnected! Reconnecting...");
    connectWiFi();
  }

  // Send data at specified interval
  if (millis() - lastSendTime >= SEND_INTERVAL) {
    sendSensorData();
    lastSendTime = millis();
  }

  delay(100);
}

void connectWiFi() {
  Serial.print("📶 Connecting to WiFi");
  WiFi.begin(ssid, password);

  int attempts = 0;
  while (WiFi.status() != WL_CONNECTED && attempts < 20) {
    delay(500);
    Serial.print(".");
    attempts++;
  }

  if (WiFi.status() == WL_CONNECTED) {
    Serial.println("\n✅ WiFi Connected!");
    Serial.print("📍 IP Address: ");
    Serial.println(WiFi.localIP());
    Serial.print("📶 Signal Strength: ");
    Serial.print(WiFi.RSSI());
    Serial.println(" dBm\n");
  } else {
    Serial.println("\n❌ WiFi Connection Failed!");
  }
}

float readVoltage() {
  int rawValue = analogRead(VOLTAGE_PIN);
  // ESP32 ADC: 0-4095 for 0-3.3V
  float voltage = (rawValue / 4095.0) * 3.3 * VOLTAGE_FACTOR;
  return voltage;
}

float readCurrent() {
  int rawValue = analogRead(CURRENT_PIN);
  float voltage = (rawValue / 4095.0) * 3.3;

  // ACS712: Vout = 2.5V at 0A
  // Sensitivity: 185mV/A for 5A module
  float current = (voltage - 2.5) / CURRENT_FACTOR;

  // Ensure non-negative current
  if (current < 0) current = 0;

  return current;
}

int readLightIntensity() {
  int rawValue = analogRead(LIGHT_PIN);
  // Simple LDR to Lux conversion (calibrate based on your sensor)
  int lux = map(rawValue, 0, 4095, 0, 1000);
  return lux;
}

float readTemperature() {
  int rawValue = analogRead(TEMP_PIN);
  // Simple temperature sensor (LM35: 10mV/°C)
  float voltage = (rawValue / 4095.0) * 3.3;
  float temperature = voltage * 100; // LM35 conversion
  return temperature;
}

void sendSensorData() {
  // Read all sensors
  float voltage = readVoltage();
  float current = readCurrent();
  int lightIntensity = readLightIntensity();
  float temperature = readTemperature();

  // Calculate power
  float power = voltage * current;

  // Print to Serial Monitor
  Serial.println("📊 Sensor Readings:");
  Serial.printf("   Voltage: %.2f V\n", voltage);
  Serial.printf("   Current: %.2f A\n", current);
  Serial.printf("   Power: %.2f W\n", power);
  Serial.printf("   Light: %d Lux\n", lightIntensity);
  Serial.printf("   Temperature: %.1f °C\n", temperature);

  // Create JSON payload
  StaticJsonDocument<200> doc;
  doc["voltage"] = voltage;
  doc["current"] = current;
  doc["lightIntensity"] = lightIntensity;
  doc["temperature"] = temperature;

  String jsonString;
  serializeJson(doc, jsonString);

  // Send HTTP POST request
  if (WiFi.status() == WL_CONNECTED) {
    HTTPClient http;

    http.begin(backendUrl);
    http.addHeader("Content-Type", "application/json");

    int httpResponseCode = http.POST(jsonString);

    if (httpResponseCode > 0) {
      String response = http.getString();
      Serial.printf("✅ HTTP Response: %d\n", httpResponseCode);

      // Parse response
      StaticJsonDocument<512> responseDoc;
      DeserializationError error = deserializeJson(responseDoc, response);

      if (!error && responseDoc["success"]) {
        const char* classification = responseDoc["data"]["classification"];
        int score = responseDoc["data"]["score"];

        Serial.printf("   Classification: %s (Score: %d)\n", classification, score);
      }
    } else {
      Serial.printf("❌ HTTP Error: %d\n", httpResponseCode);
    }

    http.end();
  } else {
    Serial.println("❌ WiFi not connected!");
  }

  Serial.println("---\n");
}
