# MCP Server - Complete Documentation Index

## 📚 Documentation Overview

This project implements an MCP (Model Context Protocol) server for Solana/blockchain data with **21 tools** using **StdioServerTransport** for bidirectional communication. All documentation is organized below.

---

## 📋 Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Set up environment
cp .env.example .env
# Edit .env with your API keys

# 3. Build
npm run build

# 4. Run
npm start

# Server output to stderr:
# "Solana Data MCP Server started successfully"
# "Available tools: 21"
```

---

## 📖 Documentation Files

### Main Documentation

1. **[README.md](README.md)** - Main project overview
   - Features overview
   - Installation & setup
   - Usage instructions
   - Claude Desktop & Cursor integration
   - Troubleshooting

2. **[ARCHITECTURE.md](ARCHITECTURE.md)** - Deep dive into MCP architecture
   - Architecture diagram
   - Tool structure (name, description, inputSchema, handler)
   - Complete tool example
   - Request/response flow
   - Tool categories (21 tools total)
   - Error handling
   - Configuration & API keys
   - Adding new tools
   - Performance considerations

3. **[TOOL_REFERENCE.md](TOOL_REFERENCE.md)** - Quick reference guide
   - Tool structure template
   - All 21 tools overview (table format)
   - Input schema examples
   - Handler function patterns
   - HTTP request examples
   - Tool registration details
   - Common parameter patterns
   - Data flow
   - Quick commands

4. **[IMPLEMENTATION_GUIDE.md](IMPLEMENTATION_GUIDE.md)** - How everything works
   - Project structure
   - Server architecture (3 sections)
   - Tool definition section
   - Tool registry section
   - Server setup section
   - List tools handler
   - Call tool handler
   - StdioServerTransport details
   - Complete request/response cycle
   - API integration layer
   - Configuration management
   - Data flow diagram
   - Adding new tools (step-by-step)
   - Performance optimization
   - Testing approaches
   - Debugging tips

5. **[TESTING_DEPLOYMENT.md](TESTING_DEPLOYMENT.md)** - Testing & deployment
   - Build & verification
   - Unit testing
   - Integration testing
   - Tool validation
   - Error handling tests
   - Performance/load testing
   - Configuration validation
   - API integration testing
   - Deployment checklist
   - Docker deployment
   - Monitoring & health checks
   - PM2 configuration
   - Troubleshooting guide
   - Release process

---

## 🛠 Project Structure

```
mcp-server/
├── 📄 README.md                    # Main documentation
├── 📄 ARCHITECTURE.md              # MCP architecture details
├── 📄 TOOL_REFERENCE.md            # Quick reference
├── 📄 IMPLEMENTATION_GUIDE.md       # Implementation details
├── 📄 TESTING_DEPLOYMENT.md        # Testing & deployment
├── 📄 ARCHITECTURE.md              # Summary document (this file)
│
├── 📦 Source Code
│   ├── src/
│   │   ├── index.ts                # MCP server with StdioServerTransport
│   │   │                            # - Tool definitions
│   │   │                            # - Tool registry
│   │   │                            # - Request handlers
│   │   ├── tools/
│   │   │   ├── price.ts            # Price tools (3)
│   │   │   ├── wallet.ts           # Wallet tools (2)
│   │   │   ├── defi.ts             # DeFi tools (2)
│   │   │   ├── trading.ts          # Trading tools (2)
│   │   │   ├── network.ts          # Network tools (2)
│   │   │   ├── nft.ts              # NFT tools (1)
│   │   │   ├── risk.ts             # Risk tools (3)
│   │   │   ├── signals.ts          # Signal tools (3)
│   │   │   └── index.ts            # Exports
│   │   └── lib/
│   │       ├── config.ts           # Configuration management
│   │       └── real-data.ts        # API integrations
│   │
│   ├── dist/                       # Built JavaScript (generated)
│   ├── test/                       # Test files
│   │
│   ├── examples/
│   │   ├── prompts.md              # Example prompts for tools
│   │   ├── claude-desktop-free.json # Claude Desktop config (free)
│   │   ├── claude-desktop-pro.json  # Claude Desktop config (pro)
│   │   └── cursor.json             # Cursor IDE config
│   │
│   ├── .github/
│   │   └── ISSUE_TEMPLATE/
│   │       ├── bug_report.md
│   │       └── feature_request.md
│   │
│   ├── package.json                # Dependencies & scripts
│   ├── tsconfig.json               # TypeScript config
│   ├── .gitignore                  # Git ignore rules
│   ├── LICENSE                     # MIT License
│   └── .env.example                # Environment variables template
```

---

## 🔧 Tool Categories (21 Total)

### Price Data Tools (3)
- `get_price` - Current prices in multiple currencies
- `get_market_data` - Market cap, volume, dominance
- `get_ohlcv` - Historical candlestick data

### Wallet Tools (2)
- `get_wallet_balance` - Token balances
- `get_transactions` - Transaction history

### DeFi Tools (2)
- `get_yield_farming` - Yield opportunities & APY
- `get_liquidity_pools` - DEX pool data

### Trading Tools (2)
- `get_orderbook` - Order book data
- `get_trade_history` - Recent trades

### Network Tools (2)
- `get_epoch_info` - Solana chain state
- `get_validator_info` - Validator metrics

### NFT Tools (1)
- `get_nft_floor` - NFT floor prices

### Risk Tools (3)
- `get_risk` - Token risk assessment
- `get_liquidations` - Liquidation events
- `get_mev_magnet` - MEV analysis

### Signal Tools (3)
- `get_fear_greed` - Market sentiment index
- `get_news` - Crypto news
- `get_trending` - Trending tokens

---

## 📊 Tool Structure

Every tool has 4 required components:

```typescript
interface ToolHandler {
  name: string;                    // "get_price"
  description: string;             // "Get current prices..."
  inputSchema: Record<...>;        // JSON Schema validation
  handler: (args) => Promise<...>; // Async function
}
```

### Name
- Unique identifier
- Snake case: `get_price`, `get_wallet_balance`

### Description
- Human-readable purpose
- Mentions data sources
- Helps AI understand when to use it

### Input Schema (JSON Schema)
```typescript
{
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
}
```

### Handler (Async Function)
```typescript
handler: async (args) => {
  const symbol = args.symbol as string;
  const currencies = args.currencies as string[];
  return await getPrice(symbol, currencies);
}
```

---

## 🚀 Communication Flow

### StdioServerTransport

Communication happens via JSON-RPC over stdio:

```
Client (Claude/Cursor)
    │
    ├─── stdin/stdout ───> MCP Server (StdioServerTransport)
    │
    └─── stderr ──> Logs

Server Process Flow:
1. Listen on stdin for JSON-RPC requests
2. Parse request → find tool → validate input
3. Execute handler function → get result
4. Send JSON-RPC response on stdout
5. Send logs to stderr
```

### Example Request/Response

**Request (stdin):**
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

**Response (stdout):**
```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "result": {
    "content": [
      {
        "type": "text",
        "text": "{\n  \"symbol\": \"bitcoin\",\n  \"prices\": {\n    \"usd\": 43250,\n    \"eur\": 39800\n  }\n}"
      }
    ]
  }
}
```

---

## 📐 Architecture Overview

```
┌──────────────────────────────────────────────────────────┐
│            AI Assistant (Claude, Cursor)                 │
└────────────────────┬─────────────────────────────────────┘
                     │
                     │ JSON-RPC (stdio)
                     │
┌────────────────────▼─────────────────────────────────────┐
│                   MCP Server                             │
├──────────────────────────────────────────────────────────┤
│  StdioServerTransport Handler                            │
│  ├─ ListToolsRequestSchema                               │
│  │  └─> Return all 21 tools definitions                  │
│  └─ CallToolRequestSchema                                │
│     └─> Execute tool handler                             │
│                                                          │
│  Tool Registry (21 tools)                                │
│  ├─ Tool definition (name, description, schema)          │
│  └─ Handler function (async logic)                       │
└────────────┬───────────────────────────────────────────┘
             │
      API Calls (fetches from)
             │
    ┌────────┴──────────┬──────────┬─────────────┐
    │                   │          │             │
  CoinGecko API    Jupiter API  Solana RPC   Other APIs
```

---

## 🔄 Request Handling Flow

```
stdin (JSON-RPC)
    │
    ├─> Parse request
    ├─> Extract: name, arguments
    ├─> Find tool in toolRegistry
    ├─> Validate input against inputSchema
    ├─> Execute handler(arguments)
    ├─> Handler calls implementation function
    ├─> Implementation calls external APIs
    ├─> Process response
    ├─> Return result
    ├─> Format as JSON-RPC response
    └─> stdout (JSON-RPC response)
```

---

## 📝 Tool Definition Example

```typescript
const priceTool_GetPrice: ToolHandler = {
  // 1. Unique name
  name: "get_price",
  
  // 2. Clear description
  description: "Get current price of a cryptocurrency in multiple currencies. " +
               "Returns real-time price data from CoinGecko.",
  
  // 3. JSON Schema for input validation
  inputSchema: {
    type: "object",
    properties: {
      symbol: {
        type: "string",
        description: "Cryptocurrency symbol (e.g., 'bitcoin', 'ethereum')"
      },
      currencies: {
        type: "array",
        items: { type: "string" },
        description: "Target currencies (e.g., ['usd', 'eur'])"
      }
    },
    required: ["symbol", "currencies"]
  },
  
  // 4. Async handler function
  handler: async (args) => {
    // Type-cast arguments
    const symbol = args.symbol as string;
    const currencies = args.currencies as string[];
    
    // Call implementation
    return priceHandlers.getPrice(symbol, currencies);
  }
};
```

---

## 🎯 Key Concepts

### 1. Tool Registry
```typescript
const toolRegistry: Record<string, ToolHandler> = {
  get_price: priceTool_GetPrice,
  get_wallet_balance: walletTool_GetBalance,
  // ... 19 more tools
};
```
Central location for all tool definitions. Used by:
- List handler (return all tools)
- Call handler (find and execute tool)

### 2. Input Schema
JSON Schema validates client input before execution. Prevents:
- Missing required parameters
- Wrong data types
- Invalid enum values

### 3. Handler Functions
Async functions that:
- Cast arguments from unknown to specific types
- Call implementation functions
- Return structured data
- Can throw errors (caught and returned)

### 4. StdioServerTransport
Communicates via standard input/output:
- stdin: receive requests
- stdout: send responses
- stderr: debug logs

---

## 🔌 API Integrations

The server integrates with multiple external APIs:

| API | Purpose | Tools |
|-----|---------|-------|
| [CoinGecko](https://coingecko.com/api) | Price data, market caps | get_price, get_market_data, get_ohlcv |
| [Jupiter](https://api.jup.ag) | Solana DEX data | get_liquidity_pools, get_orderbook |
| [Solana RPC](https://api.mainnet-beta.solana.com) | Chain state, validators | get_epoch_info, get_validator_info |
| [Magic Eden](https://magiceden.io) | NFT data | get_nft_floor |
| [Alternative.me](https://alternative.me) | Fear & Greed Index | get_fear_greed |
| [News APIs](https://cryptopanic.com) | Crypto news | get_news |

---

## 🚦 Error Handling

Errors are caught and returned as error responses:

```typescript
try {
  const result = await tool.handler(args);
  return { content: [{type: "text", text: JSON.stringify(result)}] };
} catch (error) {
  return {
    content: [{
      type: "text",
      text: `Error: ${error.message}`
    }],
    isError: true // Flag as error
  };
}
```

---

## 📝 Configuration

Environment variables (`.env`):

```bash
# Required for full functionality
COINGECKO_API_KEY=your_free_api_key

# Solana RPC endpoint
SOLANA_RPC_URL=https://api.mainnet-beta.solana.com

# Optional: News API
NEWS_API_KEY=your_news_api_key

# Transport method (default: stdio)
MCP_TRANSPORT=stdio
```

Validation at startup:
```typescript
const configErrors = validateConfig();
if (configErrors.length > 0) {
  console.error("Configuration errors:", configErrors);
  process.exit(1);
}
```

---

## 🔧 Usage Scripts

```bash
# Build
npm run build

# Development (auto-rebuild)
npm run dev

# Watch mode (monitoring)
npm run watch

# Start server
npm start

# Type check
npx tsc --noEmit

# Run tests
npm test
```

---

## 📚 Available Documentation

1. **README.md** - Overview & quick start
2. **ARCHITECTURE.md** - Deep architecture explanation
3. **TOOL_REFERENCE.md** - Quick reference for tools
4. **IMPLEMENTATION_GUIDE.md** - How things work internally
5. **TESTING_DEPLOYMENT.md** - Testing & deployment
6. **This file (SUMMARY.md)** - Overview & index

---

## 🎓 Learning Path

**For Quick Start:**
1. Read README.md
2. npm install && npm run build
3. npm start

**For Understanding Tools:**
1. Read TOOL_REFERENCE.md (quick reference)
2. Look at src/index.ts (tool definitions)
3. Check ARCHITECTURE.md (detailed info)

**For Implementation:**
1. Read IMPLEMENTATION_GUIDE.md
2. Study complete request/response cycle
3. Check tool example code
4. Try adding a new tool

**For Deployment:**
1. Read TESTING_DEPLOYMENT.md
2. Run build tests
3. Test with Claude Desktop
4. Deploy using Docker or PM2

**For Debugging:**
1. Check TESTING_DEPLOYMENT.md (Troubleshooting)
2. Enable verbose logs
3. Test individual tools
4. Check API integrations

---

## ✅ Integration Checklist

### Claude Desktop

```bash
# 1. Update ~/.claude/config.json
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

# 2. Restart Claude
# 3. Test tools in conversation
```

### Cursor

```json
{
  "mcpServers": {
    "solana-data": {
      "command": "node",
      "args": ["/path/to/mcp-server/dist/index.js"],
      "cwd": "/path/to/mcp-server"
    }
  }
}
```

---

## 🆘 Support

### Troubleshooting

See **TESTING_DEPLOYMENT.md** → Troubleshooting section for:
- Server won't start
- Tools not responding
- API integration issues
- Performance issues

### Documentation

- **Architecture questions** → ARCHITECTURE.md
- **Tool details** → TOOL_REFERENCE.md
- **Implementation questions** → IMPLEMENTATION_GUIDE.md
- **Deployment issues** → TESTING_DEPLOYMENT.md
- **Quick help** → README.md

### Common Issues

1. **Tools not appearing in Claude**
   - Build: `npm run build`
   - Check path in config
   - Restart Claude

2. **API key errors**
   - Check .env file
   - Verify key is valid
   - Check API rate limits

3. **Performance issues**
   - Implement caching
   - Batch API requests
   - Monitor memory usage

---

## 📊 Statistics

- **Total Tools:** 21
- **Tool Categories:** 8
- **External APIs:** 6+
- **Lines of Documentation:** 2000+
- **Development Time:** Fully automated setup

---

## 🚀 Next Steps

1. **Build:** `npm run build`
2. **Configure:** Set up `.env` with API keys
3. **Test:** `npm start` and test with curl
4. **Integrate:** Add to Claude Desktop or Cursor
5. **Deploy:** Use Docker or PM2
6. **Monitor:** Set up logging and alerts

---

## 📄 Quick Reference

| Action | Command |
|--------|---------|
| Install | `npm install` |
| Build | `npm run build` |
| Start | `npm start` |
| Dev | `npm run dev` |
| Watch | `npm run watch` |
| Test | `npm test` |
| Type Check | `npx tsc --noEmit` |

---

## 📞 Document Map

```
START HERE
    ↓
README.md ──────────────── Overview & Setup
    ↓
┌──────────────────────────────────────────┐
│                                          │
├─→ TOOL_REFERENCE.md ─── Quick Reference
│                         (All 21 tools)
│
├─→ ARCHITECTURE.md ────── Deep Dive
│                         (How it works)
│
├─→ IMPLEMENTATION_GUIDE.md Code Structure
│                         (Implementation details)
│
└─→ TESTING_DEPLOYMENT.md Test & Deploy
                        (Testing & production)
```

---

**Version:** 1.0.0  
**Last Updated:** April 8, 2026  
**License:** MIT  
**Repository:** cozyflux/mcp-server
