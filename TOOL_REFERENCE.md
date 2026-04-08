# MCP Tools Quick Reference

## Tool Structure Template

Every MCP tool needs these 4 components:

```typescript
const toolName: ToolHandler = {
  name: "tool_identifier",
  description: "What the tool does and what data it returns",
  inputSchema: {
    type: "object",
    properties: {
      paramName: {
        type: "string|number|array|boolean",
        description: "Parameter description"
      }
    },
    required: ["paramName"]
  },
  handler: async (args) => {
    const param = args.paramName as TargetType;
    return await implementationFunction(param);
  }
};
```

## All 21 Tools Overview

### Price Data (3 tools)

| Name | Input | Returns |
|------|-------|---------|
| `get_price` | symbol, currencies | { symbol, prices, timestamp } |
| `get_market_data` | symbol, include? | { market_cap, volume_24h, dominance } |
| `get_ohlcv` | symbol, timeframe, days? | { data: [{o,h,l,c,v}...] } |

### Wallet (2 tools)

| Name | Input | Returns |
|------|-------|---------|
| `get_wallet_balance` | address, network?, tokens? | { balances: [{token, balance}...] } |
| `get_transactions` | address, network?, limit? | { transactions: [...], count } |

### DeFi (2 tools)

| Name | Input | Returns |
|------|-------|---------|
| `get_yield_farming` | protocol, network? | { opportunities: [{apy, tvl}...] } |
| `get_liquidity_pools` | dex, pair?, network? | { pools: [{liquidity, fee, volume}...] } |

### Trading (2 tools)

| Name | Input | Returns |
|------|-------|---------|
| `get_orderbook` | pair, dex, depth? | { bids: [...], asks: [...] } |
| `get_trade_history` | pair, dex, limit? | { trades: [...], count } |

### Network (2 tools)

| Name | Input | Returns |
|------|-------|---------|
| `get_epoch_info` | network? | { epoch, slot, transaction_count } |
| `get_validator_info` | sort_by?, limit? | { validators: [...], count } |

### NFT (1 tool)

| Name | Input | Returns |
|------|-------|---------|
| `get_nft_floor` | collection, network?, marketplace? | { floor_price, volume_24h, listed_count } |

### Risk (3 tools)

| Name | Input | Returns |
|------|-------|---------|
| `get_risk` | symbol, metrics? | { risk_score, risk_level, details } |
| `get_liquidations` | token, protocol?, timeframe? | { liquidations: [...], total_volume } |
| `get_mev_magnet` | address, network | { mev_risk, arbitrage_opportunities } |

### Signals (3 tools)

| Name | Input | Returns |
|------|-------|---------|
| `get_fear_greed` | limit? | { data: [{value, classification}...] } |
| `get_news` | search?, category?, limit? | { articles: [...], count } |
| `get_trending` | period?, limit? | { trending: [...], count } |

## Input Schema Examples

### Simple String Parameter
```typescript
inputSchema: {
  type: "object",
  properties: {
    symbol: {
      type: "string",
      description: "Token symbol (bitcoin, ethereum, solana)"
    }
  },
  required: ["symbol"]
}
```

### Array Parameter
```typescript
inputSchema: {
  type: "object",
  properties: {
    currencies: {
      type: "array",
      items: { type: "string" },
      description: "Currency codes (usd, eur, gbp)"
    }
  },
  required: ["currencies"]
}
```

### Enum (Restricted Values)
```typescript
inputSchema: {
  type: "object",
  properties: {
    timeframe: {
      type: "string",
      enum: ["1h", "4h", "1d", "1w"],
      description: "Candlestick period"
    }
  },
  required: ["timeframe"]
}
```

### Optional Parameter
```typescript
inputSchema: {
  type: "object",
  properties: {
    address: {
      type: "string",
      description: "Wallet address"
    },
    limit: {
      type: "number",
      description: "Number of results (optional)"
    }
  },
  required: ["address"]
  // 'limit' is NOT in required - it's optional
}
```

## Handler Function Pattern

```typescript
handler: async (args) => {
  // 1. Type-cast arguments
  const symbol = args.symbol as string;
  const currencies = args.currencies as string[];
  
  // 2. Optional validation
  if (!symbol || symbol.length === 0) {
    throw new Error("Symbol cannot be empty");
  }
  
  // 3. Call implementation
  const result = await priceHandlers.getPrice(symbol, currencies);
  
  // 4. Return data
  return result;
}
```

## HTTP Request Example

When Claude calls `get_price` with `bitcoin` and `["usd", "eur"]`:

```json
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
```

Server response:

```json
{
  "jsonrpc": "2.0",
  "id": 1,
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

## Tool Registration

All tools are registered in `toolRegistry`:

```typescript
const toolRegistry: Record<string, ToolHandler> = {
  get_price: priceTool_GetPrice,
  get_wallet_balance: walletTool_GetBalance,
  get_yield_farming: defiTool_GetYieldFarming,
  // ... 18 more tools
};
```

The registry is used to:
1. **List tools** - Return all available tools
2. **Route calls** - Find and execute the right tool
3. **Validate** - Check if tool name exists

## Error Handling

Tools should throw errors on failure:

```typescript
handler: async (args) => {
  const symbol = args.symbol as string;
  
  if (!symbol) {
    throw new Error("Symbol is required");
  }
  
  try {
    const data = await fetchPriceData(symbol);
    return data;
  } catch (error) {
    throw new Error(`Failed to fetch price for ${symbol}: ${error.message}`);
  }
}
```

Server catches and returns as error response:

```typescript
return {
  content: [{
    type: "text",
    text: `Error executing tool "get_price": Symbol is required`
  }],
  isError: true
};
```

## JSON Schema Types

| Type | Example | Description |
|------|---------|-------------|
| `string` | `"bitcoin"` | Text |
| `number` | `30` | Integer or decimal |
| `array` | `["usd", "eur"]` | List of items |
| `boolean` | `true` | True/false |
| `object` | `{...}` | Complex structure |

## Common Parameter Patterns

### Network Selection
```typescript
network: {
  type: "string",
  enum: ["solana", "ethereum"],
  description: "Blockchain network"
}
```

### Timeframe Selection
```typescript
timeframe: {
  type: "string",
  enum: ["1h", "4h", "1d", "1w"],
  description: "Time period"
}
```

### Limit/Pagination
```typescript
limit: {
  type: "number",
  description: "Number of results (default: 10, max: 100)"
}
```

### Array Input
```typescript
tokens: {
  type: "array",
  items: { type: "string" },
  description: "Token symbols or addresses"
}
```

## Data Flow

```
     Client          MCP Server           Implementation
       │                  │                      │
       │──tools/list──────│                      │
       │                  │ ListToolsRequest    │
       │<──────────────────│ handler             │
       │   [18 tools]      │ (return all tools) │
       │                  │                      │
       │──tools/call──────│                      │
       │  (get_price)     │ CallToolRequest     │
       │  (bitcoin, usd)  │ handler             │
       │                  │ 1. Find tool        │
       │                  │ 2. Validate input   │
       │                  ├──────exec─────────>│
       │                  │ handler function    │
       │                  │<──────result───────┤
       │                  │ 3. Return data     │
       │<─────result──────│                      │
       │ {price: ...}     │                      │
```

## Tool Execution Checklist

When creating a new tool:

- [ ] Choose unique `name` (snake_case)
- [ ] Write clear `description`
- [ ] Define `inputSchema` with types and required params
- [ ] Create `handler` function with type-casting
- [ ] Handle errors gracefully
- [ ] Return structured data
- [ ] Add to `toolRegistry`
- [ ] Document parameters and return values
- [ ] Test with various inputs

## StdioServerTransport Details

The server communicates via standard input/output:

```typescript
const transport = new StdioServerTransport();
await server.connect(transport);
```

**Messages sent to stdout** (from server):
```json
{"jsonrpc":"2.0","id":1,...response...}
```

**Messages received from stdin** (from client):
```json
{"jsonrpc":"2.0","id":1,"method":"tools/call",...}
```

**Logs go to stderr**:
```
console.error("Debug info")
```

## Common Configuration

```bash
# .env file
COINGECKO_API_KEY=your_key_here
SOLANA_RPC_URL=https://api.mainnet-beta.solana.com
NEWS_API_KEY=your_key_here
MCP_TRANSPORT=stdio
```

## Integration Checklist

To use the server with Claude Desktop:

- [ ] Build: `npm run build`
- [ ] Update `~/.claude/config.json`
- [ ] Add `mcpServers.mcp-server` entry
- [ ] Set correct command path
- [ ] Add environment variables
- [ ] Restart Claude
- [ ] Test tools in conversation

## Quick Commands

```bash
# Build the project
npm run build

# Run development mode
npm run dev

# Watch mode
npm run watch

# Type check
npx tsc --noEmit

# List all tools
grep -o '"[a-z_]*":' src/index.ts | grep -v type | sort -u
```

## Debugging

Enable detailed logging:

```typescript
// In handler
console.error(`Executing ${name}:`, args);
console.error(`Tool result:`, result);

// View logs
npm run dev 2>&1 | tee server.log
```

## Performance Tips

1. **Cache price data** - Don't fetch same price twice
2. **Batch requests** - Combine multiple API calls
3. **Use pagination** - Limit number of results
4. **Async/await** - Non-blocking operations
5. **Error early** - Validate inputs immediately

## Resources

- Read [ARCHITECTURE.md](ARCHITECTURE.md) for detailed information
- Check [README.md](README.md) for setup and usage
- Review [examples/prompts.md](examples/prompts.md) for usage examples
- See [examples/claude-desktop-pro.json](examples/claude-desktop-pro.json) for integration
