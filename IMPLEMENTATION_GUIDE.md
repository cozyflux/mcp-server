# MCP Tools Implementation Guide

## Project Structure

```
src/
├── index.ts              # MCP Server (StdioServerTransport)
│                         # - Tool registry
│                         # - Request handlers
│                         # - Tool execution logic
│
├── tools/               # Tool implementations
│   ├── index.ts        # Export aggregator
│   ├── price.ts        # Price data tools
│   ├── wallet.ts       # Wallet tools
│   ├── defi.ts         # DeFi tools
│   ├── trading.ts      # Trading tools
│   ├── network.ts      # Network/Solana tools
│   ├── nft.ts          # NFT tools
│   ├── risk.ts         # Risk analysis tools
│   └── signals.ts      # Market signals tools
│
└── lib/                 # Utilities
    ├── config.ts       # Environment config
    └── real-data.ts    # API integrations
```

## Server Architecture (src/index.ts)

The main server file has 3 sections:

### 1. Tool Definition Section
Each tool is defined as a `ToolHandler` object with these properties:

```typescript
interface ToolHandler {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  handler: (args: Record<string, unknown>) => Promise<unknown>;
}
```

**Example: Price Tool**
```typescript
const priceTool_GetPrice: ToolHandler = {
  name: "get_price",
  description: "Get current price of a cryptocurrency in multiple currencies...",
  inputSchema: {
    type: "object",
    properties: {
      symbol: {
        type: "string",
        description: "Cryptocurrency symbol"
      },
      currencies: {
        type: "array",
        items: { type: "string" },
        description: "Target currencies"
      }
    },
    required: ["symbol", "currencies"]
  },
  handler: async (args) => {
    return priceHandlers.getPrice(
      args.symbol as string,
      args.currencies as string[]
    );
  }
};
```

### 2. Tool Registry Section
All tools are collected in a single registry:

```typescript
const toolRegistry: Record<string, ToolHandler> = {
  // Price tools
  get_price: priceTool_GetPrice,
  get_market_data: priceTool_GetMarketData,
  get_ohlcv: priceTool_GetOhlcv,

  // Wallet tools
  get_wallet_balance: walletTool_GetBalance,
  get_transactions: walletTool_GetTransactions,

  // ... 15 more tools
};
```

### 3. Server Setup Section

#### A. List Tools Handler
Responds to `tools/list` requests:

```typescript
server.setRequestHandler(ListToolsRequestSchema, async () => {
  const tools: Tool[] = Object.values(toolRegistry).map((tool) => ({
    name: tool.name,
    description: tool.description,
    inputSchema: tool.inputSchema,
  }));
  return { tools };
});
```

**What it does:**
1. Takes all tools from `toolRegistry`
2. Extracts: name, description, inputSchema (not the handler)
3. Returns the list to the client

**Client sees:**
```typescript
{
  tools: [
    {
      name: "get_price",
      description: "Get current price...",
      inputSchema: {...}
    },
    {
      name: "get_wallet_balance",
      description: "Get wallet balances...",
      inputSchema: {...}
    },
    // ... 19 more tools
  ]
}
```

#### B. Call Tool Handler
Executes tools on `tools/call` requests:

```typescript
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request;

  try {
    // 1. Find the tool
    const tool = toolRegistry[name];
    if (!tool) {
      return {
        content: [{
          type: "text",
          text: `Error: Unknown tool "${name}"`
        }],
        isError: true
      };
    }

    // 2. Execute the handler
    const result = await tool.handler(args);

    // 3. Return the result
    return {
      content: [{
        type: "text",
        text: JSON.stringify(result, null, 2)
      }]
    };
  } catch (error) {
    // 4. Handle errors
    const errorMessage = error instanceof Error ? error.message : String(error);
    return {
      content: [{
        type: "text",
        text: `Error executing tool "${name}": ${errorMessage}`
      }],
      isError: true
    };
  }
});
```

**Execution flow:**
```
Request received
    ↓
Tool "get_price" exists? YES
    ↓
Handler function: priceHandlers.getPrice("bitcoin", ["usd"])
    ↓
Returns: {symbol: "bitcoin", prices: {usd: 43250}, timestamp: "..."}
    ↓
Convert to JSON string
    ↓
Return: {content: [{type: "text", text: "{"symbol":...}"}], isError: false}
```

#### C. StdioServerTransport
Communication layer:

```typescript
async function main() {
  // 1. Validate config
  const configErrors = validateConfig();
  if (configErrors.length > 0) {
    console.error("Configuration errors:", configErrors);
    process.exit(1);
  }

  // 2. Create StdioServerTransport
  const transport = new StdioServerTransport();

  // 3. Connect server to transport
  await server.connect(transport);

  // 4. Log to stderr
  console.error("Solana Data MCP Server started successfully");
  console.error(`Available tools: ${Object.keys(toolRegistry).length}`);
}

main().catch((error) => {
  console.error("Server startup error:", error);
  process.exit(1);
});
```

**What StdioServerTransport does:**
- Listens on `stdin` for incoming JSON-RPC messages
- Sends responses to `stdout`
- Logs go to `stderr`
- Implements JSON-RPC 2.0 protocol

## Tool Implementation Files (src/tools/)

Each tool file contains:
1. **Tool definitions** (names, descriptions, schemas)
2. **Tool handlers** (exported functions)

### Example: price.ts

```typescript
// 1. Tool definitions (for registry)
export const priceTools = [
  {
    name: "get_price",
    description: "Get current price...",
    inputSchema: {
      // JSON Schema here
    }
  },
  // ... more tool definitions
];

// 2. Handler implementations
export async function getPrice(symbol: string, currencies: string[]) {
  // Call API, process data, return result
  return {
    symbol,
    prices: {
      usd: 43250,
      eur: 39800
    },
    timestamp: new Date().toISOString()
  };
}

export async function getMarketData(symbol: string, include?: string[]) {
  // Implementation...
  return {
    symbol,
    market_cap: "1B",
    volume_24h: "100M"
  };
}

// ... more handlers
```

### Usage in Main Server File

```typescript
// Import from tool file
import * as priceHandlers from "./tools/price.js";

// Use in tool handler
const priceTool_GetPrice: ToolHandler = {
  // ...
  handler: async (args) => {
    // Call the implementation function
    return priceHandlers.getPrice(
      args.symbol as string,
      args.currencies as string[]
    );
  }
};
```

## Complete Request/Response Cycle

### 1. Client Asks for Tools

**Request (JSON-RPC over stdin):**
```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/list",
  "params": {}
}
```

**Server Processing:**
```typescript
// Handler fires
server.setRequestHandler(ListToolsRequestSchema, async () => {
  // Get all tools from registry
  const tools = Object.values(toolRegistry).map(tool => ({
    name: tool.name,
    description: tool.description,
    inputSchema: tool.inputSchema
  }));
  return { tools };
});
```

**Response (JSON-RPC over stdout):**
```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "result": {
    "tools": [
      {
        "name": "get_price",
        "description": "Get current price...",
        "inputSchema": {
          "type": "object",
          "properties": {...},
          "required": [...]
        }
      },
      // ... 20 more tools
    ]
  }
}
```

### 2. Client Calls a Tool

**Request:**
```json
{
  "jsonrpc": "2.0",
  "id": 2,
  "method": "tools/call",
  "params": {
    "name": "get_price",
    "arguments": {
      "symbol": "bitcoin",
      "currencies": ["usd", "eur"]
    }
  }
}
```

**Server Processing:**
```
1. Extract name="get_price", args={symbol:"bitcoin", currencies:[...]}
2. Find tool: toolRegistry["get_price"] ✓
3. Call handler with args:
   - priceHandlers.getPrice("bitcoin", ["usd", "eur"])
4. Handler calls CoinGecko API:
   - GET /api/v3/simple/price?ids=bitcoin&vs_currencies=usd,eur
5. Process API response:
   - {bitcoin: {usd: 43250, eur: 39800}}
6. Return from handler:
   - {symbol: "bitcoin", prices: {...}, timestamp: "..."}
7. Convert to JSON string
8. Wrap in MCP response format
```

**Response:**
```json
{
  "jsonrpc": "2.0",
  "id": 2,
  "result": {
    "content": [
      {
        "type": "text",
        "text": "{\n  \"symbol\": \"bitcoin\",\n  \"prices\": {\n    \"usd\": 43250,\n    \"eur\": 39800\n  },\n  \"timestamp\": \"2024-04-08T12:30:00Z\"\n}"
      }
    ]
  }
}
```

## API Integration Layer (src/lib/real-data.ts)

Provides API helper functions:

```typescript
// CoinGecko integration
export async function fetchCoinGeckoData(endpoint: string, params?: Record<string, string>) {
  const baseUrl = "https://api.coingecko.com/api/v3";
  const queryParams = new URLSearchParams(params || {});
  const url = `${baseUrl}${endpoint}?${queryParams.toString()}`;
  
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`CoinGecko API error: ${response.status}`);
  }
  return response.json();
}

// Solana RPC integration
export async function solanaRpcCall(method: string, params: unknown[]) {
  const response = await fetch(config.solanaRpcUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method,
      params
    })
  });
  
  const data = await response.json();
  if (data.error) {
    throw new Error(`Solana RPC error: ${data.error.message}`);
  }
  return data.result;
}

// Jupiter API integration
export async function fetchJupiterData(endpoint: string, params?: Record<string, string>) {
  const url = `${config.jupiterApiUrl}${endpoint}?${new URLSearchParams(params).toString()}`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Jupiter API error: ${response.status}`);
  }
  return response.json();
}
```

**Usage in tool handlers:**

```typescript
export async function getPrice(symbol: string, currencies: string[]) {
  // Use the helper function
  const data = await fetchCoinGeckoData("/simple/price", {
    ids: symbol,
    vs_currencies: currencies.join(",")
  });
  
  return {
    symbol,
    prices: data[symbol],
    timestamp: new Date().toISOString()
  };
}
```

## Configuration (src/lib/config.ts)

Manages API keys and endpoints:

```typescript
export const config = {
  coinGeckoApiKey: process.env.COINGECKO_API_KEY || "",
  jupiterApiUrl: "https://api.jup.ag",
  solanaRpcUrl: process.env.SOLANA_RPC_URL || "https://api.mainnet-beta.solana.com",
  // ... more config
};

export function validateConfig(): string[] {
  const errors: string[] = [];
  
  if (!config.coinGeckoApiKey) {
    errors.push("COINGECKO_API_KEY not set");
  }
  
  return errors;
}
```

**Used at startup:**
```typescript
async function main() {
  const configErrors = validateConfig();
  if (configErrors.length > 0) {
    console.error("Configuration errors:", configErrors);
    process.exit(1);
  }
  // ... continue
}
```

## Data Flow Diagram

```
┌─────────────┐
│   Claude    │
└──────┬──────┘
       │ 1. "What's the price of Bitcoin?"
       │
┌──────▼──────────────────────────────────────┐
│ StdioServerTransport (stdin/stdout)          │
├──────────────────────────────────────────────┤
│ {"method":"tools/list"}                      │
│           ↓                                  │
│ {"method":"tools/call",                      │
│  "name":"get_price",                         │
│  "arguments":{...}}                          │
└──────┬──────────────────────────────────────┘
       │
       │ 2. tools/call with name="get_price"
       │
┌──────▼──────────────────────────────────────┐
│ MCP Server (index.ts)                        │
├──────────────────────────────────────────────┤
│ 1. Find tool in toolRegistry                 │
│ 2. Execute tool.handler(args)                │
│    └─> priceHandlers.getPrice(...)         │
└──────┬──────────────────────────────────────┘
       │
       │ 3. Call API
       │
┌──────▼──────────────────────────────────────┐
│ API Integration Layer (real-data.ts)         │
├──────────────────────────────────────────────┤
│ fetchCoinGeckoData("/simple/price", {...})  │
└──────┬──────────────────────────────────────┘
       │
       │ 4. HTTP request
       │
┌──────▼──────────────────────────────────────┐
│ External APIs                                │
├──────────────────────────────────────────────┤
│ - CoinGecko API                              │
│ - Jupiter API                                │
│ - Solana RPC                                 │
│ - News APIs                                  │
└──────┬──────────────────────────────────────┘
       │
       │ 5. API response
       │
┌──────▼──────────────────────────────────────┐
│ Handler Processing (tools/price.ts)          │
├──────────────────────────────────────────────┤
│ Process API data → Return structured result  │
└──────┬──────────────────────────────────────┘
       │
       │ 6. Result
       │
┌──────▼──────────────────────────────────────┐
│ MCP Server Response                          │
├──────────────────────────────────────────────┤
│ {content: [{type: "text", text: JSON}]}     │
└──────┬──────────────────────────────────────┘
       │
       │ 7. StdioServerTransport
       │
┌──────▼──────────────────────────────────────┐
│ Claude receives response                     │
└──────────────────────────────────────────────┘
```

## Adding a New Tool

### Step 1: Define the Tool Function

**File: src/tools/new-category.ts**
```typescript
export async function newToolFunction(param: string) {
  // Implementation
  return { result: "data" };
}
```

### Step 2: Create Tool Handler

**File: src/index.ts**
```typescript
import * as newHandlers from "./tools/new-category.js";

const newTool_Example: ToolHandler = {
  name: "new_tool",
  description: "What this tool does",
  inputSchema: {
    type: "object",
    properties: {
      param: {
        type: "string",
        description: "Parameter description"
      }
    },
    required: ["param"]
  },
  handler: async (args) => {
    return newHandlers.newToolFunction(args.param as string);
  }
};
```

### Step 3: Register in Tool Registry

```typescript
const toolRegistry = {
  // ... existing tools
  new_tool: newTool_Example
};
```

### Step 4: Test

Build and test:
```bash
npm run build
npm start

# In another terminal, send request
echo '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"new_tool","arguments":{"param":"value"}}}' | node dist/index.js
```

## Performance Optimization

### Caching
```typescript
const priceCache = new Map<string, {data: unknown; time: number}>();

export async function getPrice(symbol: string, currencies: string[]) {
  const cacheKey = `${symbol}-${currencies.join(',')}`;
  const cached = priceCache.get(cacheKey);
  
  // Use cache if < 1 minute old
  if (cached && Date.now() - cached.time < 60000) {
    return cached.data;
  }
  
  // Fetch fresh data
  const data = await fetchCoinGeckoData(...);
  priceCache.set(cacheKey, {data, time: Date.now()});
  return data;
}
```

### Batching
```typescript
export async function getMultiplePrices(symbols: string[], currencies: string[]) {
  // Fetch all prices in one API call
  const data = await fetchCoinGeckoData("/simple/price", {
    ids: symbols.join(","),
    vs_currencies: currencies.join(",")
  });
  return data;
}
```

### Rate Limiting
```typescript
const rateLimiter = new RateLimiter(10, 60000); // 10 requests per minute

handler: async (args) => {
  await rateLimiter.wait();
  return await tool.handler(args);
}
```

## Testing

```typescript
// Test the tool locally
import { getPrice } from "./tools/price.js";

async function test() {
  const result = await getPrice("bitcoin", ["usd"]);
  console.log(result);
}

test().catch(console.error);
```

## Debugging

Enable verbose logging:

```typescript
handler: async (args) => {
  console.error(`[${name}] Input:`, args);
  const result = await implementation(args);
  console.error(`[${name}] Output:`, result);
  return result;
}
```

View logs:
```bash
npm run dev 2>&1 | tee server.log
```

## Summary

The MCP server structure:

1. **src/index.ts** - Main server with tool registry and handlers
2. **src/tools/*.ts** - Tool implementations (functions)
3. **src/lib/real-data.ts** - API integrations
4. **src/lib/config.ts** - Configuration management
5. **StdioServerTransport** - Communication layer

Each tool follows this flow:
```
Client Request → StdioServerTransport → Tool Registry → Handler Function →
API Integration → Process Response → Return Result → StdioServerTransport →
Client Response
```
