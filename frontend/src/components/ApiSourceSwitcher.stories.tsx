import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { ApiSourceSwitcher } from "./ApiSourceSwitcher";

const meta = {
  title: "Articles/ApiSourceSwitcher",
  component: ApiSourceSwitcher,
  args: { timing: { source: "php", durationMs: 23.4 }, action: () => {} },
} satisfies Meta<typeof ApiSourceSwitcher>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Php: Story = {};
export const Go: Story = { args: { timing: { source: "go", durationMs: 3.2 } } };
