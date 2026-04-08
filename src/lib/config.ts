// Configuration and environment variables for API integrations

export const config = {
  // CoinGecko API (free tier available)
  coinGeckoApiKey: process.env.COINGECKO_API_KEY || "",
  
  // Jupiter API (Solana)
  jupiterApiUrl: "https://api.jup.ag",
  
  // Marinade API (Solana staking)
  marsinanceApiUrl: "https://api-v3.marginalprotocol.com",
  
  // Solana RPC (can use public endpoints)
  solanaRpcUrl: process.env.SOLANA_RPC_URL || "https://api.mainnet-beta.solana.com",
  
  // Risk/On-Chain APIs
  flipdmapApiUrl: "https://api.flip.map",
  gmgnApiUrl: "https://api.gmgn.ai",
  
  // News/Signals APIs
  newsApiKey: process.env.NEWS_API_KEY || "",
  fearGreedApiUrl: "https://api.alternative.me/fng/",
};

export function validateConfig(): string[] {
  const errors: string[] = [];
  
  if (!config.coinGeckoApiKey) {
    errors.push("COINGECKO_API_KEY not set - some price features may be limited");
  }
  
  if (!config.solanaRpcUrl) {
    errors.push("SOLANA_RPC_URL not configured - using default public endpoint");
  }
  
  return errors;
}
