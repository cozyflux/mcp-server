// Export all tools from individual modules

export * from "./price.js";
export * from "./wallet.js";
export * from "./defi.js";
export * from "./trading.js";
export * from "./network.js";
export * from "./nft.js";
export * from "./risk.js";
export * from "./signals.js";

// Combine all tools into a single array
import { priceTools } from "./price.js";
import { walletTools } from "./wallet.js";
import { defiTools } from "./defi.js";
import { tradingTools } from "./trading.js";
import { networkTools } from "./network.js";
import { nftTools } from "./nft.js";
import { riskTools } from "./risk.js";
import { signalsTools } from "./signals.js";

export const allTools = [
  ...priceTools,
  ...walletTools,
  ...defiTools,
  ...tradingTools,
  ...networkTools,
  ...nftTools,
  ...riskTools,
  ...signalsTools,
];
