export {};

declare global {
  /** Injected by Vite from package.json `version`. The same number CHANGELOG.md is checked against. */
  const __APP_VERSION__: string;
}
