# Solar Panel Monitor Backend

Backend API untuk monitoring panel surya menggunakan **Cloudflare Workers** dengan **Workers KV** sebagai database.

## Fitur

- ✅ REST API untuk data sensor
- ✅ WebSocket real-time menggunakan Durable Objects
- ✅ Workers KV untuk penyimpanan data
- ✅ Algoritma klasifikasi performa panel surya
- ✅ Statistik dan agregasi data
- ✅ CORS enabled untuk frontend
- ✅ Health check endpoint

## Teknologi

- **Cloudflare Workers** - Serverless platform
- **Workers KV** - Key-Value storage
- **Durable Objects** - WebSocket state management
- **itty-router** - Lightweight routing

## Setup & Installation

### 1. Install Dependencies

```bash
cd backend
npm install
```

### 2. Login ke Cloudflare

```bash
npx wrangler login
```

### 3. Buat Workers KV Namespace

```bash
# Production namespace
npm run kv:namespace:create

# Preview namespace (untuk development)
npm run kv:namespace:create:preview
```

Output akan memberikan ID namespace. Copy ID tersebut ke `wrangler.toml`:

```toml
kv_namespaces = [
  { binding = "SENSOR_DATA", id = "YOUR_PRODUCTION_ID", preview_id = "YOUR_PREVIEW_ID" }
]
```

### 4. Development

```bash
npm run dev
```

Server akan berjalan di `http://localhost:8787`

### 5. Deploy ke Production

```bash
npm run deploy
```

## API Endpoints

### Base URL
- Development: `http://localhost:8787`
- Production: `https://solar-panel-monitor.YOUR_SUBDOMAIN.workers.dev`

### Endpoints

#### 1. Health Check
```
GET /api/health
```

Response:
```json
{
  "status": "healthy",
  "timestamp": "2024-01-01T00:00:00.000Z",
  "service": "solar-panel-monitor"
}
```

#### 2. Submit Sensor Data
```
POST /api/sensor-data
Content-Type: application/json

{
  "voltage": 14.5,
  "current": 3.2,
  "lightIntensity": 850,
  "temperature": 32.5
}
```

Response:
```json
{
  "success": true,
  "data": {
    "id": "sensor_1234567890_abc123",
    "voltage": "14.50",
    "current": "3.20",
    "lightIntensity": "850",
    "temperature": "32.5",
    "power": "46.40",
    "efficiency": "5.46",
    "classification": "excellent",
    "score": 95,
    "timestamp": "2024-01-01T00:00:00.000Z"
  }
}
```

#### 3. Get Sensor Data
```
GET /api/sensor-data?limit=50&date=2024-01-01
```

Query Parameters:
- `limit` (optional): Number of records (default: 50)
- `date` (optional): Date in YYYY-MM-DD format (default: today)

Response:
```json
{
  "data": [
    {
      "id": "sensor_1234567890_abc123",
      "voltage": "14.50",
      "current": "3.20",
      "lightIntensity": "850",
      "temperature": "32.5",
      "power": "46.40",
      "efficiency": "5.46",
      "classification": "excellent",
      "score": 95,
      "timestamp": "2024-01-01T00:00:00.000Z"
    }
  ],
  "total": 1,
  "date": "2024-01-01"
}
```

#### 4. Get Specific Data by ID
```
GET /api/sensor-data/:id
```

Response:
```json
{
  "id": "sensor_1234567890_abc123",
  "voltage": "14.50",
  "current": "3.20",
  "lightIntensity": "850",
  "temperature": "32.5",
  "power": "46.40",
  "efficiency": "5.46",
  "classification": "excellent",
  "score": 95,
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

#### 5. Get Statistics
```
GET /api/stats?date=2024-01-01
```

Response:
```json
{
  "stats": {
    "avgVoltage": "14.20",
    "avgCurrent": "3.10",
    "avgTemperature": "33.5",
    "avgPower": "44.02",
    "avgEfficiency": "5.20",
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

#### 6. Delete All Data
```
DELETE /api/sensor-data
```

Response:
```json
{
  "success": true,
  "message": "All data cleared"
}
```

#### 7. WebSocket Connection
```
WebSocket: ws://localhost:8787/ws
```

Client akan menerima data real-time:
```json
{
  "type": "sensorData",
  "data": {
    "voltage": "14.50",
    "current": "3.20",
    "lightIntensity": "850",
    "temperature": "32.5",
    "power": "46.40",
    "classification": "excellent",
    "timestamp": "2024-01-01T00:00:00.000Z"
  }
}
```

## Algoritma Klasifikasi

Sistem menggunakan scoring berbasis beberapa parameter:

### Scoring System (Total: 100 points)

1. **Power Output (40 points)**
   - ≥50W: 40 points
   - ≥40W: 35 points
   - ≥30W: 25 points
   - ≥20W: 15 points
   - ≥10W: 5 points

2. **Temperature (30 points)**
   - ≤30°C: 30 points
   - ≤35°C: 25 points
   - ≤45°C: 15 points
   - ≤55°C: 5 points

3. **Light Intensity (20 points)**
   - ≥800 Lux: 20 points
   - ≥600 Lux: 15 points
   - ≥400 Lux: 10 points
   - ≥200 Lux: 5 points

4. **Voltage Stability (10 points)**
   - 12-18V: 10 points
   - 10-20V: 5 points

### Classification Levels

- **Excellent**: Score ≥80
- **Good**: Score ≥60
- **Fair**: Score ≥40
- **Poor**: Score ≥20
- **Critical**: Score <20

## Data Storage

### Workers KV Structure

Data disimpan dengan struktur:

1. **Individual Records**
   - Key: `sensor_{timestamp}_{random}`
   - Value: JSON sensor data

2. **Daily Index**
   - Key: `index_{YYYY-MM-DD}`
   - Value: Array of sensor IDs

### Data Retention

- Maximum 1000 records per day
- Automatic cleanup of oldest records
- Indexed by date for efficient retrieval

## WebSocket Events

### Client → Server

```json
{
  "type": "ping"
}
```

### Server → Client

```json
{
  "type": "pong",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

```json
{
  "type": "connected",
  "message": "Connected to Solar Panel Monitor",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

```json
{
  "type": "sensorData",
  "data": {
    "voltage": "14.50",
    "current": "3.20",
    "temperature": "32.5",
    "lightIntensity": "850",
    "power": "46.40",
    "classification": "excellent"
  }
}
```

## Testing

### Menggunakan cURL

```bash
# Health check
curl https://your-worker.workers.dev/api/health

# Submit data
curl -X POST https://your-worker.workers.dev/api/sensor-data \
  -H "Content-Type: application/json" \
  -d '{
    "voltage": 14.5,
    "current": 3.2,
    "lightIntensity": 850,
    "temperature": 32.5
  }'

# Get data
curl https://your-worker.workers.dev/api/sensor-data?limit=10

# Get stats
curl https://your-worker.workers.dev/api/stats
```

### Menggunakan Postman

Import collection dengan endpoints di atas.

## Monitoring & Logging

```bash
# View real-time logs
npm run tail
```

## Environment Variables

Tambahkan di Cloudflare Dashboard atau `wrangler.toml`:

```toml
[env.production]
vars = { ENVIRONMENT = "production" }
```

## Troubleshooting

### Error: "KV namespace not found"

Pastikan sudah membuat KV namespace dan update ID di `wrangler.toml`.

### Error: "Durable Object not found"

Deploy ulang dengan migration:

```bash
npm run deploy
```

### WebSocket connection failed

Pastikan menggunakan protocol yang benar:
- Development: `ws://localhost:8787/ws`
- Production: `wss://your-worker.workers.dev/ws`

## Limits

Cloudflare Workers Free Tier:
- 100,000 requests/day
- 1GB Workers KV storage
- 1,000 KV operations/day (free tier)

## Production Considerations

1. **Rate Limiting**: Implementasi rate limiting untuk mencegah abuse
2. **Authentication**: Tambahkan API key atau JWT authentication
3. **Data Backup**: Implementasi backup rutin ke R2 atau external storage
4. **Monitoring**: Setup Cloudflare Analytics dan Logs
5. **Custom Domain**: Setup custom domain untuk production

## License

MIT

## Support

Untuk pertanyaan atau issue, silakan buat issue di repository.
