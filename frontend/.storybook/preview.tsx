import addonDocs from "@storybook/addon-docs";
import { definePreview } from "@storybook/nextjs-vite";

import "../src/app/globals.css";

export default definePreview({
  addons: [addonDocs()],
  parameters: {
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
  },
});
