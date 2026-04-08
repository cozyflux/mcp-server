// MCP Server entry point - Solana Data Tools
// Implements the Model Context Protocol with StdioServerTransport
// Provides access to Solana blockchain, DeFi, wallet, and market data

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  ListToolsRequestSchema,
  CallToolRequestSchema,
  Tool,
  TextContent,
} from "@modelcontextprotocol/sdk/types.js";
import { validateConfig } from "./lib/config.js";
import * as priceHandlers from "./tools/price.js";
import * as walletHandlers from "./tools/wallet.js";
import * as defiHandlers from "./tools/defi.js";
import * as tradingHandlers from "./tools/trading.js";
import * as networkHandlers from "./tools/network.js";
import * as nftHandlers from "./tools/nft.js";
import * as riskHandlers from "./tools/risk.js";
import * as signalsHandlers from "./tools/signals.js";

// ============================================================================
// Tool Registry Structure
// ============================================================================
// Each tool must have:
// - name: unique identifier
// - description: human-readable purpose
// - inputSchema: JSON Schema for input validation
// - handler: async function that processes the tool call

interface ToolHandler {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  handler: (args: Record<string, unknown>) => Promise<unknown>;
}

// ============================================================================
// PRICE TOOLS - Cryptocurrency price data and market information
// ============================================================================

const priceTool_GetPrice: ToolHandler = {
  name: "get_price",
  description:
    "Get current price of a cryptocurrency in multiple currencies. Returns real-time price data from CoinGecko.",
  inputSchema: {
    type: "object",
    properties: {
      symbol: {
        type: "string",
        description:
          "Cryptocurrency symbol (e.g., 'bitcoin', 'ethereum', 'solana')",
      },
      currencies: {
        type: "array",
        items: { type: "string" },
        description: "Target currencies (e.g., ['usd', 'eur', 'gbp'])",
      },
    },
    required: ["symbol", "currencies"],
  },
  handler: async (args) => {
    return priceHandlers.getPrice(args.symbol as string, args.currencies as string[]);
  },
};

const priceTool_GetMarketData: ToolHandler = {
  name: "get_market_data",
  description:
    "Get comprehensive market data for a cryptocurrency including market cap, volume, and dominance.",
  inputSchema: {
    type: "object",
    properties: {
      symbol: {
        type: "string",
        description: "Cryptocurrency symbol or coin ID",
      },
      include: {
        type: "array",
        items: { type: "string" },
        description: "Data to include: market_cap, volume, dominance, etc.",
      },
    },
    required: ["symbol"],
  },
  handler: async (args) => {
    return priceHandlers.getMarketData(
      args.symbol as string,
      args.include as string[]
    );
  },
};

const priceTool_GetOhlcv: ToolHandler = {
  name: "get_ohlcv",
  description:
    "Get OHLCV (Open, High, Low, Close, Volume) candlestick data for technical analysis.",
  inputSchema: {
    type: "object",
    properties: {
      symbol: {
        type: "string",
        description: "Cryptocurrency symbol",
      },
      timeframe: {
        type: "string",
        enum: ["1h", "4h", "1d", "1w"],
        description: "Candlestick timeframe",
      },
      days: {
        type: "number",
        description: "Number of days of historical data (default: 30)",
      },
    },
    required: ["symbol", "timeframe"],
  },
  handler: async (args) => {
    return priceHandlers.getOhlcv(
      args.symbol as string,
      args.timeframe as string,
      args.days as number
    );
  },
};

// ============================================================================
// WALLET TOOLS - Wallet balance and transaction history
// ============================================================================

const walletTool_GetBalance: ToolHandler = {
  name: "get_wallet_balance",
  description:
    "Get the token balance of a wallet address for multiple tokens on Solana or Ethereum.",
  inputSchema: {
    type: "object",
    properties: {
      address: {
        type: "string",
        description: "Wallet address (Solana public key or Ethereum address)",
      },
      tokens: {
        type: "array",
        items: { type: "string" },
        description: "Token addresses or symbols to check (optional)",
      },
      network: {
        type: "string",
        enum: ["solana", "ethereum"],
        description: "Blockchain network (default: solana)",
      },
    },
    required: ["address"],
  },
  handler: async (args) => {
    return walletHandlers.getWalletBalance(
      args.address as string,
      args.network as string,
      args.tokens as string[]
    );
  },
};

const walletTool_GetTransactions: ToolHandler = {
  name: "get_transactions",
  description:
    "Get recent transaction history for a wallet address with details about each transaction.",
  inputSchema: {
    type: "object",
    properties: {
      address: {
        type: "string",
        description: "Wallet address",
      },
      network: {
        type: "string",
        enum: ["solana", "ethereum"],
        description: "Blockchain network (default: solana)",
      },
      limit: {
        type: "number",
        description: "Number of transactions to fetch (default: 10, max: 100)",
      },
    },
    required: ["address"],
  },
  handler: async (args) => {
    return walletHandlers.getTransactions(
      args.address as string,
      args.network as string,
      args.limit as number
    );
  },
};

// ============================================================================
// DEFI TOOLS - Yield farming, liquidity pools, lending protocols
// ============================================================================

const defiTool_GetYieldFarming: ToolHandler = {
  name: "get_yield_farming",
  description:
    "Get yield farming opportunities and APY rates from DeFi protocols like Marinade, Lido, and Aave.",
  inputSchema: {
    type: "object",
    properties: {
      protocol: {
        type: "string",
        description:
          "DeFi protocol name (e.g., 'marinade', 'lido', 'aave', 'compound')",
      },
      network: {
        type: "string",
        enum: ["solana", "ethereum"],
        description: "Blockchain network (default: solana)",
      },
    },
    required: ["protocol"],
  },
  handler: async (args) => {
    return defiHandlers.getYieldFarming(
      args.protocol as string,
      args.network as string
    );
  },
};

const defiTool_GetLiquidityPools: ToolHandler = {
  name: "get_liquidity_pools",
  description:
    "Get information about liquidity pools on decentralized exchanges including TVL, fees, and volume.",
  inputSchema: {
    type: "object",
    properties: {
      dex: {
        type: "string",
        description:
          "DEX name (e.g., 'jupiter', 'orca', 'uniswap', 'raydium')",
      },
      pair: {
        type: "string",
        description: "Token pair (e.g., 'SOL/USDC')",
      },
      network: {
        type: "string",
        enum: ["solana", "ethereum"],
        description: "Blockchain network (default: solana)",
      },
    },
    required: ["dex"],
  },
  handler: async (args) => {
    return defiHandlers.getLiquidityPools(
      args.dex as string,
      args.pair as string,
      args.network as string
    );
  },
};

// ============================================================================
// TRADING TOOLS - Orderbooks, trade history, price execution
// ============================================================================

const tradingTool_GetOrderbook: ToolHandler = {
  name: "get_orderbook",
  description:
    "Get real-time order book data (bids and asks) for a trading pair on a DEX.",
  inputSchema: {
    type: "object",
    properties: {
      pair: {
        type: "string",
        description: "Trading pair (e.g., 'SOL/USDC')",
      },
      dex: {
        type: "string",
        description: "DEX to query (e.g., 'jupiter', 'orca')",
      },
      depth: {
        type: "number",
        description: "Number of orderbook levels to return (default: 10)",
      },
    },
    required: ["pair", "dex"],
  },
  handler: async (args) => {
    return tradingHandlers.getOrderbook(
      args.pair as string,
      args.dex as string,
      args.depth as number
    );
  },
};

const tradingTool_GetTradeHistory: ToolHandler = {
  name: "get_trade_history",
  description: "Get recent trade history for a trading pair showing recent transactions.",
  inputSchema: {
    type: "object",
    properties: {
      pair: {
        type: "string",
        description: "Trading pair",
      },
      dex: {
        type: "string",
        description: "DEX to query",
      },
      limit: {
        type: "number",
        description: "Number of trades to return (default: 100)",
      },
    },
    required: ["pair", "dex"],
  },
  handler: async (args) => {
    return tradingHandlers.getTradeHistory(
      args.pair as string,
      args.dex as string,
      args.limit as number
    );
  },
};

// ============================================================================
// NETWORK TOOLS - Blockchain statistics, validators, epochs
// ============================================================================

const networkTool_GetEpochInfo: ToolHandler = {
  name: "get_epoch_info",
  description:
    "Get current Solana epoch information including slot number, transaction count, and leader schedule.",
  inputSchema: {
    type: "object",
    properties: {
      network: {
        type: "string",
        enum: ["mainnet-beta", "testnet", "devnet"],
        description: "Solana network to query (default: mainnet-beta)",
      },
    },
  },
  handler: async (args) => {
    return networkHandlers.getEpochInfo(args.network as string);
  },
};

const networkTool_GetValidatorInfo: ToolHandler = {
  name: "get_validator_info",
  description:
    "Get information about Solana network validators including their stake, commission, and performance.",
  inputSchema: {
    type: "object",
    properties: {
      sort_by: {
        type: "string",
        enum: ["stake", "commission", "skipped_slots"],
        description: "Sort validators by this metric (default: stake)",
      },
      limit: {
        type: "number",
        description: "Number of validators to return (default: 10)",
      },
    },
  },
  handler: async (args) => {
    return networkHandlers.getValidatorInfo(
      args.sort_by as string,
      args.limit as number
    );
  },
};

// ============================================================================
// NFT TOOLS - NFT market data and floor prices
// ============================================================================

const nftTool_GetFloor: ToolHandler = {
  name: "get_nft_floor",
  description:
    "Get NFT floor price and collection statistics from Magic Eden, Tensor, or other marketplaces.",
  inputSchema: {
    type: "object",
    properties: {
      collection: {
        type: "string",
        description: "NFT collection name or address",
      },
      network: {
        type: "string",
        enum: ["solana", "ethereum"],
        description: "Blockchain network (default: solana)",
      },
      marketplace: {
        type: "string",
        description:
          "Marketplace to query (e.g., 'magic_eden', 'tensor', 'blur')",
      },
    },
    required: ["collection"],
  },
  handler: async (args) => {
    return nftHandlers.getNftFloor(
      args.collection as string,
      args.network as string,
      args.marketplace as string
    );
  },
};

// ============================================================================
// RISK TOOLS - Risk assessment, liquidations, MEV analysis
// ============================================================================

const riskTool_GetRisk: ToolHandler = {
  name: "get_risk",
  description:
    "Perform comprehensive risk assessment for a token including holder distribution, rug pull risk, and contract analysis.",
  inputSchema: {
    type: "object",
    properties: {
      symbol: {
        type: "string",
        description: "Token symbol or protocol name",
      },
      metrics: {
        type: "array",
        items: { type: "string" },
        description:
          "Risk metrics to include (e.g., 'holder_distribution', 'contract_age', 'liquidity')",
      },
    },
    required: ["symbol"],
  },
  handler: async (args) => {
    return riskHandlers.getRisk(args.symbol as string, args.metrics as string[]);
  },
};

const riskTool_GetLiquidations: ToolHandler = {
  name: "get_liquidations",
  description:
    "Get liquidation data for a specific token across lending protocols in a given timeframe.",
  inputSchema: {
    type: "object",
    properties: {
      token: {
        type: "string",
        description: "Token symbol",
      },
      protocol: {
        type: "string",
        description: "Lending protocol (e.g., 'aave', 'compound', 'all')",
      },
      timeframe: {
        type: "string",
        enum: ["1h", "24h", "7d"],
        description: "Time period for data (default: 24h)",
      },
    },
    required: ["token"],
  },
  handler: async (args) => {
    return riskHandlers.getLiquidations(
      args.token as string,
      args.protocol as string,
      args.timeframe as string
    );
  },
};

const riskTool_GetMevMagnet: ToolHandler = {
  name: "get_mev_magnet",
  description:
    "Analyze MEV (Maximal Extractable Value) risks and identify arbitrage opportunities for a transaction or contract.",
  inputSchema: {
    type: "object",
    properties: {
      address: {
        type: "string",
        description: "Contract or transaction address",
      },
      network: {
        type: "string",
        enum: ["solana", "ethereum"],
        description: "Blockchain network",
      },
    },
    required: ["address", "network"],
  },
  handler: async (args) => {
    return riskHandlers.getMevMagnet(
      args.address as string,
      args.network as string
    );
  },
};

// ============================================================================
// SIGNALS TOOLS - Market sentiment, news, trends
// ============================================================================

const signalsTool_GetFearGreed: ToolHandler = {
  name: "get_fear_greed",
  description:
    "Get the Fear & Greed Index for cryptocurrency market sentiment analysis.",
  inputSchema: {
    type: "object",
    properties: {
      limit: {
        type: "number",
        description: "Number of historical data points to return (default: 1)",
      },
    },
  },
  handler: async (args) => {
    return signalsHandlers.getFearGreed(args.limit as number);
  },
};

const signalsTool_GetNews: ToolHandler = {
  name: "get_news",
  description:
    "Get latest cryptocurrency and DeFi news from various sources.",
  inputSchema: {
    type: "object",
    properties: {
      search: {
        type: "string",
        description: "Search query (e.g., 'solana', 'bitcoin', 'ethereum')",
      },
      category: {
        type: "string",
        enum: ["defi", "nft", "general", "security"],
        description: "News category filter (default: general)",
      },
      limit: {
        type: "number",
        description: "Number of news items to return (default: 10)",
      },
    },
  },
  handler: async (args) => {
    return signalsHandlers.getNews(
      args.search as string,
      args.category as string,
      args.limit as number
    );
  },
};

const signalsTool_GetTrending: ToolHandler = {
  name: "get_trending",
  description: "Get trending cryptocurrencies and tokens over a specified time period.",
  inputSchema: {
    type: "object",
    properties: {
      period: {
        type: "string",
        enum: ["1h", "24h", "7d"],
        description: "Time period for trending data (default: 24h)",
      },
      limit: {
        type: "number",
        description: "Number of trending items (default: 10)",
      },
    },
  },
  handler: async (args) => {
    return signalsHandlers.getTrending(args.period as string, args.limit as number);
  },
};

// ============================================================================
// Tool Registry - All tools organized by category
// ============================================================================

const toolRegistry: Record<string, ToolHandler> = {
  // Price tools
  get_price: priceTool_GetPrice,
  get_market_data: priceTool_GetMarketData,
  get_ohlcv: priceTool_GetOhlcv,

  // Wallet tools
  get_wallet_balance: walletTool_GetBalance,
  get_transactions: walletTool_GetTransactions,

  // DeFi tools
  get_yield_farming: defiTool_GetYieldFarming,
  get_liquidity_pools: defiTool_GetLiquidityPools,

  // Trading tools
  get_orderbook: tradingTool_GetOrderbook,
  get_trade_history: tradingTool_GetTradeHistory,

  // Network tools
  get_epoch_info: networkTool_GetEpochInfo,
  get_validator_info: networkTool_GetValidatorInfo,

  // NFT tools
  get_nft_floor: nftTool_GetFloor,

  // Risk tools
  get_risk: riskTool_GetRisk,
  get_liquidations: riskTool_GetLiquidations,
  get_mev_magnet: riskTool_GetMevMagnet,

  // Signals tools
  get_fear_greed: signalsTool_GetFearGreed,
  get_news: signalsTool_GetNews,
  get_trending: signalsTool_GetTrending,
};

// ============================================================================
// MCP Server Setup with StdioServerTransport
// ============================================================================

const server = new Server({
  name: "solana-data-mcp-server",
  version: "1.0.0",
});

// List all available tools
server.setRequestHandler(ListToolsRequestSchema, async () => {
  const tools: Tool[] = Object.values(toolRegistry).map((tool) => ({
    name: tool.name,
    description: tool.description,
    inputSchema: tool.inputSchema,
  }));

  return { tools };
});

// Handle tool calls with proper validation and error handling
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request;

  try {
    // Validate tool exists
    const tool = toolRegistry[name];
    if (!tool) {
      return {
        content: [
          {
            type: "text" as const,
            text: `Error: Unknown tool "${name}". Use list_tools to see available tools.`,
          },
        ],
        isError: true,
      };
    }

    // Execute tool handler
    const result = await tool.handler(args);

    // Return successful result
    return {
      content: [
        {
          type: "text" as const,
          text: JSON.stringify(result, null, 2),
        },
      ],
    };
  } catch (error) {
    // Handle and return errors
    const errorMessage =
      error instanceof Error ? error.message : String(error);
    console.error(`Tool execution error for "${name}":`, errorMessage);

    return {
      content: [
        {
          type: "text" as const,
          text: `Error executing tool "${name}": ${errorMessage}`,
        },
      ],
      isError: true,
    };
  }
});

// ============================================================================
// Server Initialization with StdioServerTransport
// ============================================================================

async function main() {
  // Validate configuration
  const configErrors = validateConfig();
  if (configErrors.length > 0) {
    console.error("Configuration errors:", configErrors);
    process.exit(1);
  }

  // Create stdio transport for communication
  const transport = new StdioServerTransport();

  // Connect server to transport
  await server.connect(transport);

  // Log startup info to stderr (stdout is reserved for MCP protocol)
  console.error("Solana Data MCP Server started successfully");
  console.error(`Available tools: ${Object.keys(toolRegistry).length}`);
  console.error("Communication: StdioServerTransport enabled");
}

// Start server
main().catch((error) => {
  console.error("Server startup error:", error);
  process.exit(1);
});
