# MCP Server - Cryptocurrency & Blockchain Data

A Model Context Protocol (MCP) server that provides AI assistants with real-time cryptocurrency, blockchain, and DeFi data through standardized tools.

## Features

- **Price Data**: Current prices, market data, and OHLCV historical data
- **Wallet Management**: Check balances and transaction history
- **DeFi Integration**: Yield farming opportunities, liquidity pools, and DEX data
- **Trading Tools**: Order books, trade history, and trading pairs
- **Network Info**: Solana epoch data, validator information
- **NFT Market**: Floor prices and collection data
- **Risk Analysis**: Token risk assessment, liquidations, MEV detection
- **Market Signals**: Fear & Greed Index, news, trending tokens

## Installation

### Prerequisites
- Node.js 18.0.0 or higher
- npm or yarn

### Setup

```bash
# Clone the repository
git clone https://github.com/yourusername/mcp-server.git
cd mcp-server

# Install dependencies
npm install

# Build the project
npm run build
```

## Configuration

Create a `.env` file in the root directory:

```env
COINGECKO_API_KEY=your_api_key_here
SOLANA_RPC_URL=https://api.mainnet-beta.solana.com
NEWS_API_KEY=your_news_api_key_here
MCP_TRANSPORT=stdio
```

### API Keys

- **CoinGecko**: Get free or pro API keys at https://www.coingecko.com/en/api
- **Solana RPC**: Use public endpoints or configure your own
- **News API**: Optional, uses free sources if not provided

## Usage

### Starting the Server

```bash
# Development mode
npm run dev

# Production mode
npm start

# Watch mode (auto-rebuild on changes)
npm run watch
```

### Integration with Claude Desktop

1. Update your Claude Desktop config (usually at `~/.claude/config.json`):

```json
{
  "mcpServers": {
    "mcp-server": {
      "command": "node",
      "args": ["/path/to/mcp-server/dist/index.js"],
      "env": {
        "COINGECKO_API_KEY": "your-key-here",
        "SOLANA_RPC_URL": "https://api.mainnet-beta.solana.com"
      }
    }
  }
}
```

2. Restart Claude Desktop

### Integration with Cursor

Add to your Cursor settings (`.cursor/settings.json`):

```json
{
  "mcpServers": {
    "mcp-server": {
      "command": "node",
      "args": ["/path/to/mcp-server/dist/index.js"],
      "cwd": "/path/to/mcp-server"
    }
  }
}
```

## Available Tools

### Price Tools
- `get_price` - Get current prices in multiple currencies
- `get_market_data` - Get comprehensive market data
- `get_ohlcv` - Get historical OHLCV candlestick data

### Wallet Tools
- `get_wallet_balance` - Check wallet balances
- `get_transactions` - Get recent transaction history

### DeFi Tools
- `get_yield_farming` - Find yield farming opportunities
- `get_liquidity_pools` - Get liquidity pool information

### Trading Tools
- `get_orderbook` - Get DEX order book data
- `get_trade_history` - Get recent trades

### Network Tools
- `get_epoch_info` - Get Solana epoch information
- `get_validator_info` - Get validator statistics

### NFT Tools
- `get_nft_floor` - Get NFT floor prices

### Risk Tools
- `get_risk` - Perform risk assessment
- `get_liquidations` - Get liquidation data
- `get_mev_magnet` - Analyze MEV risks

### Signal Tools
- `get_fear_greed` - Get Fear & Greed Index
- `get_news` - Get crypto news
- `get_trending` - Get trending tokens

## Example Prompts

See [examples/prompts.md](examples/prompts.md) for detailed usage examples.

```
"What are the current prices of Bitcoin, Ethereum, and Solana?"

"Get the Fear & Greed Index and the latest crypto news."

"Show me top yield farming opportunities on Solana."

"Analyze the risk level of the Raydium token."
```

## Project Structure

```
mcp-server/
├── src/
│   ├── index.ts              # MCP server entry point
│   ├── tools/
│   │   ├── price.ts          # Price tools implementation
│   │   ├── wallet.ts         # Wallet tools
│   │   ├── defi.ts           # DeFi tools
│   │   ├── trading.ts        # Trading tools
│   │   ├── network.ts        # Network/blockchain tools
│   │   ├── nft.ts            # NFT tools
│   │   ├── risk.ts           # Risk analysis tools
│   │   ├── signals.ts        # Market signals tools
│   │   └── index.ts          # Tool exports
│   └── lib/
│       ├── config.ts         # Configuration & environment
│       └── real-data.ts      # API integrations
├── examples/
│   ├── claude-desktop-free.json
│   ├── claude-desktop-pro.json
│   ├── cursor.json
│   └── prompts.md
├── package.json
├── tsconfig.json
└── README.md
```

## Development

### Building

```bash
npm run build
```

### Development Mode

```bash
npm run dev
```

### Type Checking

```bash
npx tsc --noEmit
```

## Architecture

The server is built on the Model Context Protocol (MCP) standard and provides:

1. **Tool Registry**: All 18 tools are registered with standardized schemas
2. **Tool Handlers**: Request-response handlers for each tool category
3. **API Integration**: Real data from CoinGecko, Jupiter, Solana RPC, and other sources
4. **Error Handling**: Comprehensive error messages for debugging
5. **Configuration Management**: Environment-based API key and endpoint configuration

## API Data Sources

- **CoinGecko**: Price data, market caps, trading volumes
- **Jupiter**: Solana DEX data, swap routes
- **Solana RPC**: Network and validator information
- **Magic Eden**: NFT floor prices
- **Alternative.me**: Fear & Greed Index
- **CryptoPanic**: Crypto news

## Error Handling

The server provides detailed error messages for:
- Invalid API keys
- Network failures
- Missing parameters
- Invalid addresses/symbols
- Rate limiting

## Performance

- Fast in-memory caching for frequently accessed data
- Efficient RPC calls for blockchain data
- Rate-limited API requests to prevent quota issues

## Contributing

Contributions are welcome! Please:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Implement your changes
4. Test thoroughly
5. Commit your changes (`git commit -m 'Add amazing feature'`)
6. Push to the branch (`git push origin feature/amazing-feature`)
7. Open a Pull Request

### Adding New Tools

To add a new tool:

1. Create a new file in `src/tools/`
2. Define the tool schema and implementation
3. Export from `src/tools/index.ts`
4. Add handler in `src/index.ts`

## Roadmap

- [ ] Real-time WebSocket support for price updates
- [ ] Advanced portfolio analytics
- [ ] Automated trading signal generation
- [ ] Smart contract audit history
- [ ] On-chain analytics dashboard
- [ ] Telegram/Discord bot integration
- [ ] Historical data caching

## Troubleshooting

### Tools not appearing in Claude

1. Check that the server is built: `npm run build`
2. Verify configuration path in Claude Desktop config
3. Restart Claude Desktop
4. Check server logs for startup errors

### API Key errors

1. Verify API keys are set in `.env` or config
2. Check API key validity
3. Check rate limiting (free tier limits)
4. See `src/lib/config.ts` for required keys

### Network errors

1. Verify RPC endpoint accessibility
2. Check internet connection
3. Verify firewall rules
4. Check API status pages

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Support

For issues, questions, or suggestions:
- Open an issue on GitHub
- Check existing documentation in `examples/`
- Review error messages in server logs

## Disclaimer

This tool provides informational data only. It is not financial advice. Always conduct your own research and consult with a financial advisor before making investment decisions.