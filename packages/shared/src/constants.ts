export const APP_NAME = "Memepad";
export const CHAIN_NAME = "Memepad Devnet";
export const CHAIN_ID = 31337;
export const NATIVE_SYMBOL = "ETH";

export const WEI_PER_ETH = 10n ** 18n;

export const COIN_SUPPLY = 1_000_000_000;
export const COIN_SUPPLY_WEI = BigInt(COIN_SUPPLY) * WEI_PER_ETH;

export const VIRTUAL_ETH_WEI = 30n * WEI_PER_ETH;
export const VIRTUAL_COINS_WEI = 1_073_000_000n * WEI_PER_ETH;

export const PROTOCOL_FEE_BPS = 100n;
export const BPS_DENOMINATOR = 10_000n;

export const CREATION_FEE_WEI = 100_000_000_000_000n;

export const ZERO_ADDRESS = "0x0000000000000000000000000000000000000000";
