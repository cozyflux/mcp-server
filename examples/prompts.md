# MCP Server Usage Prompts

This file contains example prompts for using the MCP Server with Claude, Cursor, and other AI assistants.

## Price Data Queries

### Get Current Prices
```
What are the current prices of Bitcoin, Ethereum, and Solana in USD, EUR, and GBP?
```

### Market Analysis
```
Get the market data for Ethereum including market cap, volume, and dominance.
```

### Technical Analysis
```
Get 30 days of 1 day OHLCV data for Bitcoin to analyze price trends.
```

## Wallet & Portfolio

### Check Wallet Balance
```
What's the balance of wallet address [SOLANA_ADDRESS] for SOL, USDC, and JUP tokens?
```

### Recent Transactions
```
Show me the last 20 transactions for Ethereum address 0x...
```

## DeFi Opportunities

### Yield Farming
```
What yield farming opportunities are available on Marinade for Solana staking?
```

### Liquidity Pools
```
Find the SOL/USDC liquidity pools on Jupiter with their TVL and fees.
```

## Market Insights

### Risk Assessment
```
Perform a risk assessment for the Raydium token including holder distribution and contract age.
```

### Market Sentiment
```
What's the current Fear & Greed Index score? Is the market fearful or greedy?
```

### Trending Tokens
```
Show me the top 10 trending cryptocurrencies in the last 24 hours.
```

### News & Updates
```
Get the latest news about Solana and DeFi developments.
```

## NFT Market

### NFT Floor Prices
```
What's the current floor price for Magic Eden NFT collections?
```

## Trading Data

### OrderBook Analysis
```
Get the order book data for SOL/USDC on Jupiter with 20 levels of depth.
```

### Trade History
```
Show recent trades for ETH/USDC on Uniswap.
```

## Network & Validator Info

### Solana Network Status
```
Get the current epoch information for Solana mainnet.
```

### Validator Statistics
```
Show me the top 10 Solana validators sorted by stake.
```

## MEV & Risk Analysis

```
Analyze the MEV risk and arbitrage opportunities for this contract address on Solana.
```

## Multi-Step Analysis Prompts

```
Create a comprehensive investment analysis for Solana:
1. Get the current price and market data
2. Check the Fear & Greed Index
3. Find top yield farming opportunities
4. List major liquidations in the last 24 hours
5. Assess overall risk level
```

## Configuration Notes

- Replace API keys in config with your actual credentials
- Use the pro tier configuration for premium features
- Ensure the server is built before running: `npm run build`
- Start the server with `npm start` or `npm run dev` for development
