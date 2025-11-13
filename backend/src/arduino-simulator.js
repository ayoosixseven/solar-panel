/**
 * Arduino Simulator untuk Testing
 * Mengirim data sensor dummy ke backend
 */

const BACKEND_URL = 'http://localhost:8787';

function generateSensorData() {
  // Simulasi pembacaan sensor seperti Arduino
  const voltage = (12 + Math.random() * 6).toFixed(2); // 12-18V
  const current = (2 + Math.random() * 3).toFixed(2); // 2-5A
  const lightIntensity = Math.floor(500 + Math.random() * 500); // 500-1000 Lux
  const temperature = (25 + Math.random() * 15).toFixed(1); // 25-40°C

  return {
    voltage: parseFloat(voltage),
    current: parseFloat(current),
    lightIntensity: parseInt(lightIntensity),
    temperature: parseFloat(temperature)
  };
}

async function sendSensorData() {
  const data = generateSensorData();

  console.log('📡 Sending sensor data:', data);

  try {
    const response = await fetch(`${BACKEND_URL}/api/sensor-data`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data)
    });

    const result = await response.json();

    if (result.success) {
      console.log('✅ Data sent successfully');
      console.log('   Classification:', result.data.classification);
      console.log('   Power:', result.data.power, 'W');
      console.log('   Score:', result.data.score);
    } else {
      console.error('❌ Failed to send data:', result.error);
    }
  } catch (error) {
    console.error('❌ Network error:', error.message);
  }

  console.log('---');
}

// Simulasi pengiriman data setiap 2 detik (seperti Arduino)
console.log('🚀 Arduino Simulator Started');
console.log('📍 Backend URL:', BACKEND_URL);
console.log('⏱️  Sending data every 2 seconds...\n');

// Kirim data pertama langsung
sendSensorData();

// Kirim data setiap 2 detik
setInterval(sendSensorData, 2000);
