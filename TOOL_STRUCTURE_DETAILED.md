# MCP Tool Structure - Detailed Reference

## Complete Tool Structure Breakdown

This document provides the detailed structure for wrapping Solana data fetching functions as MCP tools.

---

## Tool Handler Interface

```typescript
interface ToolHandler {
  name: string;                    // ← Unique identifier
  description: string;             // ← Human-readable purpose
  inputSchema: Record<string, unknown>;  // ← JSON Schema for validation
  handler: (args: Record<string, unknown>) => Promise<unknown>;  // ← Execution logic
}
```

---

## Section 1: Tool Definition

Each tool is defined as an object conforming to ToolHandler interface:

### Structure Template

```typescript
const toolName_FunctionName: ToolHandler = {
  // 1. NAME - Unique identifier
  name: "tool_identifier",

  // 2. DESCRIPTION - Clear explanation
  description: "What this tool does and what data it returns. " +
               "Mention data sources like CoinGecko, Jupiter, Solana RPC.",

  // 3. INPUT SCHEMA - JSON Schema for validation
  inputSchema: {
    type: "object",
    properties: {
      parameterName: {
        type: "string" | "number" | "array" | "boolean",
        description: "What this parameter does",
        
        // Optional: restrict to specific values
        enum: ["value1", "value2"]
      },
      arrayParameter: {
        type: "array",
        items: { type: "string" },  // Type of array items
        description: "Array parameter description"
      }
    },
    required: ["parameterName"]  // List required parameters
  },

  // 4. HANDLER - Async function that executes the tool
  handler: async (args) => {
    // Step 1: Type-cast arguments from unknown to specific types
    const param1 = args.parameterName as string;
    const param2 = args.anotherParam as string[];

    // Step 2: Optional validation
    if (!param1 || param1.length === 0) {
      throw new Error("Parameter cannot be empty");
    }

    // Step 3: Call implementation function (from tools/category.ts)
    const result = await implementationFunction(param1, param2);

    // Step 4: Return data (will be JSON.stringify'd)
    return result;
  }
};
```

---

## Section 2: Input Schema Examples

### Simple String Parameter

```typescript
inputSchema: {
  type: "object",
  properties: {
    symbol: {
      type: "string",
      description: "Cryptocurrency symbol (bitcoin, ethereum, solana)"
    }
  },
  required: ["symbol"]
}
```

Used by: `get_price`, `get_risk`, `get_market_data`

### Multiple Required Parameters

```typescript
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
      description: "Target currencies (usd, eur, gbp)"
    }
  },
  required: ["symbol", "currencies"]
}
```

Used by: `get_price`

### Optional Parameters

```typescript
inputSchema: {
  type: "object",
  properties: {
    address: {
      type: "string",
      description: "Wallet address (required)"
    },
    tokens: {
      type: "array",
      items: { type: "string" },
      description: "Token symbols to check (optional)"
    },
    network: {
      type: "string",
      description: "Blockchain network (optional)"
    }
  },
  required: ["address"]  // Only address is required
}
```

Used by: `get_wallet_balance`

### Enum (Restricted Values)

```typescript
inputSchema: {
  type: "object",
  properties: {
    timeframe: {
      type: "string",
      enum: ["1h", "4h", "1d", "1w"],
      description: "Candlestick period"
    },
    network: {
      type: "string",
      enum: ["solana", "ethereum"],
      description: "Blockchain network"
    }
  },
  required: ["timeframe", "network"]
}
```

Used by: `get_ohlcv`, `get_wallet_balance`, `get_nft_floor`

### Numeric Parameters

```typescript
inputSchema: {
  type: "object",
  properties: {
    days: {
      type: "number",
      description: "Number of days of historical data"
    },
    limit: {
      type: "number",
      description: "Number of results (default: 10, max: 100)"
    }
  }
}
```

Used by: `get_ohlcv`, `get_transactions`, `get_validator_info`

---

## Section 3: All 21 Tools - Complete Structure

### PRICE TOOLS (3)

#### 1. get_price

```typescript
const priceTool_GetPrice: ToolHandler = {
  name: "get_price",
  description: "Get current price of a cryptocurrency in multiple currencies. " +
               "Returns real-time price data from CoinGecko.",
  inputSchema: {
    type: "object",
    properties: {
      symbol: {
        type: "string",
        description: "Cryptocurrency symbol (bitcoin, ethereum, solana)"
      },
      currencies: {
        type: "array",
        items: { type: "string" },
        description: "Target currencies (usd, eur, gbp)"
      }
    },
    required: ["symbol", "currencies"]
  },
  handler: async (args) => {
    return priceHandlers.getPrice(args.symbol as string, args.currencies as string[]);
  }
};
```

**Returns:**
```typescript
{
  symbol: "bitcoin",
  prices: {
    usd: 43250,
    eur: 39800
  },
  timestamp: "2024-04-08T12:30:00Z"
}
```

#### 2. get_market_data

```typescript
const priceTool_GetMarketData: ToolHandler = {
  name: "get_market_data",
  description: "Get comprehensive market data for a cryptocurrency including " +
               "market cap, volume, and dominance.",
  inputSchema: {
    type: "object",
    properties: {
      symbol: {
        type: "string",
        description: "Cryptocurrency symbol or coin ID"
      },
      include: {
        type: "array",
        items: { type: "string" },
        description: "Data to include: market_cap, volume, dominance"
      }
    },
    required: ["symbol"]
  },
  handler: async (args) => {
    return priceHandlers.getMarketData(
      args.symbol as string,
      args.include as string[]
    );
  }
};
```

#### 3. get_ohlcv

```typescript
const priceTool_GetOhlcv: ToolHandler = {
  name: "get_ohlcv",
  description: "Get OHLCV (Open, High, Low, Close, Volume) candlestick data " +
               "for technical analysis.",
  inputSchema: {
    type: "object",
    properties: {
      symbol: {
        type: "string",
        description: "Cryptocurrency symbol"
      },
      timeframe: {
        type: "string",
        enum: ["1h", "4h", "1d", "1w"],
        description: "Candlestick timeframe"
      },
      days: {
        type: "number",
        description: "Number of days of historical data (default: 30)"
      }
    },
    required: ["symbol", "timeframe"]
  },
  handler: async (args) => {
    return priceHandlers.getOhlcv(
      args.symbol as string,
      args.timeframe as string,
      args.days as number
    );
  }
};
```

### WALLET TOOLS (2)

#### 4. get_wallet_balance

```typescript
const walletTool_GetBalance: ToolHandler = {
  name: "get_wallet_balance",
  description: "Get the token balance of a wallet address for multiple tokens " +
               "on Solana or Ethereum.",
  inputSchema: {
    type: "object",
    properties: {
      address: {
        type: "string",
        description: "Wallet address (Solana public key or Ethereum address)"
      },
      tokens: {
        type: "array",
        items: { type: "string" },
        description: "Token addresses or symbols to check (optional)"
      },
      network: {
        type: "string",
        enum: ["solana", "ethereum"],
        description: "Blockchain network (default: solana)"
      }
    },
    required: ["address"]
  },
  handler: async (args) => {
    return walletHandlers.getWalletBalance(
      args.address as string,
      args.network as string,
      args.tokens as string[]
    );
  }
};
```

#### 5. get_transactions

```typescript
const walletTool_GetTransactions: ToolHandler = {
  name: "get_transactions",
  description: "Get recent transaction history for a wallet address with " +
               "details about each transaction.",
  inputSchema: {
    type: "object",
    properties: {
      address: {
        type: "string",
        description: "Wallet address"
      },
      network: {
        type: "string",
        enum: ["solana", "ethereum"],
        description: "Blockchain network (default: solana)"
      },
      limit: {
        type: "number",
        description: "Number of transactions to fetch (default: 10, max: 100)"
      }
    },
    required: ["address"]
  },
  handler: async (args) => {
    return walletHandlers.getTransactions(
      args.address as string,
      args.network as string,
      args.limit as number
    );
  }
};
```

### DEFI TOOLS (2)

#### 6. get_yield_farming

```typescript
const defiTool_GetYieldFarming: ToolHandler = {
  name: "get_yield_farming",
  description: "Get yield farming opportunities and APY rates from DeFi " +
               "protocols like Marinade, Lido, and Aave.",
  inputSchema: {
    type: "object",
    properties: {
      protocol: {
        type: "string",
        description: "DeFi protocol name (marinade, lido, aave, compound)"
      },
      network: {
        type: "string",
        enum: ["solana", "ethereum"],
        description: "Blockchain network (default: solana)"
      }
    },
    required: ["protocol"]
  },
  handler: async (args) => {
    return defiHandlers.getYieldFarming(
      args.protocol as string,
      args.network as string
    );
  }
};
```

#### 7. get_liquidity_pools

```typescript
const defiTool_GetLiquidityPools: ToolHandler = {
  name: "get_liquidity_pools",
  description: "Get information about liquidity pools on decentralized " +
               "exchanges including TVL, fees, and volume.",
  inputSchema: {
    type: "object",
    properties: {
      dex: {
        type: "string",
        description: "DEX name (jupiter, orca, uniswap, raydium)"
      },
      pair: {
        type: "string",
        description: "Token pair (SOL/USDC)"
      },
      network: {
        type: "string",
        enum: ["solana", "ethereum"],
        description: "Blockchain network (default: solana)"
      }
    },
    required: ["dex"]
  },
  handler: async (args) => {
    return defiHandlers.getLiquidityPools(
      args.dex as string,
      args.pair as string,
      args.network as string
    );
  }
};
```

### TRADING TOOLS (2)

#### 8. get_orderbook

```typescript
const tradingTool_GetOrderbook: ToolHandler = {
  name: "get_orderbook",
  description: "Get real-time order book data (bids and asks) for a " +
               "trading pair on a DEX.",
  inputSchema: {
    type: "object",
    properties: {
      pair: {
        type: "string",
        description: "Trading pair (SOL/USDC)"
      },
      dex: {
        type: "string",
        description: "DEX to query (jupiter, orca)"
      },
      depth: {
        type: "number",
        description: "Number of orderbook levels (default: 10)"
      }
    },
    required: ["pair", "dex"]
  },
  handler: async (args) => {
    return tradingHandlers.getOrderbook(
      args.pair as string,
      args.dex as string,
      args.depth as number
    );
  }
};
```

#### 9. get_trade_history

```typescript
const tradingTool_GetTradeHistory: ToolHandler = {
  name: "get_trade_history",
  description: "Get recent trade history for a trading pair showing " +
               "recent transactions.",
  inputSchema: {
    type: "object",
    properties: {
      pair: {
        type: "string",
        description: "Trading pair"
      },
      dex: {
        type: "string",
        description: "DEX to query"
      },
      limit: {
        type: "number",
        description: "Number of trades to return (default: 100)"
      }
    },
    required: ["pair", "dex"]
  },
  handler: async (args) => {
    return tradingHandlers.getTradeHistory(
      args.pair as string,
      args.dex as string,
      args.limit as number
    );
  }
};
```

### NETWORK TOOLS (2)

#### 10. get_epoch_info

```typescript
const networkTool_GetEpochInfo: ToolHandler = {
  name: "get_epoch_info",
  description: "Get current Solana epoch information including slot number, " +
               "transaction count, and leader schedule.",
  inputSchema: {
    type: "object",
    properties: {
      network: {
        type: "string",
        enum: ["mainnet-beta", "testnet", "devnet"],
        description: "Solana network to query (default: mainnet-beta)"
      }
    }
  },
  handler: async (args) => {
    return networkHandlers.getEpochInfo(args.network as string);
  }
};
```

#### 11. get_validator_info

```typescript
const networkTool_GetValidatorInfo: ToolHandler = {
  name: "get_validator_info",
  description: "Get information about Solana network validators including " +
               "their stake, commission, and performance.",
  inputSchema: {
    type: "object",
    properties: {
      sort_by: {
        type: "string",
        enum: ["stake", "commission", "skipped_slots"],
        description: "Sort validators by this metric (default: stake)"
      },
      limit: {
        type: "number",
        description: "Number of validators to return (default: 10)"
      }
    }
  },
  handler: async (args) => {
    return networkHandlers.getValidatorInfo(
      args.sort_by as string,
      args.limit as number
    );
  }
};
```

### NFT TOOLS (1)

#### 12. get_nft_floor

```typescript
const nftTool_GetFloor: ToolHandler = {
  name: "get_nft_floor",
  description: "Get NFT floor price and collection statistics from Magic Eden, " +
               "Tensor, or other marketplaces.",
  inputSchema: {
    type: "object",
    properties: {
      collection: {
        type: "string",
        description: "NFT collection name or address"
      },
      network: {
        type: "string",
        enum: ["solana", "ethereum"],
        description: "Blockchain network (default: solana)"
      },
      marketplace: {
        type: "string",
        description: "Marketplace to query (magic_eden, tensor, blur)"
      }
    },
    required: ["collection"]
  },
  handler: async (args) => {
    return nftHandlers.getNftFloor(
      args.collection as string,
      args.network as string,
      args.marketplace as string
    );
  }
};
```

### RISK TOOLS (3)

#### 13. get_risk

```typescript
const riskTool_GetRisk: ToolHandler = {
  name: "get_risk",
  description: "Perform comprehensive risk assessment for a token including " +
               "holder distribution, rug pull risk, and contract analysis.",
  inputSchema: {
    type: "object",
    properties: {
      symbol: {
        type: "string",
        description: "Token symbol or protocol name"
      },
      metrics: {
        type: "array",
        items: { type: "string" },
        description: "Risk metrics to include (holder_distribution, contract_age)"
      }
    },
    required: ["symbol"]
  },
  handler: async (args) => {
    return riskHandlers.getRisk(args.symbol as string, args.metrics as string[]);
  }
};
```

#### 14. get_liquidations

```typescript
const riskTool_GetLiquidations: ToolHandler = {
  name: "get_liquidations",
  description: "Get liquidation data for a specific token across lending " +
               "protocols in a given timeframe.",
  inputSchema: {
    type: "object",
    properties: {
      token: {
        type: "string",
        description: "Token symbol"
      },
      protocol: {
        type: "string",
        description: "Lending protocol (aave, compound, all)"
      },
      timeframe: {
        type: "string",
        enum: ["1h", "24h", "7d"],
        description: "Time period for data (default: 24h)"
      }
    },
    required: ["token"]
  },
  handler: async (args) => {
    return riskHandlers.getLiquidations(
      args.token as string,
      args.protocol as string,
      args.timeframe as string
    );
  }
};
```

#### 15. get_mev_magnet

```typescript
const riskTool_GetMevMagnet: ToolHandler = {
  name: "get_mev_magnet",
  description: "Analyze MEV (Maximal Extractable Value) risks and identify " +
               "arbitrage opportunities for a transaction or contract.",
  inputSchema: {
    type: "object",
    properties: {
      address: {
        type: "string",
        description: "Contract or transaction address"
      },
      network: {
        type: "string",
        enum: ["solana", "ethereum"],
        description: "Blockchain network"
      }
    },
    required: ["address", "network"]
  },
  handler: async (args) => {
    return riskHandlers.getMevMagnet(
      args.address as string,
      args.network as string
    );
  }
};
```

### SIGNALS TOOLS (3)

#### 16. get_fear_greed

```typescript
const signalsTool_GetFearGreed: ToolHandler = {
  name: "get_fear_greed",
  description: "Get the Fear & Greed Index for cryptocurrency market " +
               "sentiment analysis.",
  inputSchema: {
    type: "object",
    properties: {
      limit: {
        type: "number",
        description: "Number of historical data points to return (default: 1)"
      }
    }
  },
  handler: async (args) => {
    return signalsHandlers.getFearGreed(args.limit as number);
  }
};
```

#### 17. get_news

```typescript
const signalsTool_GetNews: ToolHandler = {
  name: "get_news",
  description: "Get latest cryptocurrency and DeFi news from various sources.",
  inputSchema: {
    type: "object",
    properties: {
      search: {
        type: "string",
        description: "Search query (solana, bitcoin, ethereum)"
      },
      category: {
        type: "string",
        enum: ["defi", "nft", "general", "security"],
        description: "News category filter (default: general)"
      },
      limit: {
        type: "number",
        description: "Number of news items to return (default: 10)"
      }
    }
  },
  handler: async (args) => {
    return signalsHandlers.getNews(
      args.search as string,
      args.category as string,
      args.limit as number
    );
  }
};
```

#### 18. get_trending

```typescript
const signalsTool_GetTrending: ToolHandler = {
  name: "get_trending",
  description: "Get trending cryptocurrencies and tokens over a specified " +
               "time period.",
  inputSchema: {
    type: "object",
    properties: {
      period: {
        type: "string",
        enum: ["1h", "24h", "7d"],
        description: "Time period for trending data (default: 24h)"
      },
      limit: {
        type: "number",
        description: "Number of trending items (default: 10)"
      }
    }
  },
  handler: async (args) => {
    return signalsHandlers.getTrending(
      args.period as string,
      args.limit as number
    );
  }
};
```

---

## Section 4: Tool Registry

All 21 tools are registered in a single object:

```typescript
const toolRegistry: Record<string, ToolHandler> = {
  // Price (3)
  get_price: priceTool_GetPrice,
  get_market_data: priceTool_GetMarketData,
  get_ohlcv: priceTool_GetOhlcv,

  // Wallet (2)
  get_wallet_balance: walletTool_GetBalance,
  get_transactions: walletTool_GetTransactions,

  // DeFi (2)
  get_yield_farming: defiTool_GetYieldFarming,
  get_liquidity_pools: defiTool_GetLiquidityPools,

  // Trading (2)
  get_orderbook: tradingTool_GetOrderbook,
  get_trade_history: tradingTool_GetTradeHistory,

  // Network (2)
  get_epoch_info: networkTool_GetEpochInfo,
  get_validator_info: networkTool_GetValidatorInfo,

  // NFT (1)
  get_nft_floor: nftTool_GetFloor,

  // Risk (3)
  get_risk: riskTool_GetRisk,
  get_liquidations: riskTool_GetLiquidations,
  get_mev_magnet: riskTool_GetMevMagnet,

  // Signals (3)
  get_fear_greed: signalsTool_GetFearGreed,
  get_news: signalsTool_GetNews,
  get_trending: signalsTool_GetTrending
};
```

---

## Section 5: Request Handlers

### List Tools Handler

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

**Returns all 21 tools with their metadata.**

### Call Tool Handler

```typescript
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request;

  try {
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

    const result = await tool.handler(args);

    return {
      content: [{
        type: "text",
        text: JSON.stringify(result, null, 2)
      }]
    };
  } catch (error) {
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

**Executes the tool and returns the result.**

---

## Section 6: StdioServerTransport Setup

```typescript
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";

async function main() {
  // Validate configuration
  const configErrors = validateConfig();
  if (configErrors.length > 0) {
    console.error("Configuration errors:", configErrors);
    process.exit(1);
  }

  // Create StdioServerTransport
  const transport = new StdioServerTransport();

  // Connect server to transport
  await server.connect(transport);

  // Log to stderr
  console.error("Solana Data MCP Server started successfully");
  console.error(`Available tools: ${Object.keys(toolRegistry).length}`);
  console.error("Communication: StdioServerTransport enabled");
}

main().catch((error) => {
  console.error("Server startup error:", error);
  process.exit(1);
});
```

---

## Summary

The MCP tool structure consists of:

1. **Tool Handler Interface** - 4 required properties (name, description, inputSchema, handler)
2. **Tool Definitions** - 21 individual tools defined in src/index.ts
3. **Tool Registry** - All tools collected in toolRegistry Record
4. **Request Handlers** - ListToolsRequestSchema and CallToolRequestSchema
5. **StdioServerTransport** - Communicates via stdin/stdout

Each tool wraps a Solana/blockchain data fetching function with:
- Clear naming (snake_case)
- Detailed descriptions
- JSON Schema for input validation
- Async handler function
- Error handling

See [src/index.ts](src/index.ts) for the complete implementation!
