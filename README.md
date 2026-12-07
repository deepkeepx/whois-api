# whois-api

[![Docker Pulls](https://img.shields.io/docker/pulls/deepkeepx/whois-api?style=flat-square)](https://hub.docker.com/r/deepkeepx/whois-api)
[![License](https://img.shields.io/badge/license-MIT-blue.svg?style=flat-square)](LICENSE)
[![Architecture](https://img.shields.io/badge/arch-amd64%20%7C%20arm64-blue?style=flat-square)](https://hub.docker.com/r/deepkeepx/whois-api)
[![Node](https://img.shields.io/badge/node-%E2%89%A518-green?style=flat-square)](package.json)

**English** | [简体中文](README_zh.md)

`whois-api` is a lightweight, **zero-third-party-dependency** WHOIS lookup HTTP API built with **Koa**. It queries domain registration data directly over raw TCP sockets to the authoritative WHOIS servers — no external API keys, no rate limits from upstream providers, fully self-contained and horizontally scalable.

> 💡 **Docker Image**: [https://hub.docker.com/r/deepkeepx/whois-api](https://hub.docker.com/r/deepkeepx/whois-api)

---

### ✨ Features

- **Native TCP WHOIS** — Uses Node.js built-in `net` module. No `whois` npm package, no third-party API keys, no upstream rate limits.
- **Smart Server Resolution** — Ships with a curated TLD → WHOIS server map (`constants/tldServers.js`); unknown TLDs are resolved dynamically via IANA referral (`core/resolver.js`).
- **Structured Parsing** — Raw WHOIS text is normalized into a clean JSON object using declarative field rules (`constants/fieldRules.js` + `core/parser.js`), with dates standardized (`utils/time.js`).
- **Response Caching** — In-memory cache with TTL (`utils/cache.js`) avoids hammering registry servers; the `cached` flag in the response tells you the source.
- **Rate Limiting & Concurrency Guard** — Per-IP rate limiting (`utils/rateLimit.js`) and a semaphore (`utils/semaphore.js`) cap simultaneous upstream sockets to protect both you and the registries.
- **Uniform Envelope** — Every response is wrapped as `{ code, msg, data }` (`utils/envelope.js`) for predictable client handling.
- **Structured Logging** — Request/response logging with timing (`utils/logger.js`).
- **Lightweight & Secure** — Alpine-based image (~50 MB), runs as a non-root user.
- **Auto Multi-Arch** — Pure JavaScript with no native addons, built on the official `node:18-alpine` image, so it runs on `linux/amd64` and `linux/arm64` automatically — no cross-compilation needed.

---

### 🚀 Quick Start

#### 1. Run with Docker Compose

Create a `docker-compose.yml`:

```yaml
services:
  whois-api:
    image: deepkeepx/whois-api:latest
    container_name: whois-api
    restart: always
    ports:
      - "8080:8080"
    environment:
      - TZ=Asia/Shanghai
    healthcheck:
      test: ["CMD", "curl", "-f", "http://127.0.0.1:8080/health"]
      interval: 10s
      timeout: 5s
      retries: 3
      start_period: 30s
```

```bash
docker compose up -d
```

#### 2. Or with a single `docker run` command

```bash
docker run -d \
    --name whois-api \
    --restart always \
    -p 8080:8080 \
    -e TZ=Asia/Shanghai \
    deepkeepx/whois-api:latest
```

#### 3. Run locally (Node.js ≥ 18)

```bash
cp .env.example .env   # optional, sensible defaults are built in
npm install
npm run dev            # hot-reload (node --watch)
npm start              # production
```

---

### 🔌 API Usage

#### 1. WHOIS Lookup

**Endpoint**: `GET /whois?domain=<domain>`

| Parameter | Type   | Required | Description                 |
| :-------- | :----- | :------- | :-------------------------- |
| `domain`  | string | Yes      | Domain name to look up      |

**Request Example**

```bash
curl "http://localhost:8080/whois?domain=baidu.com"
```

**Success Response**

```json
{
    "code": 0,
    "msg": "查询成功",
    "data": {
        "domain": "baidu.com",
        "server": "whois.verisign-grs.com",
        "domainName": "BAIDU.COM",
        "registrar": "MarkMonitor Inc.",
        "registrarWhois": "whois.markmonitor.com",
        "registrarIANAId": "292",
        "creationDate": "1999-10-11 11:05:17",
        "updateDate": "2026-08-17 07:44:00",
        "expiryDate": "2028-10-11 11:05:17",
        "status": [
            "clientDeleteProhibited",
            "clientTransferProhibited",
            "clientUpdateProhibited"
        ],
        "nameservers": [
            "ns1.baidu.com",
            "ns2.baidu.com",
            "ns3.baidu.com",
            "ns4.baidu.com",
            "ns7.baidu.com"
        ],
        "dnssec": "unsigned",
        "abuseEmail": "abusecomplaints@markmonitor.com",
        "abusePhone": "+1.2083895740",
        "raw": "Domain Name: BAIDU.COM ...",
        "cached": false
    }
}
```

**Error Responses**

```json
{
    "code": 1,
    "msg": "Invalid domain format",
    "data": null
}
```

#### 2. Health Check

**Endpoint**: `GET /health` — for container liveness / readiness probes.

```json
{
    "code": 0,
    "msg": "ok",
    "data": {
        "cacheSize": 1,
        "pending": 0,
        "sockets": {
            "active": 0,
            "queued": 0
        }
    }
}
```

---

### 🏗️ Architecture

```text
whois-api/
    app.js                  # Koa bootstrap, global error handler, listen
    src/
        config/             # runtime configuration (.env → typed config)
        constants/
            tldServers.js   # TLD → authoritative WHOIS server map
            fieldRules.js   # declarative key→field parsing rules
        controllers/
            whoisController.js  # HTTP handlers (/health, /whois)
        core/
            socketClient.js # raw TCP client (net.Socket, port 43)
            resolver.js     # TLD server resolution + IANA referral
            parser.js       # raw text → structured object
        middleware/         # error handling, logging, rate-limit wiring
        routes/             # router definitions
        utils/
            envelope.js     # { code, msg, data } response builder
            domain.js       # domain validation / normalization
            cache.js        # TTL in-memory cache
            rateLimit.js    # per-IP request throttling
            semaphore.js    # concurrency cap on upstream sockets
            time.js         # date normalization helpers
            logger.js       # structured logging
    Dockerfile              # node:18-alpine, non-root
    package.json
```

**Request pipeline**

```text
GET /whois?domain=...
    → domain.js (validate)
    → cache.js (hit? return with cached:true)
    → semaphore.js (acquire slot)
    → resolver.js (pick WHOIS server)
    → socketClient.js (raw TCP query)
    → parser.js + fieldRules.js + time.js (structure)
    → cache.js (store)
    → envelope.js (wrap response)
```

---

### 📋 Response Field Reference

| Field             | Type        | Description                                   |
| :---------------- | :---------- | :-------------------------------------------- |
| `domain`          | string      | Queried domain (lowercased)                   |
| `server`          | string      | WHOIS server that answered                    |
| `domainName`      | string      | Domain name as reported by registry           |
| `registrar`       | string      | Accredited registrar name                     |
| `registrarWhois`  | string      | Registrar's own WHOIS server                  |
| `registrarIANAId` | string/null | Registrar IANA ID                             |
| `creationDate`    | string/null | Domain creation date                          |
| `updateDate`      | string/null | Last update date                              |
| `expiryDate`      | string/null | Registration expiry date                      |
| `status`          | string[]    | EPP status codes                              |
| `nameservers`     | string[]    | Authoritative nameservers                     |
| `dnssec`          | string/null | DNSSEC status                                 |
| `abuseEmail`      | string/null | Registrar abuse contact email                 |
| `abusePhone`      | string/null | Registrar abuse contact phone                 |
| `raw`             | string      | Full raw WHOIS response text                  |
| `cached`          | boolean     | `true` if served from cache                   |

---

### ⚙️ Environment Variables

All values are validated and clamped at startup (`src/config/index.js`) — out-of-range or non-numeric input silently falls back to the default, so a misconfigured env never crashes the service.

#### General

| Variable | Description | Default | Range |
| :------- | :---------- | :------ | :---- |
| `PORT` | HTTP listen port | `8080` | `1–65535` |
| `TRUST_PROXY` | Trust `X-Forwarded-For` for client IP (set `1`/`true` behind a reverse proxy) | `false` | bool |
| `COOKIE_KEY` | Key used for signed cookies | `deepkeepx-whois-api-dev-key` | string |
| `LOG_LEVEL` | Logger verbosity (`error` / `warn` / `info` / `debug`) | `info` | string |
| `HEAP_WATCHDOG_MB` | RSS heap threshold that triggers a GC warning; `0` disables the watchdog | `512` | `0–8192` |
| `HEAP_WATCHDOG_INTERVAL` | Heap watchdog sampling interval (ms) | `30000` | `5000–600000` |

#### Upstream WHOIS Socket (`config.socket`)

| Variable | Description | Default | Range |
| :------- | :---------- | :------ | :---- |
| `WHOIS_TIMEOUT` | Per-query TCP timeout to the WHOIS server (ms) | `8000` | `1000–30000` |
| `WHOIS_MAX_BYTES` | Max response size accepted from an upstream server (bytes) | `262144` | `4096–4194304` |
| `WHOIS_MAX_LINE` | Max length of a single WHOIS line before it is truncated (chars) | `512` | `64–4096` |

#### Parser Limits (`config.parser`)

| Variable | Description | Default | Range |
| :------- | :---------- | :------ | :---- |
| `WHOIS_MAX_LINES` | Max lines the parser will process per response | `4000` | `100–50000` |
| `WHOIS_MAX_ARRAY` | Max items kept in array fields (`status`, `nameservers`, …) | `64` | `4–512` |
| `WHOIS_MAX_RAW_ECHO` | Max chars of the raw text echoed into the `raw` field; `0` disables | `16384` | `0–262144` |

#### Cache (`config.cache`)

| Variable | Description | Default | Range |
| :------- | :---------- | :------ | :---- |
| `CACHE_TTL` | Cache entry lifetime (seconds); `0` disables caching | `900` | `0–86400` |
| `CACHE_MAX_ENTRIES` | Max entries held in the in-memory cache | `2000` | `10–100000` |
| `CACHE_SWEEP_INTERVAL` | Expired-entry sweep interval (ms) | `60000` | `5000–3600000` |

#### Concurrency (`config.concurrency`)

| Variable | Description | Default | Range |
| :------- | :---------- | :------ | :---- |
| `MAX_CONCURRENCY` | Semaphore cap on simultaneous upstream WHOIS sockets | `32` | `1–512` |
| `MAX_QUEUE` | Max requests queued while all sockets are busy; `0` rejects immediately | `128` | `0–4096` |

#### Rate Limiting (`config.rateLimit`)

| Variable | Description | Default | Range |
| :------- | :---------- | :------ | :---- |
| `RATE_WINDOW` | Sliding-window duration (ms) | `60000` | `1000–3600000` |
| `RATE_MAX` | Max requests per window per client IP | `60` | `1–100000` |

#### HTTP Server (`config.server`)

| Variable | Description | Default | Range |
| :------- | :---------- | :------ | :---- |
| `HEADERS_TIMEOUT` | Time allowed to receive request headers (ms) | `10000` | `1000–120000` |
| `REQUEST_TIMEOUT` | Total time allowed per request (ms) | `30000` | `1000–300000` |
| `KEEP_ALIVE_TIMEOUT` | Idle keep-alive socket timeout (ms) | `5000` | `1000–120000` |
| `MAX_REQUESTS_PER_SOCKET` | Requests served per keep-alive socket before recycling | `100` | `1–10000` |
| `MAX_HEADERS_COUNT` | Max request headers accepted per connection | `64` | `1–1000` |
| `SHUTDOWN_TIMEOUT` | Graceful-shutdown drain window (ms) | `10000` | `1000–60000` |

> 💡 Numeric variables accept only finite numbers; anything else (including empty) uses the default. Booleans are `1` / `true` (case-insensitive); everything else is `false`.

---

### 🏗️ Build & Push (Optional)

This is a pure JavaScript project with no native addons, so a plain `docker build` already produces an image that matches your host architecture. Docker pulls the correct `node:18-alpine` variant automatically on `amd64` and `arm64`.

```bash
# Build locally (automatically matches your current CPU arch)
docker build -t deepkeepx/whois-api:latest .
```

If you want to publish a single tag that works on **both** `amd64` and `arm64` for all users, build a multi-arch manifest once:

```bash
docker buildx create --use
docker buildx build \
    --platform linux/amd64,linux/arm64 \
    -t deepkeepx/whois-api:latest \
    --push .
```

---

### 📄 License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.

Copyright 2026 DeepkeepX.