/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL?: string;
  readonly VITE_ETH_USD_PRICE?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
