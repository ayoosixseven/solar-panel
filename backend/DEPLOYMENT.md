# 📦 Deployment Guide

Panduan lengkap untuk deploy Solar Panel Monitor Backend ke Cloudflare Workers.

## Prerequisites

- ✅ Node.js v16 atau lebih baru
- ✅ npm atau yarn
- ✅ Akun Cloudflare (gratis)
- ✅ Git (optional)

## Quick Start (Automated)

### 1. Clone atau Extract Project

```bash
cd backend
```

### 2. Run Setup Script

```bash
chmod +x scripts/setup.sh
./scripts/setup.sh
```

Script ini akan:
- Install dependencies
- Login ke Cloudflare
- Membuat KV namespaces
- Update wrangler.toml

### 3. Deploy

```bash
npm run deploy
# atau
./scripts/deploy.sh
```

## Manual Setup

Jika automated setup tidak bekerja, ikuti langkah manual:

### Step 1: Install Dependencies

```bash
npm install
```

### Step 2: Install Wrangler CLI

```bash
npm install -g wrangler
```

### Step 3: Login ke Cloudflare

```bash
wrangler login
```

Browser akan terbuka untuk authentication.

### Step 4: Create KV Namespaces

```bash
# Production
wrangler kv:namespace create SENSOR_DATA

# Preview (development)
wrangler kv:namespace create SENSOR_DATA --preview
```

Output akan memberikan ID seperti:
```
{ binding = "SENSOR_DATA", id = "abc123def456", preview_id = "xyz789abc012" }
```

### Step 5: Update wrangler.toml

Edit file `wrangler.toml` dan ganti placeholder dengan ID yang didapat:

```toml
kv_namespaces = [
  { binding = "SENSOR_DATA", id = "abc123def456", preview_id = "xyz789abc012" }
]
```

### Step 6: Test Locally

```bash
npm run dev
```

Backend akan berjalan di `http://localhost:8787`

Test dengan:
```bash
curl http://localhost:8787/api/health
```

### Step 7: Deploy to Production

```bash
npm run deploy
```

## Post-Deployment

### Get Your Worker URL

Setelah deploy, Cloudflare akan memberikan URL seperti:
```
https://solar-panel-monitor.YOUR_SUBDOMAIN.workers.dev
```

### Test Production Endpoint

```bash
curl https://solar-panel-monitor.YOUR_SUBDOMAIN.workers.dev/api/health
```

Expected response:
```json
{
  "status": "healthy",
  "timestamp": "2024-01-01T00:00:00.000Z",
  "service": "solar-panel-monitor"
}
```

### Update Frontend Configuration

Update URL di frontend React app:

```javascript
// App.js
const [settings, setSettings] = useState({
  // ...
  backendUrl: 'https://solar-panel-monitor.YOUR_SUBDOMAIN.workers.dev'
});
```

## Custom Domain (Optional)

### 1. Add Custom Domain di Cloudflare Dashboard

1. Login ke [Cloudflare Dashboard](https://dash.cloudflare.com/)
2. Pilih Workers & Pages
3. Pilih worker Anda
4. Klik "Triggers" tab
5. Klik "Add Custom Domain"
6. Masukkan domain (contoh: `api.yourdomain.com`)
7. Follow DNS setup instructions

### 2. Update wrangler.toml

```toml
[env.production]
routes = [
  { pattern = "api.yourdomain.com/*", zone_name = "yourdomain.com" }
]
```

### 3. Deploy Again

```bash
npm run deploy
```

## Environment Management

### Development Environment

```bash
npm run dev
```

Gunakan file `.dev.vars` untuk environment variables:

```bash
cp .dev.vars.example .dev.vars
# Edit .dev.vars sesuai kebutuhan
```

### Production Environment

Set environment variables via Cloudflare Dashboard atau `wrangler.toml`:

```toml
[env.production]
vars = {
  ENVIRONMENT = "production",
  API_VERSION = "v1"
}
```

## Monitoring & Logs

### Real-time Logs

```bash
npm run tail
```

### Cloudflare Dashboard

1. Login ke [Cloudflare Dashboard](https://dash.cloudflare.com/)
2. Pilih Workers & Pages
3. Pilih worker Anda
4. Lihat Analytics, Logs, dan Metrics

## CI/CD Setup

### GitHub Actions

Create `.github/workflows/deploy.yml`:

```yaml
name: Deploy to Cloudflare Workers

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3

      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '18'

      - name: Install dependencies
        run: npm ci
        working-directory: backend

      - name: Deploy to Cloudflare Workers
        uses: cloudflare/wrangler-action@v3
        with:
          apiToken: ${{ secrets.CLOUDFLARE_API_TOKEN }}
          workingDirectory: backend
```

Setup secrets di GitHub:
- `CLOUDFLARE_API_TOKEN`: Get from Cloudflare Dashboard > My Profile > API Tokens

## Rollback

### Rollback ke Versi Sebelumnya

```bash
# List deployments
wrangler deployments list

# Rollback ke deployment tertentu
wrangler rollback [DEPLOYMENT_ID]
```

## Scaling & Performance

### Workers Plan Limits

**Free Tier:**
- 100,000 requests/day
- 10ms CPU time/request
- 1 GB Workers KV storage
- 1,000 KV operations/day

**Paid ($5/month):**
- 10 million requests/month (included)
- 50ms CPU time/request
- Unlimited KV operations
- 1 GB KV storage (included)

### Optimization Tips

1. **Enable KV Cache**
   ```javascript
   await env.SENSOR_DATA.get(key, { cacheTtl: 300 });
   ```

2. **Batch Operations**
   ```javascript
   await Promise.all(ids.map(id => env.SENSOR_DATA.get(id)));
   ```

3. **Limit Data Retention**
   - Default: 1000 records per day
   - Adjust in code if needed

## Troubleshooting

### Error: "Authentication required"

```bash
wrangler logout
wrangler login
```

### Error: "KV namespace not found"

Verify IDs in `wrangler.toml` match your KV namespaces:

```bash
wrangler kv:namespace list
```

### Error: "Script too large"

Workers have a 1MB size limit. Optimize imports:

```javascript
// Bad: import entire library
import _ from 'lodash';

// Good: import specific functions
import { map } from 'lodash';
```

### Error: "CPU time limit exceeded"

Optimize heavy operations:
- Use async/await properly
- Avoid blocking operations
- Consider Worker-to-Worker communication

### Deploy Timeout

```bash
# Increase timeout
wrangler deploy --timeout 60000
```

## Security Best Practices

### 1. API Authentication (Production)

Add API key authentication:

```javascript
const API_KEY = env.API_KEY;

if (request.headers.get('X-API-Key') !== API_KEY) {
  return new Response('Unauthorized', { status: 401 });
}
```

Set in Cloudflare Dashboard:
```
Settings > Variables > Environment Variables
Name: API_KEY
Value: your-secret-key
```

### 2. Rate Limiting

```javascript
// Simple rate limiting
const rateLimiter = {
  async check(ip, env) {
    const key = `rate:${ip}`;
    const count = await env.SENSOR_DATA.get(key) || 0;

    if (count > 100) { // 100 requests per minute
      return false;
    }

    await env.SENSOR_DATA.put(key, count + 1, { expirationTtl: 60 });
    return true;
  }
};
```

### 3. CORS Configuration

Update CORS for production:

```javascript
const corsHeaders = {
  'Access-Control-Allow-Origin': 'https://yourdomain.com',
  // ...
};
```

### 4. Input Validation

Already implemented in code:
- Type checking
- Range validation
- Sanitization

## Backup & Recovery

### Export Data

```bash
# Export all KV data
wrangler kv:key list --namespace-id=YOUR_NAMESPACE_ID > keys.json

# Backup individual keys
wrangler kv:key get KEY_NAME --namespace-id=YOUR_NAMESPACE_ID
```

### Import Data

```bash
wrangler kv:key put KEY_NAME --path=VALUE_FILE --namespace-id=YOUR_NAMESPACE_ID
```

## Cost Estimation

### Free Tier Usage

With default settings (2s interval):
- Requests per day: ~43,200 (within 100k limit)
- KV operations: ~43,200 (exceed free tier)

**Recommendation:** Use Paid plan ($5/month) for production.

### Paid Plan Costs

Base: $5/month includes:
- 10 million requests
- Unlimited KV operations
- 1 GB storage

Additional:
- $0.50 per million requests
- $0.50 per GB storage

**Example:** 1 million requests/month = $5/month (within included)

## Support & Help

### Documentation
- [Cloudflare Workers Docs](https://developers.cloudflare.com/workers/)
- [Workers KV Docs](https://developers.cloudflare.com/workers/runtime-apis/kv/)
- [Wrangler CLI Docs](https://developers.cloudflare.com/workers/wrangler/)

### Community
- [Cloudflare Community](https://community.cloudflare.com/)
- [Discord](https://discord.gg/cloudflaredev)

### Issues
- Check backend/README.md
- Review Cloudflare Workers logs
- Test with curl/Postman

## Next Steps

After successful deployment:

1. ✅ Update frontend with production URL
2. ✅ Setup Arduino/ESP32 with production URL
3. ✅ Test end-to-end flow
4. ✅ Setup monitoring and alerts
5. ✅ Configure custom domain (optional)
6. ✅ Implement authentication (recommended)
7. ✅ Setup CI/CD pipeline (recommended)

Happy deploying! 🚀
