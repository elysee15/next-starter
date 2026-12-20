import preview from "#.storybook/preview";
import { ProfileCardView } from "./profile-card";

const meta = preview.meta({
  title: "Profile/ProfileCard",
  component: ProfileCardView,
  args: { profile: { id: "1", displayName: "Ana Demo", email: "ana@example.com" } },
});

export const Default = meta.story({});

export const BlankName = meta.story({
  args: { profile: { id: "1", displayName: " ", email: "ana@example.com" } },
});
