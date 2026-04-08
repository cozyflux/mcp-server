# Testing & Deployment Guide

## Build & Verify

### 1. Build the Server

```bash
npm run build
```

Check for TypeScript errors:
```bash
npx tsc --noEmit
```

Verify build output:
```bash
ls -la dist/
# dist/
# ├── index.js
# ├── tools/
# │   ├── defi.js
# │   ├── index.js
# │   ├── network.js
# │   ├── nft.js
# │   ├── price.js
# │   ├── risk.js
# │   ├── signals.js
# │   ├── trading.js
# │   └── wallet.js
# └── lib/
#     ├── config.js
#     └── real-data.js
```

### 2. Test Server Startup

```bash
npm start
```

Expected output (stderr):
```
Solana Data MCP Server started successfully
Available tools: 21
Communication: StdioServerTransport enabled
```

Press Ctrl+C to stop.

## Unit Testing

### Test Individual Tools

Create `test/tools.test.ts`:

```typescript
import { describe, it, expect } from "@jest/globals";
import * as priceHandlers from "../src/tools/price.js";
import * as walletHandlers from "../src/tools/wallet.js";

describe("Price Tools", () => {
  it("should get price for bitcoin", async () => {
    const result = await priceHandlers.getPrice("bitcoin", ["usd"]);
    expect(result).toHaveProperty("symbol", "bitcoin");
    expect(result).toHaveProperty("prices");
    expect(result.prices).toHaveProperty("usd");
  });

  it("should get market data", async () => {
    const result = await priceHandlers.getMarketData("ethereum");
    expect(result).toHaveProperty("symbol", "ethereum");
    expect(result).toHaveProperty("market_cap");
  });
});

describe("Wallet Tools", () => {
  it("should get wallet balance", async () => {
    const result = await walletHandlers.getWalletBalance(
      "9B5X5ZzJ...",
      "solana"
    );
    expect(result).toHaveProperty("address");
    expect(result).toHaveProperty("balances");
    expect(Array.isArray(result.balances)).toBe(true);
  });
});
```

Run tests:
```bash
npm test
```

## Integration Testing

### Test MCP Protocol

Create a test client to test the server via StdioServerTransport:

**test/client.test.ts:**

```typescript
import { spawn } from "child_process";
import { test, expect } from "@jest/globals";

describe("MCP Server Integration", () => {
  let serverProcess: ReturnType<typeof spawn>;
  let messages: string[] = [];

  beforeEach(() => {
    // Start server
    serverProcess = spawn("node", ["dist/index.js"]);

    serverProcess.stdout!.on("data", (data) => {
      messages.push(data.toString());
    });

    serverProcess.stderr!.on("data", (data) => {
      console.error("[SERVER]", data.toString());
    });
  });

  afterEach(() => {
    serverProcess.kill();
  });

  test("should list tools", (done) => {
    const request = {
      jsonrpc: "2.0",
      id: 1,
      method: "tools/list",
      params: {}
    };

    serverProcess.stdin!.write(JSON.stringify(request) + "\n");

    setTimeout(() => {
      const response = messages.find(m => m.includes('"id":1'));
      expect(response).toContain("get_price");
      expect(response).toContain("get_wallet_balance");
      done();
    }, 1000);
  });

  test("should call tool", (done) => {
    const request = {
      jsonrpc: "2.0",
      id: 2,
      method: "tools/call",
      params: {
        name: "get_price",
        arguments: {
          symbol: "bitcoin",
          currencies: ["usd"]
        }
      }
    };

    serverProcess.stdin!.write(JSON.stringify(request) + "\n");

    setTimeout(() => {
      const response = messages.find(m => m.includes('"id":2'));
      expect(response).toContain("bitcoin");
      done();
    }, 2000);
  });
});
```

### Manual Testing

Test with curl (if HTTP transport available):

```bash
# Start server
npm start &
SERVER_PID=$!

# List tools
curl http://localhost:3000/tools/list

# Call tool
curl -X POST http://localhost:3000/tools/call \
  -H "Content-Type: application/json" \
  -d '{
    "name": "get_price",
    "arguments": {
      "symbol": "bitcoin",
      "currencies": ["usd"]
    }
  }'

# Stop server
kill $SERVER_PID
```

## Tool Validation Testing

### Create Test Suite for Each Tool

**test/validate-tools.ts:**

```typescript
import { toolRegistry } from "../src/index.js";

// Validate all tools have required properties
Object.entries(toolRegistry).forEach(([key, tool]) => {
  console.log(`Validating tool: ${key}`);

  // Check required properties
  if (!tool.name) throw new Error(`Tool missing name`);
  if (!tool.description) throw new Error(`Tool missing description`);
  if (!tool.inputSchema) throw new Error(`Tool missing inputSchema`);
  if (!tool.handler) throw new Error(`Tool missing handler`);

  // Check inputSchema structure
  const schema = tool.inputSchema as Record<string, unknown>;
  if (schema.type !== "object") {
    throw new Error(`Tool ${key} schema must be object type`);
  }

  console.log(`✓ ${key}`);
});

console.log(`\nAll ${Object.keys(toolRegistry).length} tools validated!`);
```

Run validation:
```bash
npx ts-node test/validate-tools.ts
```

## Error Handling Test

### Test Invalid Inputs

```bash
# Test missing required parameter
echo '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"get_price","arguments":{"currencies":["usd"]}}}' | node dist/index.js

# Test unsupported enum value
echo '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"get_ohlcv","arguments":{"symbol":"bitcoin","timeframe":"2h"}}}' | node dist/index.js

# Test unknown tool
echo '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"nonexistent_tool","arguments":{}}}' | node dist/index.js
```

## Performance Testing

### Load Testing

```bash
#!/bin/bash
# test-load.sh

start_time=$(date +%s)
requests=100
concurrent=5

for i in $(seq 1 $requests); do
  (
    echo '{"jsonrpc":"2.0","id":'$i',"method":"tools/call","params":{"name":"get_price","arguments":{"symbol":"bitcoin","currencies":["usd"]}}}' | \
    timeout 5 node dist/index.js > /dev/null 2>&1
  ) &

  if [ $((i % concurrent)) -eq 0 ]; then
    wait
  fi
done

wait
end_time=$(date +%s)
duration=$((end_time - start_time))

echo "Completed $requests requests in $duration seconds"
echo "Rate: $((requests / duration)) req/sec"
```

Run:
```bash
chmod +x test-load.sh
./test-load.sh
```

## Configuration Validation

### Test Different Configurations

**test-config1.env:**
```bash
COINGECKO_API_KEY=free_tier_key
SOLANA_RPC_URL=https://api.mainnet-beta.solana.com
MCP_TRANSPORT=stdio
```

Test with this config:
```bash
source test-config1.env
npm start
```

**test-config2.env (minimal):**
```bash
# Uses defaults
MCP_TRANSPORT=stdio
```

Test with minimal config:
```bash
source test-config2.env
npm start
```

## API Integration Testing

### Test CoinGecko Integration

```typescript
import { fetchCoinGeckoData } from "./src/lib/real-data.js";

async function testCoinGecko() {
  try {
    const data = await fetchCoinGeckoData("/simple/price", {
      ids: "bitcoin,ethereum",
      vs_currencies: "usd,eur"
    });
    console.log("CoinGecko test: PASS", data);
  } catch (error) {
    console.error("CoinGecko test: FAIL", error);
  }
}

testCoinGecko();
```

### Test Solana RPC Integration

```typescript
import { solanaRpcCall } from "./src/lib/real-data.js";

async function testSolanaRpc() {
  try {
    const epochInfo = await solanaRpcCall("getEpochInfo", []);
    console.log("Solana RPC test: PASS", epochInfo);
  } catch (error) {
    console.error("Solana RPC test: FAIL", error);
  }
}

testSolanaRpc();
```

## Deployment Checklist

### Pre-Deployment

- [ ] Code passes TypeScript compilation (`npx tsc --noEmit`)
- [ ] No linting errors (`npx eslint src/`)
- [ ] Unit tests pass (`npm test`)
- [ ] Integration tests pass
- [ ] All environment variables documented
- [ ] README.md updated
- [ ] CHANGELOG.md updated

### Build

- [ ] Clean build succeeds (`npm run build`)
- [ ] Dist folder created with all files
- [ ] No sensitive data in dist folder
- [ ] Source maps included (optional)

### Testing

- [ ] Server starts without errors
- [ ] All 21 tools available (`tools/list`)
- [ ] Sample tools work correctly
- [ ] Error handling works
- [ ] Configuration validation works

### Configuration

- [ ] API keys configured for target environment
- [ ] RPC endpoints correct for target network
- [ ] Logging level appropriate
- [ ] Rate limiting configured
- [ ] Timeouts set reasonably

### Deployment

- [ ] Files copied to production
- [ ] Process manager configured (PM2, systemd, etc.)
- [ ] Logs directory writable
- [ ] Environment variables set
- [ ] Health check passes
- [ ] Monitoring configured

### Post-Deployment

- [ ] Server running correctly
- [ ] Tools responding
- [ ] No errors in logs
- [ ] Performance acceptable
- [ ] Alerts configured

## Docker Deployment

### Dockerfile

```dockerfile
FROM node:18-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci --only=production

# Copy source
COPY src ./src
COPY tsconfig.json ./

# Build
RUN npm run build

# Expose (if using HTTP)
EXPOSE 3000

# Environment
ENV MCP_TRANSPORT=stdio
ENV NODE_ENV=production

# Start
CMD ["node", "dist/index.js"]
```

### Build Image

```bash
docker build -t mcp-server:latest .
```

### Run Container

```bash
docker run -it \
  -e COINGECKO_API_KEY=your-key \
  -e SOLANA_RPC_URL=https://api.mainnet-beta.solana.com \
  mcp-server:latest
```

## Monitoring

### Health Check Script

```bash
#!/bin/bash
# check-health.sh

# Test if server responds to tools/list
response=$(echo '{"jsonrpc":"2.0","id":1,"method":"tools/list","params":{}}' | timeout 5 node dist/index.js 2>/dev/null)

if echo "$response" | grep -q '"get_price"'; then
  echo "Server healthy: tools available"
  exit 0
else
  echo "Server unhealthy: tools not responding"
  exit 1
fi
```

### PM2 Configuration

**ecosystem.config.js:**

```javascript
module.exports = {
  apps: [{
    name: "mcp-server",
    script: "dist/index.js",
    watch: false,
    instances: 1,
    env: {
      NODE_ENV: "production",
      MCP_TRANSPORT: "stdio",
      COINGECKO_API_KEY: "your-key"
    },
    error_file: "logs/err.log",
    out_file: "logs/out.log",
    log_date_format: "YYYY-MM-DD HH:mm:ss Z",
    max_memory_restart: "500M",
    merge_logs: true
  }]
};
```

Start with PM2:
```bash
pm2 start ecosystem.config.js
pm2 logs mcp-server
pm2 stop mcp-server
pm2 delete mcp-server
```

## Troubleshooting

### Server Won't Start

```bash
# Check TypeScript errors
npx tsc --noEmit

# Check for missing dependencies
npm install

# Rebuild
npm run build

# Check Node version
node --version  # Should be 18+
```

### Tools Not Responding

```bash
# Check if server is running
ps aux | grep "node dist/index.js"

# Test directly
echo '{"jsonrpc":"2.0","id":1,"method":"tools/list","params":{}}' | node dist/index.js

# Check stderr for errors
npm start 2>&1 | head -20
```

### API Integration Issues

```bash
# Test CoinGecko API
curl "https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd"

# Test Solana RPC
curl -X POST https://api.mainnet-beta.solana.com \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"getEpochInfo","params":[]}'

# Check configuration
echo "COINGECKO_API_KEY: $COINGECKO_API_KEY"
echo "SOLANA_RPC_URL: $SOLANA_RPC_URL"
```

### Performance Issues

Check memory usage:
```bash
top -p $(pgrep -f "node dist/index.js")
```

Check response times:
```bash
# Measure single request
time echo '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"get_price","arguments":{"symbol":"bitcoin","currencies":["usd"]}}}' | node dist/index.js
```

## Release Process

### Version Bumping

```bash
# Update package.json
npm version patch   # 1.0.0 -> 1.0.1
npm version minor   # 1.0.0 -> 1.1.0
npm version major   # 1.0.0 -> 2.0.0

# Creates git tag automatically
git log --oneline | head -5
```

### Create Release

```bash
# Build
npm run build

# Tag
git tag v1.0.0

# Push
git push origin main --tags

# Create GitHub release
gh release create v1.0.0 --title "Version 1.0.0" --notes "..."
```

### Rollback

If deployment has issues:

```bash
# Revert last commit
git revert HEAD --no-edit
git push origin main

# Or checkout previous version
git checkout v0.9.0
npm run build
# Redeploy
```

## Summary

**Testing layers:**
1. **Unit Tests** - Individual functions
2. **Integration Tests** - MCP protocol
3. **Load Tests** - Performance
4. **Configuration Tests** - Environment
5. **API Tests** - External integrations

**Deployment checklist:**
- ✓ Build passes
- ✓ Tests pass
- ✓ Configuration ready
- ✓ Monitoring setup
- ✓ Rollback plan ready

**Ongoing monitoring:**
- Error logs
- Response times
- API rate limits
- Memory usage
- Tool availability
