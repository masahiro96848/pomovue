import path from "path";
import { fileURLToPath } from "url";
import type { StorybookConfig } from "@storybook/react-vite";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const config: StorybookConfig = {
  stories: ["../src/**/*.stories.@(js|jsx|ts|tsx)"],
  addons: [
    "@storybook/addon-a11y",
    "@storybook/addon-docs",
    "@chromatic-com/storybook",
    "@storybook/addon-vitest",
    "@storybook/addon-onboarding",
  ],
  framework: "@storybook/react-vite",
  viteFinal: async (config) => {
    config.resolve = config.resolve ?? {};
    config.resolve.alias = {
      ...(config.resolve.alias ?? {}),
      "@": path.resolve(__dirname, "../src"),
      "@shared": path.resolve(__dirname, "../src/shared"),
      "@external": path.resolve(__dirname, "../src/external"),
      "@constants": path.resolve(__dirname, "../src/constants"),
      "@features": path.resolve(__dirname, "../src/features"),
      "@lib": path.resolve(__dirname, "../src/lib"),
      "@test": path.resolve(__dirname, "../src/test"),
      "next/image": path.resolve(__dirname, "./mocks/next-image.tsx"),
      "next/link": path.resolve(__dirname, "./mocks/next-link.tsx"),
    };
    return config;
  },
};
export default config;
