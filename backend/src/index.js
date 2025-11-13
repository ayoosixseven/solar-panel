/**
 * Solar Panel Monitoring Backend
 * Cloudflare Workers with Workers KV Storage
 * WebSocket support via Durable Objects
 */

import { Router } from 'itty-router';

// Initialize router
const router = Router();

// CORS headers
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Access-Control-Max-Age': '86400',
};

// Handle CORS preflight
router.options('*', () => new Response(null, { headers: corsHeaders }));

/**
 * Classification Algorithm
 * Based on voltage, current, temperature, and light intensity
 */
function classifySensorData(voltage, current, temperature, lightIntensity) {
  const power = voltage * current;
  const efficiency = (power / (lightIntensity * 0.01)) * 100; // Simplified efficiency calculation

  let classification = 'good';
  let score = 0;

  // Power-based scoring (0-40 points)
  if (power >= 50) score += 40;
  else if (power >= 40) score += 35;
  else if (power >= 30) score += 25;
  else if (power >= 20) score += 15;
  else if (power >= 10) score += 5;

  // Temperature-based scoring (0-30 points)
  if (temperature <= 30) score += 30;
  else if (temperature <= 35) score += 25;
  else if (temperature <= 45) score += 15;
  else if (temperature <= 55) score += 5;

  // Light intensity-based scoring (0-20 points)
  if (lightIntensity >= 800) score += 20;
  else if (lightIntensity >= 600) score += 15;
  else if (lightIntensity >= 400) score += 10;
  else if (lightIntensity >= 200) score += 5;

  // Voltage stability (0-10 points)
  if (voltage >= 12 && voltage <= 18) score += 10;
  else if (voltage >= 10 && voltage <= 20) score += 5;

  // Classification based on total score
  if (score >= 80) classification = 'excellent';
  else if (score >= 60) classification = 'good';
  else if (score >= 40) classification = 'fair';
  else if (score >= 20) classification = 'poor';
  else classification = 'critical';

  return {
    classification,
    score,
    power: power.toFixed(2),
    efficiency: efficiency.toFixed(2)
  };
}

/**
 * POST /api/sensor-data
 * Store new sensor data
 */
router.post('/api/sensor-data', async (request, env) => {
  try {
    const data = await request.json();

    // Validate required fields
    const { voltage, current, lightIntensity, temperature } = data;
    if (!voltage || !current || !lightIntensity || !temperature) {
      return new Response(
        JSON.stringify({ error: 'Missing required sensor data' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Generate timestamp and ID
    const timestamp = new Date().toISOString();
    const id = `sensor_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    // Classify the data
    const classification = classifySensorData(
      parseFloat(voltage),
      parseFloat(current),
      parseFloat(temperature),
      parseFloat(lightIntensity)
    );

    // Prepare data for storage
    const sensorData = {
      id,
      voltage: parseFloat(voltage).toFixed(2),
      current: parseFloat(current).toFixed(2),
      lightIntensity: parseFloat(lightIntensity).toFixed(0),
      temperature: parseFloat(temperature).toFixed(1),
      power: classification.power,
      efficiency: classification.efficiency,
      classification: classification.classification,
      score: classification.score,
      timestamp,
    };

    // Store in Workers KV
    await env.SENSOR_DATA.put(id, JSON.stringify(sensorData), {
      metadata: {
        timestamp,
        classification: classification.classification,
      },
    });

    // Store in index for quick retrieval
    const indexKey = `index_${new Date().toISOString().split('T')[0]}`;
    let index = [];
    const existingIndex = await env.SENSOR_DATA.get(indexKey);
    if (existingIndex) {
      index = JSON.parse(existingIndex);
    }
    index.push(id);

    // Keep only last 1000 records per day
    if (index.length > 1000) {
      const removedId = index.shift();
      await env.SENSOR_DATA.delete(removedId);
    }

    await env.SENSOR_DATA.put(indexKey, JSON.stringify(index));

    // Broadcast to WebSocket clients if available
    try {
      const durableObjectId = env.WEBSOCKET_SERVER.idFromName('main');
      const durableObject = env.WEBSOCKET_SERVER.get(durableObjectId);
      await durableObject.fetch('https://internal/broadcast', {
        method: 'POST',
        body: JSON.stringify({ type: 'sensorData', data: sensorData }),
      });
    } catch (e) {
      console.error('WebSocket broadcast error:', e);
    }

    return new Response(
      JSON.stringify({
        success: true,
        data: sensorData,
      }),
      {
        status: 201,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});

/**
 * GET /api/sensor-data
 * Retrieve sensor data with pagination
 */
router.get('/api/sensor-data', async (request, env) => {
  try {
    const url = new URL(request.url);
    const limit = parseInt(url.searchParams.get('limit')) || 50;
    const date = url.searchParams.get('date') || new Date().toISOString().split('T')[0];

    const indexKey = `index_${date}`;
    const indexData = await env.SENSOR_DATA.get(indexKey);

    if (!indexData) {
      return new Response(
        JSON.stringify({ data: [], total: 0 }),
        {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const index = JSON.parse(indexData);
    const ids = index.slice(-limit);

    // Fetch all records
    const records = await Promise.all(
      ids.map(async (id) => {
        const data = await env.SENSOR_DATA.get(id);
        return data ? JSON.parse(data) : null;
      })
    );

    const validRecords = records.filter(r => r !== null);

    return new Response(
      JSON.stringify({
        data: validRecords,
        total: validRecords.length,
        date,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});

/**
 * GET /api/sensor-data/:id
 * Get specific sensor data by ID
 */
router.get('/api/sensor-data/:id', async (request, env) => {
  try {
    const { id } = request.params;
    const data = await env.SENSOR_DATA.get(id);

    if (!data) {
      return new Response(
        JSON.stringify({ error: 'Data not found' }),
        {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    return new Response(data, {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});

/**
 * GET /api/stats
 * Get statistics and aggregated data
 */
router.get('/api/stats', async (request, env) => {
  try {
    const url = new URL(request.url);
    const date = url.searchParams.get('date') || new Date().toISOString().split('T')[0];

    const indexKey = `index_${date}`;
    const indexData = await env.SENSOR_DATA.get(indexKey);

    if (!indexData) {
      return new Response(
        JSON.stringify({
          stats: {
            avgVoltage: 0,
            avgCurrent: 0,
            avgTemperature: 0,
            avgPower: 0,
            avgEfficiency: 0,
            totalRecords: 0,
            classifications: {
              excellent: 0,
              good: 0,
              fair: 0,
              poor: 0,
              critical: 0,
            },
          },
        }),
        {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const index = JSON.parse(indexData);
    const records = await Promise.all(
      index.map(async (id) => {
        const data = await env.SENSOR_DATA.get(id);
        return data ? JSON.parse(data) : null;
      })
    );

    const validRecords = records.filter(r => r !== null);

    if (validRecords.length === 0) {
      return new Response(
        JSON.stringify({
          stats: {
            avgVoltage: 0,
            avgCurrent: 0,
            avgTemperature: 0,
            avgPower: 0,
            avgEfficiency: 0,
            totalRecords: 0,
            classifications: {
              excellent: 0,
              good: 0,
              fair: 0,
              poor: 0,
              critical: 0,
            },
          },
        }),
        {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    // Calculate statistics
    const sum = validRecords.reduce((acc, record) => ({
      voltage: acc.voltage + parseFloat(record.voltage),
      current: acc.current + parseFloat(record.current),
      temperature: acc.temperature + parseFloat(record.temperature),
      power: acc.power + parseFloat(record.power),
      efficiency: acc.efficiency + parseFloat(record.efficiency),
    }), { voltage: 0, current: 0, temperature: 0, power: 0, efficiency: 0 });

    const classifications = validRecords.reduce((acc, record) => {
      acc[record.classification] = (acc[record.classification] || 0) + 1;
      return acc;
    }, {});

    const stats = {
      avgVoltage: (sum.voltage / validRecords.length).toFixed(2),
      avgCurrent: (sum.current / validRecords.length).toFixed(2),
      avgTemperature: (sum.temperature / validRecords.length).toFixed(1),
      avgPower: (sum.power / validRecords.length).toFixed(2),
      avgEfficiency: (sum.efficiency / validRecords.length).toFixed(2),
      totalRecords: validRecords.length,
      classifications: {
        excellent: classifications.excellent || 0,
        good: classifications.good || 0,
        fair: classifications.fair || 0,
        poor: classifications.poor || 0,
        critical: classifications.critical || 0,
      },
    };

    return new Response(
      JSON.stringify({ stats, date }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});

/**
 * DELETE /api/sensor-data
 * Clear all sensor data
 */
router.delete('/api/sensor-data', async (request, env) => {
  try {
    // Get all date indexes
    const listResult = await env.SENSOR_DATA.list({ prefix: 'index_' });

    for (const key of listResult.keys) {
      const indexData = await env.SENSOR_DATA.get(key.name);
      if (indexData) {
        const index = JSON.parse(indexData);
        // Delete all records
        await Promise.all(index.map(id => env.SENSOR_DATA.delete(id)));
      }
      // Delete index
      await env.SENSOR_DATA.delete(key.name);
    }

    return new Response(
      JSON.stringify({ success: true, message: 'All data cleared' }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});

/**
 * GET /api/health
 * Health check endpoint
 */
router.get('/api/health', () => {
  return new Response(
    JSON.stringify({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      service: 'solar-panel-monitor',
    }),
    {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    }
  );
});

/**
 * WebSocket endpoint
 */
router.get('/ws', async (request, env) => {
  // Upgrade to WebSocket
  const upgradeHeader = request.headers.get('Upgrade');
  if (upgradeHeader !== 'websocket') {
    return new Response('Expected Upgrade: websocket', { status: 426 });
  }

  const durableObjectId = env.WEBSOCKET_SERVER.idFromName('main');
  const durableObject = env.WEBSOCKET_SERVER.get(durableObjectId);
  return durableObject.fetch(request);
});

/**
 * 404 handler
 */
router.all('*', () => {
  return new Response(
    JSON.stringify({ error: 'Not found' }),
    {
      status: 404,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    }
  );
});

/**
 * Main Worker Export
 */
export default {
  async fetch(request, env, ctx) {
    return router.handle(request, env, ctx);
  },
};

/**
 * Durable Object for WebSocket Server
 */
export class WebSocketServer {
  constructor(state, env) {
    this.state = state;
    this.env = env;
    this.sessions = [];
  }

  async fetch(request) {
    const url = new URL(request.url);

    // Handle WebSocket upgrade
    if (url.pathname === '/ws') {
      const upgradeHeader = request.headers.get('Upgrade');
      if (upgradeHeader !== 'websocket') {
        return new Response('Expected Upgrade: websocket', { status: 426 });
      }

      const pair = new WebSocketPair();
      const [client, server] = Object.values(pair);

      await this.handleSession(server);

      return new Response(null, {
        status: 101,
        webSocket: client,
      });
    }

    // Handle internal broadcast requests
    if (url.pathname === '/broadcast') {
      const data = await request.json();
      this.broadcast(data);
      return new Response('OK');
    }

    return new Response('Not found', { status: 404 });
  }

  async handleSession(webSocket) {
    webSocket.accept();
    this.sessions.push(webSocket);

    webSocket.addEventListener('message', (event) => {
      try {
        const data = JSON.parse(event.data);
        console.log('Received message:', data);

        // Echo back or handle specific messages
        if (data.type === 'ping') {
          webSocket.send(JSON.stringify({ type: 'pong', timestamp: new Date().toISOString() }));
        }
      } catch (error) {
        console.error('WebSocket message error:', error);
      }
    });

    webSocket.addEventListener('close', () => {
      this.sessions = this.sessions.filter(s => s !== webSocket);
    });

    webSocket.addEventListener('error', (error) => {
      console.error('WebSocket error:', error);
      this.sessions = this.sessions.filter(s => s !== webSocket);
    });

    // Send welcome message
    webSocket.send(JSON.stringify({
      type: 'connected',
      message: 'Connected to Solar Panel Monitor',
      timestamp: new Date().toISOString(),
    }));
  }

  broadcast(data) {
    const message = JSON.stringify(data);
    this.sessions = this.sessions.filter(session => {
      try {
        session.send(message);
        return true;
      } catch (error) {
        return false;
      }
    });
  }
}
