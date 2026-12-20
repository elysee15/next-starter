import preview from "../../../.storybook/preview";
import { Button } from "./button";

const meta = preview.meta({
  title: "UI/Button",
  component: Button,
  args: { children: "Enregistrer" },
});

export const Default = meta.story({});

export const Outline = meta.story({ args: { variant: "outline" } });
