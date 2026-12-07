# whois-api

[![Docker Pulls](https://img.shields.io/docker/pulls/deepkeepx/whois-api?style=flat-square)](https://hub.docker.com/r/deepkeepx/whois-api)
[![License](https://img.shields.io/badge/license-MIT-blue.svg?style=flat-square)](LICENSE)
[![Architecture](https://img.shields.io/badge/arch-amd64%20%7C%20arm64-blue?style=flat-square)](https://hub.docker.com/r/deepkeepx/whois-api)
[![Node](https://img.shields.io/badge/node-%E2%89%A518-green?style=flat-square)](package.json)

[English](README.md) | **简体中文**

`whois-api` 是一个基于 **Koa** 构建的轻量级、**零第三方依赖**的 WHOIS 查询 HTTP API。它通过原生 TCP Socket 直接向权威 WHOIS 服务器查询域名注册信息——无需外部 API Key，不受上游供应商频率限制，完全自包含且支持水平扩展。

> 💡 **Docker 镜像**: [https://hub.docker.com/r/deepkeepx/whois-api](https://hub.docker.com/r/deepkeepx/whois-api)

---

### ✨ 特性

- **原生 TCP WHOIS** — 使用 Node.js 内置的 `net` 模块。无需 `whois` npm 包，无需第三方 API Key，无上游频率限制。
- **智能服务器解析** — 内置 TLD → WHOIS 服务器映射表（`constants/tldServers.js`）；未知 TLD 会通过 IANA 动态解析（`core/resolver.js`）。
- **结构化解析** — 使用声明式字段规则（`constants/fieldRules.js` + `core/parser.js`）将原始 WHOIS 文本规范化为干净的 JSON 对象，并统一日期格式（`utils/time.js`）。
- **响应缓存** — 带 TTL 的内存缓存（`utils/cache.js`）避免频繁请求注册局服务器；响应中的 `cached` 字段会标明数据来源。
- **限流与并发控制** — 基于 IP 的限流（`utils/rateLimit.js`）和信号量（`utils/semaphore.js`）限制同时上游 Socket 数量，保护你和注册局服务器。
- **统一响应封装** — 所有响应均封装为 `{ code, msg, data }` 格式（`utils/envelope.js`），便于客户端统一处理。
- **结构化日志** — 带计时功能的请求/响应日志（`utils/logger.js`）。
- **轻量安全** — 基于 Alpine 镜像（~50 MB），以非 root 用户身份运行。
- **自动多架构适配** — 纯 JavaScript 项目，无原生 C++ 依赖，基于官方 `node:18-alpine` 镜像构建，因此在 `linux/amd64` 和 `linux/arm64` 上均可自动运行，无需交叉编译。

---

### 🚀 快速开始

#### 1. 使用 Docker Compose 运行

创建 `docker-compose.yml`：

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

#### 2. 或使用单条 `docker run` 命令

```bash
docker run -d \
    --name whois-api \
    --restart always \
    -p 8080:8080 \
    -e TZ=Asia/Shanghai \
    deepkeepx/whois-api:latest
```

#### 3. 本地运行 (Node.js ≥ 18)

```bash
cp .env.example .env   # 可选，内置了合理的默认值
npm install
npm run dev            # 热重载开发模式 (node --watch)
npm start              # 生产模式
```

---

### 🔌 API 接口

#### 1. WHOIS 查询

**接口**: `GET /whois?domain=<domain>`

| 参数     | 类型   | 必填 | 说明             |
| :------- | :----- | :--- | :--------------- |
| `domain` | string | 是   | 要查询的域名     |

**请求示例**

```bash
curl "http://localhost:8080/whois?domain=baidu.com"
```

**成功响应**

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

**错误响应**

```json
{
    "code": 1,
    "msg": "Invalid domain format",
    "data": null
}
```

#### 2. 健康检查

**接口**: `GET /health` — 用于容器存活/就绪探针。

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

### 🏗️ 架构设计

```text
whois-api/
    app.js                  # Koa 启动入口，全局错误处理，监听端口
    src/
        config/             # 运行时配置 (.env → 类型化配置)
        constants/
            tldServers.js   # TLD → 权威 WHOIS 服务器映射表
            fieldRules.js   # 声明式 key→field 解析规则
        controllers/
            whoisController.js  # HTTP 处理器 (/health, /whois)
        core/
            socketClient.js # 原生 TCP 客户端 (net.Socket, 43端口)
            resolver.js     # TLD 服务器解析 + IANA 回退
            parser.js       # 原始文本 → 结构化对象
        middleware/         # 错误处理、日志、限流中间件
        routes/             # 路由定义
        utils/
            envelope.js     # { code, msg, data } 响应封装器
            domain.js       # 域名校验与标准化
            cache.js        # TTL 内存缓存
            rateLimit.js    # 基于 IP 的请求限流
            semaphore.js    # 上游 Socket 并发控制
            time.js         # 日期标准化辅助函数
            logger.js       # 结构化日志
    Dockerfile              # node:18-alpine, 非 root 运行
    package.json
```

**请求处理流水线**

```text
GET /whois?domain=...
    → domain.js (校验域名)
    → cache.js (命中缓存？直接返回 cached:true)
    → semaphore.js (获取并发槽位)
    → resolver.js (选择 WHOIS 服务器)
    → socketClient.js (发起原生 TCP 查询)
    → parser.js + fieldRules.js + time.js (结构化解析)
    → cache.js (写入缓存)
    → envelope.js (封装响应)
```

---

### 📋 响应字段说明

| 字段              | 类型        | 说明                                       |
| :---------------- | :---------- | :----------------------------------------- |
| `domain`          | string      | 查询的域名（已转小写）                     |
| `server`          | string      | 响应该请求的 WHOIS 服务器地址              |
| `domainName`      | string      | 注册局报告的域名                           |
| `registrar`       | string      | 认证注册商名称                             |
| `registrarWhois`  | string      | 注册商自有的 WHOIS 服务器                  |
| `registrarIANAId` | string/null | 注册商 IANA ID                             |
| `creationDate`    | string/null | 域名创建日期                               |
| `updateDate`      | string/null | 最后更新日期                               |
| `expiryDate`      | string/null | 注册到期日期                               |
| `status`          | string[]    | EPP 状态码列表                             |
| `nameservers`     | string[]    | 权威 DNS 服务器列表                        |
| `dnssec`          | string/null | DNSSEC 状态                                |
| `abuseEmail`      | string/null | 注册商滥用联系邮箱                         |
| `abusePhone`      | string/null | 注册商滥用联系电话                         |
| `raw`             | string      | 完整的原始 WHOIS 响应文本                  |
| `cached`          | boolean     | 若为 `true` 表示数据来自缓存               |

---

### ⚙️ 环境变量

所有值在启动时（`src/config/index.js`）均会经过校验和边界截断——超出范围或非数字的输入会自动回退到默认值，因此错误的配置永远不会导致服务崩溃。

#### 通用配置 (General)

| 变量名 | 说明 | 默认值 | 取值范围 |
| :----- | :--- | :----- | :------- |
| `PORT` | HTTP 监听端口 | `8080` | `1–65535` |
| `TRUST_PROXY` | 信任 `X-Forwarded-For` 获取真实客户端 IP（反向代理后设为 `1`/`true`） | `false` | bool |
| `COOKIE_KEY` | 签名 Cookie 使用的密钥 | `deepkeepx-whois-api-dev-key` | string |
| `LOG_LEVEL` | 日志级别 (`error` / `warn` / `info` / `debug`) | `info` | string |
| `HEAP_WATCHDOG_MB` | 触发 GC 警告的 RSS 堆内存阈值；设为 `0` 禁用看门狗 | `512` | `0–8192` |
| `HEAP_WATCHDOG_INTERVAL` | 堆内存看门狗采样间隔 (ms) | `30000` | `5000–600000` |

#### 上游 WHOIS Socket (`config.socket`)

| 变量名 | 说明 | 默认值 | 取值范围 |
| :----- | :--- | :----- | :------- |
| `WHOIS_TIMEOUT` | 单次查询上游 WHOIS 服务器的 TCP 超时时间 (ms) | `8000` | `1000–30000` |
| `WHOIS_MAX_BYTES` | 允许接收的上游响应最大字节数 | `262144` | `4096–4194304` |
| `WHOIS_MAX_LINE` | 单行 WHOIS 文本的最大长度，超出将被截断 (chars) | `512` | `64–4096` |

#### 解析器限制 (`config.parser`)

| 变量名 | 说明 | 默认值 | 取值范围 |
| :----- | :--- | :----- | :------- |
| `WHOIS_MAX_LINES` | 单次响应中解析器处理的最大行数 | `4000` | `100–50000` |
| `WHOIS_MAX_ARRAY` | 数组字段（如 `status`, `nameservers`）保留的最大条目数 | `64` | `4–512` |
| `WHOIS_MAX_RAW_ECHO` | 响应 `raw` 字段中回显的原始文本最大字符数；设为 `0` 禁用 | `16384` | `0–262144` |

#### 缓存 (`config.cache`)

| 变量名 | 说明 | 默认值 | 取值范围 |
| :----- | :--- | :----- | :------- |
| `CACHE_TTL` | 缓存条目存活时间 (秒)；设为 `0` 禁用缓存 | `900` | `0–86400` |
| `CACHE_MAX_ENTRIES` | 内存缓存中保留的最大条目数 | `2000` | `10–100000` |
| `CACHE_SWEEP_INTERVAL` | 过期条目清理扫描间隔 (ms) | `60000` | `5000–3600000` |

#### 并发控制 (`config.concurrency`)

| 变量名 | 说明 | 默认值 | 取值范围 |
| :----- | :--- | :----- | :------- |
| `MAX_CONCURRENCY` | 信号量限制的同时上游 WHOIS Socket 最大并发数 | `32` | `1–512` |
| `MAX_QUEUE` | 当所有 Socket 占满时，允许排队等待的最大请求数；设为 `0` 直接拒绝 | `128` | `0–4096` |

#### 限流 (`config.rateLimit`)

| 变量名 | 说明 | 默认值 | 取值范围 |
| :----- | :--- | :----- | :------- |
| `RATE_WINDOW` | 滑动窗口时间长度 (ms) | `60000` | `1000–3600000` |
| `RATE_MAX` | 每个窗口内每个客户端 IP 允许的最大请求数 | `60` | `1–100000` |

#### HTTP 服务器 (`config.server`)

| 变量名 | 说明 | 默认值 | 取值范围 |
| :----- | :--- | :----- | :------- |
| `HEADERS_TIMEOUT` | 接收请求头的最大允许时间 (ms) | `10000` | `1000–120000` |
| `REQUEST_TIMEOUT` | 单个请求的总处理超时时间 (ms) | `30000` | `1000–300000` |
| `KEEP_ALIVE_TIMEOUT` | 空闲 Keep-Alive Socket 的超时时间 (ms) | `5000` | `1000–120000` |
| `MAX_REQUESTS_PER_SOCKET` | 单个 Keep-Alive Socket 回收前允许处理的最大请求数 | `100` | `1–10000` |
| `MAX_HEADERS_COUNT` | 单个连接允许接收的最大请求头数量 | `64` | `1–1000` |
| `SHUTDOWN_TIMEOUT` | 优雅停机时的请求排空窗口时间 (ms) | `10000` | `1000–60000` |

> 💡 数值型变量仅接受有限数字；任何非数字内容（包括空字符串）都会使用默认值。布尔型变量接受 `1` 或 `true`（不区分大小写）；其他任何值均视为 `false`。

---

### 🏗️ 构建与发布 (可选)

这是一个纯 JavaScript 项目，没有任何原生 C++ 依赖，因此普通的 `docker build` 就能生成匹配你宿主机架构的镜像。Docker 会在 `amd64` 和 `arm64` 上自动拉取正确的 `node:18-alpine` 底层镜像。

```bash
# 本地构建 (自动匹配当前 CPU 架构)
docker build -t deepkeepx/whois-api:latest .
```

如果你想发布一个**同时兼容** `amd64` 和 `arm64` 的镜像标签供所有用户使用，只需构建一次多架构 Manifest：

```bash
docker buildx create --use
docker buildx build \
    --platform linux/amd64,linux/arm64 \
    -t deepkeepx/whois-api:latest \
    --push .
```

---

### 📄 许可证

本项目基于 MIT 许可证开源 — 详见 [LICENSE](LICENSE) 文件。

Copyright 2026 DeepkeepX.