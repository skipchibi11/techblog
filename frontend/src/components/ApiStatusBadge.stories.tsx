import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { ApiStatusBadge } from "./ApiStatusBadge";

const meta = {
  title: "Components/ApiStatusBadge",
  component: ApiStatusBadge,
  args: { status: "ok" },
} satisfies Meta<typeof ApiStatusBadge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Ok: Story = {};
export const Failure: Story = {
  args: { status: "error", message: "API に接続できませんでした。" },
};
export const Loading: Story = { args: { status: "loading" } };
export const Idle: Story = { args: { status: "idle" } };
