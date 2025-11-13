# Arduino/ESP32 Integration Guide

Panduan untuk mengintegrasikan hardware Arduino/ESP32 dengan backend Cloudflare Workers.

## Hardware Requirements

### Minimum Setup
- ESP32 atau ESP8266 Development Board
- Voltage Sensor Module (0-25V)
- Current Sensor (ACS712 5A/20A/30A)
- Light Sensor (BH1750 atau LDR)
- Temperature Sensor (DHT22, DS18B20, atau LM35)
- Breadboard dan kabel jumper

### Optional
- LCD Display (16x2 atau OLED)
- SD Card Module (untuk logging offline)
- Real-Time Clock (RTC DS3231)
- Solar Panel (untuk testing real)

## Pin Configuration

### ESP32 (Recommended)

```
VOLTAGE_PIN    = GPIO 34 (ADC1_CH6)
CURRENT_PIN    = GPIO 35 (ADC1_CH7)
LIGHT_PIN      = GPIO 32 (ADC1_CH4)
TEMP_PIN       = GPIO 33 (ADC1_CH5)
```

### ESP8266

```
VOLTAGE_PIN    = A0 (ADC)
CURRENT_PIN    = D1 (Digital, for I2C sensors)
LIGHT_PIN      = D2 (Digital, for I2C sensors)
TEMP_PIN       = D3 (Digital, for 1-Wire)
```

## Sensor Wiring

### Voltage Sensor (Voltage Divider)
```
Solar Panel (+) ----[R1: 30kΩ]---- ESP32 GPIO 34 ----[R2: 7.5kΩ]---- GND
```
Voltage Factor = (R1 + R2) / R2 = 5.0

### Current Sensor (ACS712)
```
ACS712 VCC  ---- 5V
ACS712 GND  ---- GND
ACS712 OUT  ---- ESP32 GPIO 35
Solar Panel ---- ACS712 IN/OUT terminals
```

### Light Sensor (LDR)
```
3.3V ----[LDR]---- ESP32 GPIO 32 ----[10kΩ]---- GND
```

### Temperature Sensor (LM35)
```
LM35 VCC  ---- 3.3V
LM35 OUT  ---- ESP32 GPIO 33
LM35 GND  ---- GND
```

## Software Setup

### 1. Install Arduino IDE

Download dari: https://www.arduino.cc/en/software

### 2. Install ESP32 Board Support

1. Open Arduino IDE
2. Go to File > Preferences
3. Add to "Additional Board Manager URLs":
   ```
   https://raw.githubusercontent.com/espressif/arduino-esp32/gh-pages/package_esp32_index.json
   ```
4. Go to Tools > Board > Boards Manager
5. Search "ESP32" and install

### 3. Install Required Libraries

Go to Tools > Manage Libraries, install:
- `ArduinoJson` by Benoit Blanchon
- `HTTPClient` (included with ESP32)
- `WiFi` (included with ESP32)

### 4. Configure Code

Open `esp32_solar_monitor.ino` and edit:

```cpp
// WiFi Configuration
const char* ssid = "Your_WiFi_Name";
const char* password = "Your_WiFi_Password";

// Backend URL (from Cloudflare Workers deployment)
const char* backendUrl = "https://your-worker.workers.dev/api/sensor-data";
```

### 5. Calibrate Sensors

Sesuaikan konstanta kalibrasi berdasarkan sensor Anda:

```cpp
#define VOLTAGE_FACTOR 5.0      // Adjust based on voltage divider
#define CURRENT_FACTOR 0.185    // ACS712-5A: 185mV/A, 20A: 100mV/A
#define LIGHT_FACTOR 1.0        // Adjust based on LDR calibration
#define TEMP_FACTOR 0.1         // Adjust based on temp sensor
```

### 6. Upload Code

1. Connect ESP32 to computer via USB
2. Select Board: Tools > Board > ESP32 Dev Module
3. Select Port: Tools > Port > (your ESP32 port)
4. Click Upload button

## Testing

### 1. Monitor Serial Output

Open Serial Monitor (Tools > Serial Monitor) at 115200 baud.

You should see:
```
=================================
ESP32 Solar Panel Monitor
=================================

📶 Connecting to WiFi........
✅ WiFi Connected!
📍 IP Address: 192.168.1.100
📶 Signal Strength: -45 dBm

✅ System Initialized
📡 Sending data every 2 seconds...

📊 Sensor Readings:
   Voltage: 14.50 V
   Current: 3.20 A
   Power: 46.40 W
   Light: 850 Lux
   Temperature: 32.5 °C
✅ HTTP Response: 201
   Classification: excellent (Score: 95)
---
```

### 2. Verify Backend Connection

Check Cloudflare Workers logs:
```bash
cd backend
npm run tail
```

## Calibration Guide

### Voltage Sensor Calibration

1. Connect a known voltage source (e.g., 12V battery)
2. Measure actual voltage with multimeter
3. Compare with ESP32 reading
4. Adjust `VOLTAGE_FACTOR`:
   ```
   VOLTAGE_FACTOR = (Actual Voltage) / (ESP32 Raw Reading * 3.3 / 4095)
   ```

### Current Sensor Calibration

1. Connect a known load
2. Measure actual current with multimeter
3. Adjust `CURRENT_FACTOR` if needed

For ACS712:
- 5A module: 185 mV/A
- 20A module: 100 mV/A
- 30A module: 66 mV/A

### Light Sensor Calibration

1. Use a lux meter for reference
2. Test in different lighting conditions
3. Adjust `map()` function or add calibration formula

### Temperature Sensor Calibration

For LM35: 10 mV/°C (no calibration needed)
For other sensors, adjust based on datasheet.

## Troubleshooting

### WiFi Connection Failed
- Check SSID and password
- Ensure WiFi is 2.4GHz (ESP32 doesn't support 5GHz)
- Move closer to router

### HTTP Error 400
- Check sensor data validity
- Ensure all fields are numbers

### HTTP Error 404
- Verify backend URL is correct
- Check Cloudflare Workers deployment

### Sensor Reading 0 or Strange Values
- Check wiring
- Verify pin assignments
- Check sensor power supply

### ESP32 Crashes/Restarts
- Check power supply (needs stable 5V, min 500mA)
- Add decoupling capacitors
- Check for loose connections

## Advanced Features

### Add LCD Display

```cpp
#include <LiquidCrystal_I2C.h>

LiquidCrystal_I2C lcd(0x27, 16, 2);

void setup() {
  lcd.init();
  lcd.backlight();
}

void loop() {
  lcd.setCursor(0, 0);
  lcd.printf("V:%.1f A:%.1f", voltage, current);
  lcd.setCursor(0, 1);
  lcd.printf("P:%.1fW T:%.0fC", power, temperature);
}
```

### Add Offline Logging (SD Card)

```cpp
#include <SD.h>
#include <SPI.h>

void setup() {
  if (!SD.begin(5)) {
    Serial.println("SD Card initialization failed!");
  }
}

void logToSD(String data) {
  File file = SD.open("/datalog.txt", FILE_APPEND);
  if (file) {
    file.println(data);
    file.close();
  }
}
```

### Add OTA (Over-The-Air) Updates

```cpp
#include <ArduinoOTA.h>

void setup() {
  ArduinoOTA.setHostname("solar-monitor");
  ArduinoOTA.begin();
}

void loop() {
  ArduinoOTA.handle();
}
```

## Power Optimization

For battery-powered ESP32:

```cpp
#include <esp_sleep.h>

void goToSleep() {
  esp_sleep_enable_timer_wakeup(10 * 1000000); // 10 seconds
  esp_deep_sleep_start();
}
```

## Production Deployment

1. **Enclosure**: Use weatherproof box for outdoor installation
2. **Power**: Use regulated power supply or battery + solar panel
3. **Mounting**: Ensure stable mounting near solar panel
4. **Cables**: Use shielded cables for long runs
5. **Grounding**: Proper grounding for lightning protection

## Safety Notes

⚠️ **IMPORTANT SAFETY WARNINGS:**

- Never work on live high-voltage systems
- Always disconnect power before wiring
- Use proper fuses and circuit protection
- Ensure proper grounding
- Follow local electrical codes
- Get professional help for high-voltage installations

## Support

For issues or questions:
- Check serial monitor for error messages
- Verify backend is running (test with Postman)
- Check Cloudflare Workers logs
- Review sensor datasheets

## References

- ESP32 Datasheet: https://www.espressif.com/sites/default/files/documentation/esp32_datasheet_en.pdf
- ACS712 Datasheet: https://www.allegromicro.com/en/products/sense/current-sensor-ics/zero-to-fifty-amp-integrated-conductor-sensor-ics/acs712
- Arduino JSON: https://arduinojson.org/
