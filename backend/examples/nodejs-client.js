/**
 * Node.js WebSocket Client Example
 * Untuk testing WebSocket connection dari Node.js
 */

const WebSocket = require('ws');

// Configuration
const WS_URL = 'ws://localhost:8787/ws';

console.log('🚀 Solar Panel Monitor - Node.js WebSocket Client');
console.log('==================================================\n');

// Create WebSocket connection
const ws = new WebSocket(WS_URL);

// Connection opened
ws.on('open', () => {
  console.log('✅ Connected to server');
  console.log('📡 Listening for sensor data...\n');

  // Send ping every 30 seconds to keep connection alive
  setInterval(() => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: 'ping' }));
      console.log('📤 Sent: ping');
    }
  }, 30000);
});

// Message received
ws.on('message', (data) => {
  try {
    const message = JSON.parse(data);

    console.log('📥 Received message:');
    console.log('   Type:', message.type);

    if (message.type === 'sensorData') {
      const sensor = message.data;
      console.log('\n📊 Sensor Data:');
      console.log('   Voltage:', sensor.voltage, 'V');
      console.log('   Current:', sensor.current, 'A');
      console.log('   Power:', sensor.power, 'W');
      console.log('   Light Intensity:', sensor.lightIntensity, 'Lux');
      console.log('   Temperature:', sensor.temperature, '°C');
      console.log('   Classification:', sensor.classification.toUpperCase());
      console.log('   Timestamp:', sensor.timestamp);
      console.log('');
    } else if (message.type === 'connected') {
      console.log('   Message:', message.message);
      console.log('   Timestamp:', message.timestamp);
      console.log('');
    } else if (message.type === 'pong') {
      console.log('   ✅ Pong received at', message.timestamp);
      console.log('');
    }
  } catch (error) {
    console.error('❌ Error parsing message:', error.message);
  }
});

// Error handling
ws.on('error', (error) => {
  console.error('❌ WebSocket error:', error.message);
});

// Connection closed
ws.on('close', () => {
  console.log('\n🔌 Disconnected from server');
  process.exit(0);
});

// Handle Ctrl+C
process.on('SIGINT', () => {
  console.log('\n\n👋 Closing connection...');
  ws.close();
});

// Instructions
console.log('💡 Tips:');
console.log('   - Press Ctrl+C to disconnect');
console.log('   - Run arduino-simulator.js in another terminal to generate data');
console.log('   - Data will appear here in real-time\n');
