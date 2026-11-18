/// <reference types="vite/client" />

import type { InkpadAPI } from '../electron/preload'

declare global {
  interface Window {
    inkpad: InkpadAPI
  }
}
