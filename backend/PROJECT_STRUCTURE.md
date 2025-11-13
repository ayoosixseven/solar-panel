# 📁 Project Structure

Struktur lengkap project Solar Panel Monitor Backend.

```
backend/
├── src/
│   ├── index.js                 # Main Worker code (API routes, WebSocket)
│   └── arduino-simulator.js     # Data simulator untuk testing
│
├── arduino/
│   ├── esp32_solar_monitor.ino  # ESP32 Arduino code
│   └── README.md                # Arduino integration guide
│
├── scripts/
│   ├── setup.sh                 # Automated setup script
│   ├── deploy.sh                # Deployment script
│   └── test.sh                  # API testing script
│
├── examples/
│   ├── websocket-client.html    # Browser WebSocket client
│   └── nodejs-client.js         # Node.js WebSocket client
│
├── wrangler.toml                # Cloudflare Workers configuration
├── package.json                 # Dependencies & scripts
├── .gitignore                   # Git ignore rules
├── .dev.vars.example            # Environment variables template
│
├── README.md                    # Main documentation
├── DEPLOYMENT.md                # Deployment guide
├── QUICK_START.md               # Quick start guide
├── PROJECT_STRUCTURE.md         # This file
└── test-api.http                # API test file (REST Client)
```

## 📄 File Descriptions

### Core Files

#### `src/index.js`
Main Worker code containing:
- **Router Configuration**: Using itty-router for API routing
- **API Endpoints**:
  - `POST /api/sensor-data` - Submit sensor data
  - `GET /api/sensor-data` - Retrieve data with pagination
  - `GET /api/sensor-data/:id` - Get specific record
  - `GET /api/stats` - Get statistics
  - `DELETE /api/sensor-data` - Clear all data
  - `GET /api/health` - Health check
  - `GET /ws` - WebSocket endpoint
- **Classification Algorithm**: Performance scoring system
- **WebSocket Server**: Durable Object for real-time data
- **CORS Configuration**: Cross-origin resource sharing

#### `wrangler.toml`
Cloudflare Workers configuration:
- Worker name and compatibility date
- KV namespace bindings
- Durable Objects configuration
- Environment variables
- Deployment settings

#### `package.json`
Node.js project configuration:
- **Dependencies**: itty-router
- **Dev Dependencies**: wrangler
- **Scripts**:
  - `dev`: Local development server
  - `deploy`: Deploy to production
  - `tail`: View real-time logs
  - `kv:namespace:create`: Create KV namespace

### Testing Files

#### `src/arduino-simulator.js`
Simulates Arduino sensor data:
- Generates random sensor readings
- Sends data every 2 seconds
- Useful for testing without hardware
- Usage: `node src/arduino-simulator.js`

#### `test-api.http`
REST Client test file:
- HTTP requests for all API endpoints
- Different scenarios (excellent, good, poor, critical)
- Can be used with VS Code REST Client extension

#### `scripts/test.sh`
Automated API testing:
- Tests all endpoints
- Validates responses
- Color-coded output
- Usage: `./scripts/test.sh http://localhost:8787`

### Deployment Files

#### `scripts/setup.sh`
Automated setup script:
1. Install dependencies
2. Login to Cloudflare
3. Create KV namespaces
4. Update wrangler.toml
5. Run initial tests

#### `scripts/deploy.sh`
Deployment script:
1. Verify configuration
2. Deploy to Cloudflare
3. Display Worker URL
4. Show monitoring commands

### Arduino Integration

#### `arduino/esp32_solar_monitor.ino`
ESP32 Arduino code:
- WiFi connection management
- Sensor reading functions
- HTTP POST to backend
- Serial monitor output
- Error handling

#### `arduino/README.md`
Complete Arduino integration guide:
- Hardware requirements
- Pin configuration
- Sensor wiring diagrams
- Software setup
- Calibration guide
- Troubleshooting

### Examples

#### `examples/websocket-client.html`
Interactive WebSocket client:
- Beautiful UI with gradient design
- Real-time sensor data display
- Connection management
- Message log
- Works in any modern browser

#### `examples/nodejs-client.js`
Node.js WebSocket client:
- Command-line WebSocket client
- Real-time data monitoring
- Ping/pong implementation
- Clean console output

### Documentation

#### `README.md`
Main documentation covering:
- Features overview
- Technology stack
- Installation guide
- API documentation
- Algorithm explanation
- Testing instructions

#### `DEPLOYMENT.md`
Comprehensive deployment guide:
- Manual and automated setup
- Custom domain configuration
- Environment management
- Monitoring and logging
- CI/CD setup
- Security best practices
- Cost estimation

#### `QUICK_START.md`
5-minute quick start guide:
- Minimal setup steps
- Quick testing
- Frontend connection
- Arduino connection
- Troubleshooting

#### `PROJECT_STRUCTURE.md`
This file - complete project structure reference.

## 🔑 Key Concepts

### Workers KV Storage

Data structure:
```
sensor_{timestamp}_{random}    → Individual sensor record (JSON)
index_{YYYY-MM-DD}             → Array of sensor IDs for the day
```

Benefits:
- Fast global access
- Automatic replication
- Low latency reads
- Efficient indexing

### Durable Objects

Used for WebSocket server:
- Maintains persistent state
- Handles multiple connections
- Broadcasts to all clients
- Survives Worker restarts

### API Architecture

RESTful design:
- `POST` for data submission
- `GET` for data retrieval
- `DELETE` for data removal
- Consistent response format
- Proper HTTP status codes

### Classification System

4-factor scoring:
1. **Power Output** (40 points)
2. **Temperature** (30 points)
3. **Light Intensity** (20 points)
4. **Voltage Stability** (10 points)

Total: 100 points → Classification level

## 🚀 Deployment Flow

```
Local Development
├── Edit code
├── npm run dev
└── Test locally
    ↓
Version Control
├── git add .
├── git commit
└── git push
    ↓
Production Deploy
├── npm run deploy
├── Cloudflare builds
└── Global deployment
    ↓
Monitoring
├── npm run tail
├── Cloudflare Dashboard
└── Error tracking
```

## 🔄 Data Flow

```
Sensor (Arduino)
    ↓ HTTP POST
Backend (Workers)
    ↓ Store
Workers KV
    ↓ Broadcast
WebSocket
    ↓ Receive
Frontend (React)
    ↓ Display
User Interface
```

## 📦 Dependencies

### Production
- `itty-router`: ^4.0.0 - Lightweight routing

### Development
- `wrangler`: ^3.22.0 - Cloudflare CLI

### Arduino
- `ArduinoJson` - JSON serialization
- `HTTPClient` - HTTP requests
- `WiFi` - WiFi connectivity

## 🛠️ Development Workflow

### 1. Local Development
```bash
npm run dev
# Worker running at http://localhost:8787
```

### 2. Testing
```bash
# Terminal 1: Run worker
npm run dev

# Terminal 2: Run simulator
node src/arduino-simulator.js

# Terminal 3: Run tests
./scripts/test.sh http://localhost:8787
```

### 3. Deployment
```bash
# Deploy to production
npm run deploy

# Monitor logs
npm run tail
```

### 4. Frontend Integration
```javascript
// Update backendUrl in App.js
backendUrl: 'https://your-worker.workers.dev'
```

### 5. Arduino Integration
```cpp
// Update in esp32_solar_monitor.ino
const char* backendUrl = "https://your-worker.workers.dev/api/sensor-data";
```

## 📊 File Sizes

Approximate sizes:
```
src/index.js              ~15 KB
arduino/esp32_*.ino       ~8 KB
README.md                 ~25 KB
DEPLOYMENT.md             ~20 KB
Total project             ~100 KB
```

Cloudflare Workers limit: 1 MB (plenty of room for expansion)

## 🔐 Security Files

`.gitignore` prevents committing:
- `node_modules/`
- `.wrangler/`
- `.env` and `.dev.vars`
- Log files
- OS-specific files

## 🎯 Quick Commands

```bash
# Setup
./scripts/setup.sh

# Development
npm run dev

# Testing
./scripts/test.sh http://localhost:8787
node src/arduino-simulator.js

# Deployment
npm run deploy

# Monitoring
npm run tail

# KV Management
wrangler kv:key list --namespace-id=<ID>
wrangler kv:key get <KEY> --namespace-id=<ID>
```

## 📖 Further Reading

- [Cloudflare Workers Docs](https://developers.cloudflare.com/workers/)
- [Workers KV](https://developers.cloudflare.com/workers/runtime-apis/kv/)
- [Durable Objects](https://developers.cloudflare.com/workers/runtime-apis/durable-objects/)
- [Wrangler CLI](https://developers.cloudflare.com/workers/wrangler/)

## 💡 Tips

1. **Development**: Always test locally with `npm run dev` first
2. **Testing**: Use arduino-simulator.js for quick testing
3. **Debugging**: Use `npm run tail` for real-time logs
4. **Documentation**: Keep README.md updated with changes
5. **Backup**: Export KV data regularly
6. **Monitoring**: Check Cloudflare Dashboard for analytics

## 🤝 Contributing

When adding new features:
1. Update `src/index.js`
2. Add tests to `test-api.http`
3. Update documentation
4. Test locally
5. Deploy to production

---

This structure is designed for easy navigation, clear separation of concerns, and straightforward deployment. All components work together to create a robust, scalable solar panel monitoring system.
