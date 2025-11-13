# 📡 API Reference - Solar Panel Monitor

Complete API documentation untuk Solar Panel Monitor Backend.

## Base URLs

**Development:**
```
http://localhost:8787
```

**Production:**
```
https://your-worker-name.workers.dev
```

**Custom Domain (optional):**
```
https://api.yourdomain.com
```

---

## Authentication

**Current:** No authentication (development mode)

**Production Recommendation:** Add API Key authentication
```http
X-API-Key: your-secret-api-key
```

---

## Endpoints

### 1. Health Check

Check if the API is running.

**Request:**
```http
GET /api/health
```

**Response:** `200 OK`
```json
{
  "status": "healthy",
  "timestamp": "2024-01-01T12:00:00.000Z",
  "service": "solar-panel-monitor"
}
```

**cURL Example:**
```bash
curl https://your-worker.workers.dev/api/health
```

---

### 2. Submit Sensor Data

Submit new sensor readings from solar panel.

**Request:**
```http
POST /api/sensor-data
Content-Type: application/json
```

**Body:**
```json
{
  "voltage": 14.5,          // Required: float (0-50V typical)
  "current": 3.2,           // Required: float (0-10A typical)
  "lightIntensity": 850,    // Required: integer (0-1000 Lux)
  "temperature": 32.5       // Required: float (0-100°C)
}
```

**Response:** `201 Created`
```json
{
  "success": true,
  "data": {
    "id": "sensor_1704110400000_abc123xyz",
    "voltage": "14.50",
    "current": "3.20",
    "lightIntensity": "850",
    "temperature": "32.5",
    "power": "46.40",
    "efficiency": "5.46",
    "classification": "excellent",
    "score": 95,
    "timestamp": "2024-01-01T12:00:00.000Z"
  }
}
```

**Error Response:** `400 Bad Request`
```json
{
  "error": "Missing required sensor data"
}
```

**cURL Example:**
```bash
curl -X POST https://your-worker.workers.dev/api/sensor-data \
  -H "Content-Type: application/json" \
  -d '{
    "voltage": 14.5,
    "current": 3.2,
    "lightIntensity": 850,
    "temperature": 32.5
  }'
```

**JavaScript Example:**
```javascript
const response = await fetch('https://your-worker.workers.dev/api/sensor-data', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    voltage: 14.5,
    current: 3.2,
    lightIntensity: 850,
    temperature: 32.5
  })
});

const data = await response.json();
console.log(data);
```

**Arduino Example:**
```cpp
HTTPClient http;
http.begin("https://your-worker.workers.dev/api/sensor-data");
http.addHeader("Content-Type", "application/json");

String payload = "{\"voltage\":14.5,\"current\":3.2,\"lightIntensity\":850,\"temperature\":32.5}";
int httpCode = http.POST(payload);

if (httpCode == 201) {
  String response = http.getString();
  Serial.println(response);
}
```

---

### 3. Get Sensor Data

Retrieve sensor data with pagination.

**Request:**
```http
GET /api/sensor-data?limit={limit}&date={date}
```

**Query Parameters:**

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `limit` | integer | 50 | Number of records to return (1-1000) |
| `date` | string | today | Date in YYYY-MM-DD format |

**Response:** `200 OK`
```json
{
  "data": [
    {
      "id": "sensor_1704110400000_abc123xyz",
      "voltage": "14.50",
      "current": "3.20",
      "lightIntensity": "850",
      "temperature": "32.5",
      "power": "46.40",
      "efficiency": "5.46",
      "classification": "excellent",
      "score": 95,
      "timestamp": "2024-01-01T12:00:00.000Z"
    },
    // ... more records
  ],
  "total": 150,
  "date": "2024-01-01"
}
```

**cURL Examples:**
```bash
# Get last 50 records (default)
curl https://your-worker.workers.dev/api/sensor-data

# Get last 10 records
curl https://your-worker.workers.dev/api/sensor-data?limit=10

# Get records for specific date
curl https://your-worker.workers.dev/api/sensor-data?date=2024-01-01&limit=100
```

**JavaScript Example:**
```javascript
const response = await fetch('https://your-worker.workers.dev/api/sensor-data?limit=10');
const { data, total } = await response.json();

data.forEach(record => {
  console.log(`${record.timestamp}: ${record.power}W (${record.classification})`);
});
```

---

### 4. Get Specific Sensor Data

Retrieve a specific sensor record by ID.

**Request:**
```http
GET /api/sensor-data/{id}
```

**Path Parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| `id` | string | Sensor data ID (e.g., sensor_1704110400000_abc123xyz) |

**Response:** `200 OK`
```json
{
  "id": "sensor_1704110400000_abc123xyz",
  "voltage": "14.50",
  "current": "3.20",
  "lightIntensity": "850",
  "temperature": "32.5",
  "power": "46.40",
  "efficiency": "5.46",
  "classification": "excellent",
  "score": 95,
  "timestamp": "2024-01-01T12:00:00.000Z"
}
```

**Error Response:** `404 Not Found`
```json
{
  "error": "Data not found"
}
```

**cURL Example:**
```bash
curl https://your-worker.workers.dev/api/sensor-data/sensor_1704110400000_abc123xyz
```

---

### 5. Get Statistics

Get aggregated statistics for sensor data.

**Request:**
```http
GET /api/stats?date={date}
```

**Query Parameters:**

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `date` | string | today | Date in YYYY-MM-DD format |

**Response:** `200 OK`
```json
{
  "stats": {
    "avgVoltage": "14.25",
    "avgCurrent": "3.15",
    "avgTemperature": "33.2",
    "avgPower": "44.89",
    "avgEfficiency": "5.30",
    "totalRecords": 150,
    "classifications": {
      "excellent": 45,
      "good": 60,
      "fair": 30,
      "poor": 10,
      "critical": 5
    }
  },
  "date": "2024-01-01"
}
```

**cURL Examples:**
```bash
# Get today's statistics
curl https://your-worker.workers.dev/api/stats

# Get statistics for specific date
curl https://your-worker.workers.dev/api/stats?date=2024-01-01
```

**JavaScript Example:**
```javascript
const response = await fetch('https://your-worker.workers.dev/api/stats');
const { stats } = await response.json();

console.log(`Average Power: ${stats.avgPower}W`);
console.log(`Total Records: ${stats.totalRecords}`);
console.log(`Excellent: ${stats.classifications.excellent}`);
```

---

### 6. Delete All Data

Clear all sensor data from the database.

**⚠️ WARNING:** This action is irreversible!

**Request:**
```http
DELETE /api/sensor-data
```

**Response:** `200 OK`
```json
{
  "success": true,
  "message": "All data cleared"
}
```

**cURL Example:**
```bash
curl -X DELETE https://your-worker.workers.dev/api/sensor-data
```

**JavaScript Example:**
```javascript
if (confirm('Are you sure you want to delete all data?')) {
  const response = await fetch('https://your-worker.workers.dev/api/sensor-data', {
    method: 'DELETE'
  });
  const result = await response.json();
  console.log(result.message);
}
```

---

### 7. WebSocket Connection

Establish WebSocket connection for real-time data streaming.

**Connection:**
```
ws://localhost:8787/ws              (Development)
wss://your-worker.workers.dev/ws    (Production)
```

**Client → Server Messages:**

**Ping:**
```json
{
  "type": "ping"
}
```

**Server → Client Messages:**

**Connection Established:**
```json
{
  "type": "connected",
  "message": "Connected to Solar Panel Monitor",
  "timestamp": "2024-01-01T12:00:00.000Z"
}
```

**Pong Response:**
```json
{
  "type": "pong",
  "timestamp": "2024-01-01T12:00:00.000Z"
}
```

**Sensor Data Update:**
```json
{
  "type": "sensorData",
  "data": {
    "voltage": "14.50",
    "current": "3.20",
    "lightIntensity": "850",
    "temperature": "32.5",
    "power": "46.40",
    "efficiency": "5.46",
    "classification": "excellent",
    "timestamp": "2024-01-01T12:00:00.000Z"
  }
}
```

**JavaScript Example:**
```javascript
const ws = new WebSocket('wss://your-worker.workers.dev/ws');

ws.onopen = () => {
  console.log('Connected to WebSocket');

  // Send ping every 30 seconds
  setInterval(() => {
    ws.send(JSON.stringify({ type: 'ping' }));
  }, 30000);
};

ws.onmessage = (event) => {
  const data = JSON.parse(event.data);

  if (data.type === 'sensorData') {
    console.log('New sensor data:', data.data);
    updateUI(data.data);
  }
};

ws.onerror = (error) => {
  console.error('WebSocket error:', error);
};

ws.onclose = () => {
  console.log('WebSocket disconnected');
};
```

**Node.js Example:**
```javascript
const WebSocket = require('ws');
const ws = new WebSocket('ws://localhost:8787/ws');

ws.on('open', () => {
  console.log('Connected');
});

ws.on('message', (data) => {
  const message = JSON.parse(data);
  console.log('Received:', message);
});
```

---

## Classification Algorithm

### Scoring System (0-100 points)

**1. Power Output (40 points max)**
- ≥50W: 40 points
- ≥40W: 35 points
- ≥30W: 25 points
- ≥20W: 15 points
- ≥10W: 5 points
- <10W: 0 points

**2. Temperature (30 points max)**
- ≤30°C: 30 points
- ≤35°C: 25 points
- ≤45°C: 15 points
- ≤55°C: 5 points
- >55°C: 0 points

**3. Light Intensity (20 points max)**
- ≥800 Lux: 20 points
- ≥600 Lux: 15 points
- ≥400 Lux: 10 points
- ≥200 Lux: 5 points
- <200 Lux: 0 points

**4. Voltage Stability (10 points max)**
- 12-18V: 10 points
- 10-20V: 5 points
- Other: 0 points

### Classification Levels

| Score | Classification | Meaning |
|-------|---------------|---------|
| 80-100 | Excellent | Optimal performance |
| 60-79 | Good | Normal operation |
| 40-59 | Fair | Acceptable, monitor closely |
| 20-39 | Poor | Below optimal, check system |
| 0-19 | Critical | Immediate attention required |

---

## Rate Limits

**Free Tier:**
- 100,000 requests per day
- No rate limiting per IP

**Paid Tier:**
- 10 million requests per month (included)
- Unlimited requests with additional charges

---

## Error Codes

| Code | Message | Description |
|------|---------|-------------|
| 200 | OK | Request successful |
| 201 | Created | Resource created successfully |
| 400 | Bad Request | Invalid input data |
| 401 | Unauthorized | Missing or invalid API key |
| 404 | Not Found | Resource not found |
| 500 | Internal Server Error | Server error occurred |

**Error Response Format:**
```json
{
  "error": "Error message describing the issue"
}
```

---

## CORS Headers

All endpoints include CORS headers:

```http
Access-Control-Allow-Origin: *
Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS
Access-Control-Allow-Headers: Content-Type, Authorization
Access-Control-Max-Age: 86400
```

**Production Recommendation:** Restrict to specific origins
```javascript
'Access-Control-Allow-Origin': 'https://yourdomain.com'
```

---

## Best Practices

### 1. Data Submission
- Send data at consistent intervals (recommended: 2-5 seconds)
- Validate sensor readings before submission
- Handle network errors with retry logic
- Implement exponential backoff for retries

### 2. Data Retrieval
- Use pagination with `limit` parameter
- Cache frequently accessed data
- Use WebSocket for real-time updates instead of polling

### 3. Performance
- Batch requests when possible
- Minimize WebSocket reconnections
- Keep WebSocket connections alive with ping/pong

### 4. Error Handling
- Always check HTTP status codes
- Parse and handle error responses
- Implement fallback for network failures

### 5. Security
- Use HTTPS in production (wss:// for WebSocket)
- Implement API key authentication
- Validate all input data
- Never expose API keys in client-side code

---

## SDKs & Libraries

### JavaScript/TypeScript
```javascript
class SolarMonitorAPI {
  constructor(baseUrl, apiKey = null) {
    this.baseUrl = baseUrl;
    this.apiKey = apiKey;
  }

  async submitData(voltage, current, lightIntensity, temperature) {
    const response = await fetch(`${this.baseUrl}/api/sensor-data`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(this.apiKey && { 'X-API-Key': this.apiKey })
      },
      body: JSON.stringify({ voltage, current, lightIntensity, temperature })
    });
    return response.json();
  }

  async getData(limit = 50, date = null) {
    const params = new URLSearchParams({ limit });
    if (date) params.append('date', date);

    const response = await fetch(`${this.baseUrl}/api/sensor-data?${params}`);
    return response.json();
  }

  async getStats(date = null) {
    const params = date ? `?date=${date}` : '';
    const response = await fetch(`${this.baseUrl}/api/stats${params}`);
    return response.json();
  }

  connectWebSocket() {
    return new WebSocket(this.baseUrl.replace('http', 'ws') + '/ws');
  }
}

// Usage
const api = new SolarMonitorAPI('https://your-worker.workers.dev');

// Submit data
await api.submitData(14.5, 3.2, 850, 32.5);

// Get data
const { data } = await api.getData(10);

// WebSocket
const ws = api.connectWebSocket();
ws.onmessage = (event) => {
  const message = JSON.parse(event.data);
  console.log(message);
};
```

---

## Testing

### Postman Collection

Import this JSON into Postman:

```json
{
  "info": {
    "name": "Solar Panel Monitor API",
    "schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
  },
  "variable": [
    {
      "key": "baseUrl",
      "value": "https://your-worker.workers.dev"
    }
  ],
  "item": [
    {
      "name": "Health Check",
      "request": {
        "method": "GET",
        "url": "{{baseUrl}}/api/health"
      }
    },
    {
      "name": "Submit Sensor Data",
      "request": {
        "method": "POST",
        "url": "{{baseUrl}}/api/sensor-data",
        "header": [
          {
            "key": "Content-Type",
            "value": "application/json"
          }
        ],
        "body": {
          "mode": "raw",
          "raw": "{\n  \"voltage\": 14.5,\n  \"current\": 3.2,\n  \"lightIntensity\": 850,\n  \"temperature\": 32.5\n}"
        }
      }
    }
  ]
}
```

---

## Support

- **Documentation:** See README.md files
- **Issues:** Report bugs in your issue tracker
- **Examples:** Check `/examples` directory

---

**API Version:** 1.0.0
**Last Updated:** 2024
**Base Technology:** Cloudflare Workers + Workers KV
