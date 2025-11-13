# ⚡ Quick Start Guide

Panduan cepat untuk menjalankan Solar Panel Monitor Backend dalam 5 menit.

## 🚀 Setup Cepat

### 1. Install Dependencies (1 menit)

```bash
cd backend
npm install
```

### 2. Setup Cloudflare (2 menit)

```bash
# Login ke Cloudflare
npx wrangler login

# Buat KV namespace
npx wrangler kv:namespace create SENSOR_DATA
npx wrangler kv:namespace create SENSOR_DATA --preview
```

Copy ID yang muncul, lalu edit `wrangler.toml`:

```toml
kv_namespaces = [
  { binding = "SENSOR_DATA", id = "PASTE_PROD_ID_HERE", preview_id = "PASTE_PREVIEW_ID_HERE" }
]
```

### 3. Test Locally (30 detik)

```bash
npm run dev
```

Buka browser: `http://localhost:8787/api/health`

Jika muncul `{"status":"healthy"}` → Berhasil! ✅

### 4. Test dengan Data Dummy (30 detik)

Terminal baru:

```bash
node src/arduino-simulator.js
```

Akan mengirim data dummy setiap 2 detik.

### 5. Deploy ke Production (1 menit)

```bash
npm run deploy
```

Done! Backend sudah live di internet. 🎉

## 🔗 Connect Frontend

Update `App.js`:

```javascript
const [settings, setSettings] = useState({
  backendUrl: 'https://your-worker.workers.dev' // Ganti dengan URL dari deploy
});
```

Enable "Use Real Backend Data" di settings.

## 🔌 Connect Arduino/ESP32

Edit `arduino/esp32_solar_monitor.ino`:

```cpp
const char* ssid = "Your_WiFi";
const char* password = "Your_Password";
const char* backendUrl = "https://your-worker.workers.dev/api/sensor-data";
```

Upload ke ESP32, buka Serial Monitor → Data terkirim! 📡

## 📊 Test API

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

## 🎯 Next Steps

✅ Backend berjalan
✅ Frontend terhubung
✅ Arduino mengirim data

**Production Ready Checklist:**
- [ ] Setup custom domain
- [ ] Add API authentication
- [ ] Setup monitoring
- [ ] Configure CORS for production domain
- [ ] Setup CI/CD

## 🆘 Troubleshooting

**Problem:** Cannot login to Cloudflare
**Solution:** `wrangler logout` kemudian `wrangler login`

**Problem:** KV namespace error
**Solution:** Verify IDs in `wrangler.toml`

**Problem:** Deploy timeout
**Solution:** Check internet connection, try again

**Problem:** Frontend cannot connect
**Solution:** Check CORS, verify URL, test with curl first

## 📚 Documentation

- Full docs: `README.md`
- Deployment guide: `DEPLOYMENT.md`
- Arduino guide: `arduino/README.md`
- API tests: `test-api.http`

## 💡 Tips

1. **Development:** Always use `npm run dev` untuk test local
2. **Logs:** Use `npm run tail` untuk real-time monitoring
3. **Testing:** Use `./scripts/test.sh http://localhost:8787` untuk automated testing
4. **Backup:** Export KV data regularly via Cloudflare Dashboard

## ⚡ One-Line Auto Setup (Linux/Mac)

```bash
cd backend && npm install && ./scripts/setup.sh && npm run dev
```

Selamat! Backend Anda sudah siap digunakan! 🎊
