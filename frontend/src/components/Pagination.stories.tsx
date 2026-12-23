import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { Pagination } from "./Pagination";

const meta = {
  title: "Articles/Pagination",
  component: Pagination,
  args: { currentPage: 2, lastPage: 3 },
} satisfies Meta<typeof Pagination>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Middle: Story = {};
export const First: Story = { args: { currentPage: 1 } };
export const Last: Story = { args: { currentPage: 3 } };
