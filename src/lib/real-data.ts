// Real data API integrations for cryptocurrency and blockchain data

import { config } from "./config.js";

// CoinGecko API integration
export async function fetchCoinGeckoData(endpoint: string, params?: Record<string, string>) {
  const baseUrl = "https://api.coingecko.com/api/v3";
  const queryParams = new URLSearchParams(params || {});
  
  if (config.coinGeckoApiKey) {
    queryParams.append("x_cg_pro_api_key", config.coinGeckoApiKey);
  }
  
  const url = `${baseUrl}${endpoint}?${queryParams.toString()}`;
  
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`CoinGecko API error: ${response.status} ${response.statusText}`);
  }
  
  return response.json();
}

// Jupiter API for Solana DEX data
export async function fetchJupiterData(endpoint: string, params?: Record<string, string>) {
  const baseUrl = config.jupiterApiUrl;
  const queryParams = new URLSearchParams(params || {});
  const url = `${baseUrl}${endpoint}?${queryParams.toString()}`;
  
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Jupiter API error: ${response.status} ${response.statusText}`);
  }
  
  return response.json();
}

// Solana RPC call
export async function solanaRpcCall(method: string, params: unknown[]) {
  const response = await fetch(config.solanaRpcUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method,
      params,
    }),
  });
  
  const data = await response.json();
  
  if (data.error) {
    throw new Error(`Solana RPC error: ${data.error.message}`);
  }
  
  return data.result;
}

// Fear & Greed Index
export async function fetchFearGreedIndex() {
  const response = await fetch(config.fearGreedApiUrl);
  if (!response.ok) {
    throw new Error(`Fear & Greed API error: ${response.status}`);
  }
  
  const data = await response.json();
  return data.data[0]; // Most recent data
}

// Crypto news from multiple sources
export async function fetchCryptoNews(query: string = "cryptocurrency") {
  // Using a free source like CryptoPanic or building from RSS feeds
  const response = await fetch(
    `https://cryptopanic.com/api/v1/posts/?auth_token=demo&kind=news&search=${encodeURIComponent(query)}`
  );
  
  if (!response.ok) {
    throw new Error(`News API error: ${response.status}`);
  }
  
  return response.json();
}

// Trending coins on Solana/Jupiter
export async function fetchTrendingCoins() {
  const response = await fetch("https://api.coingecko.com/api/v3/search/trending");
  if (!response.ok) {
    throw new Error(`Trending API error: ${response.status}`);
  }
  
  return response.json();
}
