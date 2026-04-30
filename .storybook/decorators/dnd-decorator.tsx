import { DndContext } from "@dnd-kit/core";
import React from "react";
import type { Decorator } from "@storybook/react";

export const DndDecorator: Decorator = (Story) => (
  <DndContext>
    <Story />
  </DndContext>
);
