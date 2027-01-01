import { defineConfig, devices } from '@playwright/test';

const PORT = 5173;

// SwiftShader gives software WebGL so the scene renders on machines and CI runners without a GPU.
const webglArgs = [
  '--use-angle=swiftshader',
  '--enable-unsafe-swiftshader',
  '--ignore-gpu-blocklist',
];

// Set CHROMIUM_PATH to use a local Chromium or Chrome when Playwright cannot download its own build.
const executablePath = process.env.CHROMIUM_PATH || undefined;

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  timeout: 60_000,
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      testMatch: /devScene\.spec\.ts/,
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1280, height: 720 },
        // Brand default is dark. Pinned so screenshots show the identity, not the OS setting.
        colorScheme: 'dark',
        launchOptions: { args: webglArgs, executablePath },
      },
    },
    {
      // A touch phone: touch events, coarse pointer, and mobile viewport. Desktop keys are not used.
      name: 'mobile-chromium',
      testMatch: /mobile\.spec\.ts/,
      use: {
        ...devices['Pixel 7'],
        colorScheme: 'dark',
        launchOptions: { args: webglArgs, executablePath },
      },
    },
  ],
  webServer: {
    command: `npm run dev -- --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
