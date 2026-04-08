# MCP Server Architecture & Tool Structure Guide

## Overview

This MCP (Model Context Protocol) server wraps Solana data fetching functions as standardized tools accessible to AI assistants like Claude. The server uses **StdioServerTransport** for bidirectional JSON-RPC communication.

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                    AI Assistant (Claude)                     │
└────────────────────┬────────────────────────────────────────┘
                     │
                     │ StdioServerTransport
                     │ (JSON-RPC over stdio)
                     │
┌────────────────────▼────────────────────────────────────────┐
│             MCP Server (src/index.ts)                       │
├─────────────────────────────────────────────────────────────┤
│ ┌─────────────────────────────────────────────────────────┐ │
│ │  Tool Registry                                          │ │
│ │  ┌──────────────────────────────────────────────────┐  │ │
│ │  │ Tool Name: "get_price"                          │  │ │
│ │  │ Description: "Get current price..."            │  │ │
│ │  │ InputSchema: {type, properties, required}      │  │ │
│ │  │ Handler: async (args) => ...                   │  │ │
│ │  └──────────────────────────────────────────────────┘  │ │
│ │  ┌──────────────────────────────────────────────────┐  │ │
│ │  │ Tool Name: "get_wallet_balance"                │  │ │
│ │  │ Description: "Get wallet balances..."          │  │ │
│ │  │ InputSchema: {...}                             │  │ │
│ │  │ Handler: async (args) => ...                   │  │ │
│ │  └──────────────────────────────────────────────────┘  │ │
│ │  ... (18 total tools)                                   │ │
│ └─────────────────────────────────────────────────────────┘ │
├─────────────────────────────────────────────────────────────┤
│ Request Handlers                                            │
│ ├─ ListToolsRequestSchema → Returns list of all tools      │
│ └─ CallToolRequestSchema → Executes tool and returns data  │
└─────────────────────────────────────────────────────────────┘
           │
           │ API Calls
           │
    ┌──────▼───────┬────────────┬──────────────┐
    │              │            │              │
  ▼  ▼           ▼  ▼        ▼  ▼        ▼  ▼
┌──────────┐ ┌────────┐ ┌───────────┐ ┌─────────┐
│ CoinGecko│ │Jupiter │ │Solana RPC │ │ Others  │
│   API    │ │   API  │ │           │ │   APIs  │ 
└──────────┘ └────────┘ └───────────┘ └─────────┘
```

## Tool Structure

Each tool in the registry must conform to this interface:

```typescript
interface ToolHandler {
  name: string;                              // Unique identifier
  description: string;                       // Human-readable purpose
  inputSchema: Record<string, unknown>;      // JSON Schema for validation
  handler: (args: Record<string, unknown>) => Promise<unknown>;  // Execution logic
}
```

### 1. Tool Name
- Unique identifier used by the client
- Snake case convention (e.g., `get_price`, `get_wallet_balance`)
- Used in `toolRegistry` as the key

**Example:**
```typescript
name: "get_price"
```

### 2. Description
- Clear explanation of what the tool does
- Should mention data sources and capabilities
- Helps AI understand when to use the tool

**Example:**
```typescript
description: "Get current price of a cryptocurrency in multiple currencies. 
             Returns real-time price data from CoinGecko."
```

### 3. Input Schema
- JSON Schema (JSON Schema Draft 7) for input validation
- Defines what parameters the tool accepts
- The client validates against this schema
- Supports required/optional parameters

**Structure:**
```typescript
inputSchema: {
  type: "object",
  properties: {
    paramName: {
      type: "string" | "number" | "array" | "boolean",
      description: "What this parameter does",
      enum: ["option1", "option2"],  // Optional: restrict values
      items: { type: "string" }      // For arrays: type of items
    }
  },
  required: ["paramName"]  // Required parameters
}
```

**Example:**
```typescript
inputSchema: {
  type: "object",
  properties: {
    symbol: {
      type: "string",
      description: "Cryptocurrency symbol (e.g., 'bitcoin', 'ethereum', 'solana')"
    },
    currencies: {
      type: "array",
      items: { type: "string" },
      description: "Target currencies (e.g., ['usd', 'eur', 'gbp'])"
    }
  },
  required: ["symbol", "currencies"]
}
```

### 4. Handler Function
- Async function that processes the tool call
- Receives parsed and validated arguments
- Should throw errors on failure
- Returns data that will be JSON stringified

**Pattern:**
```typescript
handler: async (args) => {
  // Type-cast arguments
  const symbol = args.symbol as string;
  const currencies = args.currencies as string[];
  
  // Call implementation function
  const result = await someImplementation(symbol, currencies);
  
  // Return result
  return result;
}
```

## Complete Tool Example

### Price Tool - `get_price`

```typescript
const priceTool_GetPrice: ToolHandler = {
  // Unique identifier
  name: "get_price",
  
  // Human-readable description
  description:
    "Get current price of a cryptocurrency in multiple currencies. " +
    "Returns real-time price data from CoinGecko.",
  
  // Input schema with validation
  inputSchema: {
    type: "object",
    properties: {
      symbol: {
        type: "string",
        description: "Cryptocurrency symbol (e.g., 'bitcoin', 'ethereum', 'solana')"
      },
      currencies: {
        type: "array",
        items: { type: "string" },
        description: "Target currencies (e.g., ['usd', 'eur', 'gbp'])"
      }
    },
    required: ["symbol", "currencies"]
  },
  
  // Handler that executes the tool
  handler: async (args) => {
    return priceHandlers.getPrice(
      args.symbol as string,
      args.currencies as string[]
    );
  }
};
```

### Usage by Client

```
Client Request:
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": {
    "name": "get_price",
    "arguments": {
      "symbol": "bitcoin",
      "currencies": ["usd", "eur"]
    }
  }
}

Server Response:
{
  "jsonrpc": "2.0",
  "id": 1,
  "result": {
    "content": [
      {
        "type": "text",
        "text": "{\n  \"symbol\": \"bitcoin\",\n  \"prices\": {...}\n}"
      }
    ]
  }
}
```

## Tool Registry

All tools are registered in a single registry object for easy access:

```typescript
const toolRegistry: Record<string, ToolHandler> = {
  // Price tools (3)
  get_price: priceTool_GetPrice,
  get_market_data: priceTool_GetMarketData,
  get_ohlcv: priceTool_GetOhlcv,

  // Wallet tools (2)
  get_wallet_balance: walletTool_GetBalance,
  get_transactions: walletTool_GetTransactions,

  // DeFi tools (2)
  get_yield_farming: defiTool_GetYieldFarming,
  get_liquidity_pools: defiTool_GetLiquidityPools,

  // Trading tools (2)
  get_orderbook: tradingTool_GetOrderbook,
  get_trade_history: tradingTool_GetTradeHistory,

  // Network tools (2)
  get_epoch_info: networkTool_GetEpochInfo,
  get_validator_info: networkTool_GetValidatorInfo,

  // NFT tools (1)
  get_nft_floor: nftTool_GetFloor,

  // Risk tools (3)
  get_risk: riskTool_GetRisk,
  get_liquidations: riskTool_GetLiquidations,
  get_mev_magnet: riskTool_GetMevMagnet,

  // Signals tools (3)
  get_fear_greed: signalsTool_GetFearGreed,
  get_news: signalsTool_GetNews,
  get_trending: signalsTool_GetTrending
};
```

**Total: 21 tools**

## Request/Response Flow

### 1. List Tools Request
Client asks for available tools:
```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/list",
  "params": {}
}
```

Server responds with tool definitions:
```typescript
// Handler code
server.setRequestHandler(ListToolsRequestSchema, async () => {
  const tools: Tool[] = Object.values(toolRegistry).map((tool) => ({
    name: tool.name,
    description: tool.description,
    inputSchema: tool.inputSchema,
  }));
  return { tools };
});
```

### 2. Call Tool Request
Client invokes a tool:
```json
{
  "jsonrpc": "2.0",
  "id": 2,
  "method": "tools/call",
  "params": {
    "name": "get_wallet_balance",
    "arguments": {
      "address": "9B5X5ZzJ...",
      "network": "solana"
    }
  }
}
```

Server executes and responds:
```typescript
// Handler code
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request;
  
  try {
    const tool = toolRegistry[name];
    if (!tool) {
      return {
        content: [
          {
            type: "text",
            text: `Error: Unknown tool "${name}"`
          }
        ],
        isError: true
      };
    }
    
    const result = await tool.handler(args);
    
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(result, null, 2)
        }
      ]
    };
  } catch (error) {
    return {
      content: [
        {
          type: "text",
          text: `Error: ${error.message}`
        }
      ],
      isError: true
    };
  }
});
```

## StdioServerTransport

The server uses **StdioServerTransport** for communication:

```typescript
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";

async function main() {
  // Create transport
  const transport = new StdioServerTransport();
  
  // Connect server to transport
  await server.connect(transport);
  
  // Logs go to stderr (stdout is reserved for MCP protocol)
  console.error("Server started");
}
```

### Why StdioServerTransport?

- **Bidirectional:** Can send and receive messages
- **Child Process:** Server runs as a child process of the client
- **JSON-RPC:** Uses JSON-RPC 2.0 protocol
- **stdio channels:**
  - **stdin:** Receive messages from client
  - **stdout:** Send responses to client
  - **stderr:** Log messages and debugging

### Message Flow

```
Client (Claude)          MCP Server
     │                      │
     │─── JSON-RPC over ────│
     │   stdout/stdin       │
     │                      │
     ├─ tools/list ────────>│
     │                      │ Query registry
     │<───── [tools] ──────│
     │                      │
     ├─ tools/call ────────>│
     │  (name + args)       │
     │                      │ Validate schema
     │                      │ Execute handler
     │<───── result ───────│
     │                      │
```

## Tool Categories & Implementation Details

### Price Tools (3)
- **get_price**: CoinGecko API
- **get_market_data**: Full market metrics
- **get_ohlcv**: Historical candlestick data

### Wallet Tools (2)
- **get_wallet_balance**: Token balances
- **get_transactions**: Transaction history

### DeFi Tools (2)
- **get_yield_farming**: Protocol APY rates
- **get_liquidity_pools**: DEX pool data

### Trading Tools (2)
- **get_orderbook**: Real-time order book
- **get_trade_history**: Recent trades

### Network Tools (2)
- **get_epoch_info**: Solana chain state
- **get_validator_info**: Validator metrics

### NFT Tools (1)
- **get_nft_floor**: Marketplace data

### Risk Tools (3)
- **get_risk**: Token risk assessment
- **get_liquidations**: Liquidation events
- **get_mev_magnet**: MEV analysis

### Signal Tools (3)
- **get_fear_greed**: Market sentiment
- **get_news**: Crypto news
- **get_trending**: Trending tokens

## Error Handling

Errors are caught and returned as error responses:

```typescript
try {
  const result = await tool.handler(args);
  return {
    content: [{
      type: "text",
      text: JSON.stringify(result, null, 2)
    }]
  };
} catch (error) {
  const errorMessage = error instanceof Error ? error.message : String(error);
  console.error(`Tool execution error for "${name}":`, errorMessage);
  
  return {
    content: [{
      type: "text",
      text: `Error executing tool "${name}": ${errorMessage}`
    }],
    isError: true  // Flag as error for client
  };
}
```

## Configuration & API Keys

Environment variables in `.env`:

```bash
# CoinGecko API (free tier available)
COINGECKO_API_KEY=your_key_here

# Solana RPC endpoint
SOLANA_RPC_URL=https://api.mainnet-beta.solana.com

# Optional: News API
NEWS_API_KEY=your_key_here

# Optional: MCP Transport (default: stdio)
MCP_TRANSPORT=stdio
```

Validation happens at startup:

```typescript
async function main() {
  const configErrors = validateConfig();
  if (configErrors.length > 0) {
    console.error("Configuration errors:", configErrors);
    process.exit(1);
  }
  // ... continue startup
}
```

## Running the Server

```bash
# Build
npm run build

# Start (uses StdioServerTransport)
npm start

# Development with auto-rebuild
npm run dev

# Watch mode
npm run watch
```

## Integration with Claude Desktop

Add to `~/.claude/config.json`:

```json
{
  "mcpServers": {
    "solana-data": {
      "command": "node",
      "args": ["/path/to/mcp-server/dist/index.js"],
      "env": {
        "COINGECKO_API_KEY": "your-key",
        "SOLANA_RPC_URL": "https://api.mainnet-beta.solana.com"
      }
    }
  }
}
```

Then Claude can use any of the 21 tools by name.

## Adding New Tools

To add a new tool:

```typescript
// 1. Define the tool
const newTool_Example: ToolHandler = {
  name: "example_tool",
  description: "What this tool does",
  inputSchema: {
    type: "object",
    properties: {
      param1: { type: "string" }
    },
    required: ["param1"]
  },
  handler: async (args) => {
    return await someImplementation(args.param1 as string);
  }
};

// 2. Register in toolRegistry
const toolRegistry = {
  // ... existing tools
  example_tool: newTool_Example
};
```

## Performance Considerations

- **Async handlers:** All handlers are async and non-blocking
- **Error handling:** Errors don't crash the server
- **Input validation:** Schema validation prevents invalid calls
- **API rate limiting:** Implement in handler functions
- **Caching:** Consider caching frequently accessed data (prices, stats)

## Security Notes

1. **Input validation:** All inputs validated against schema
2. **Type safety:** TypeScript prevents type mismatches
3. **Error messages:** Don't expose sensitive info in errors
4. **Environment variables:** API keys never logged
5. **Network isolation:** Runs as child process

## Debugging

Enable debug logging:

```bash
# Environment variable
NODE_DEBUG=mcp npm start

# Or in code
console.error("Debug message");  // Goes to stderr
```

Check stderr output from the server for logs.

## API Integration Examples

### CoinGecko
```typescript
await fetchCoinGeckoData("/simple/price", {
  ids: "bitcoin",
  vs_currencies: "usd"
});
```

### Jupiter (Solana DEX)
```typescript
await fetchJupiterData("/quote", {
  inputMint: "EPjFWaLb3odcccccccc...",
  outputMint: "EPjFWaLb3odcccccccc..."
});
```

### Solana RPC
```typescript
await solanaRpcCall("getEpochInfo", []);
```

## Testing Tools

```typescript
// Test tool availability
curl http://localhost:3000/tools/list

// Test tool execution (if HTTP transport available)
curl -X POST http://localhost:3000/tools/call \
  -d '{"name":"get_price","arguments":{"symbol":"bitcoin","currencies":["usd"]}}'
```

## Resources

- [MCP Specification](https://modelcontextprotocol.io/)
- [@modelcontextprotocol/sdk](https://www.npmjs.com/package/@modelcontextprotocol/sdk)
- [JSON Schema Documentation](https://json-schema.org/)
- [Solana Docs](https://docs.solana.com/)
- [CoinGecko API Docs](https://www.coingecko.com/en/api/)
