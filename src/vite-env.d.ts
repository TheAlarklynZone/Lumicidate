/// <reference types="vite/client" />

import type { LumicidateBridge } from "../shared/types";

declare global {
  interface Window {
    lumicidate: LumicidateBridge;
  }
}

export {};
