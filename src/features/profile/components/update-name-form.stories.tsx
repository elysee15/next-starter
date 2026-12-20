import { useForm } from "react-hook-form";
import { fn } from "storybook/test";
import preview from "#.storybook/preview";
import type { UpdateNameInput } from "../schemas";
import { UpdateNameFormView } from "./update-name-form";

// Drives the view with a local form: no network.
function UpdateNameFormStory(props: { onSubmit: () => Promise<void>; isPending: boolean }) {
  const form = useForm<UpdateNameInput>({ defaultValues: { displayName: "Ana Demo" } });
  return <UpdateNameFormView form={form} {...props} />;
}

const meta = preview.meta({
  title: "Profile/UpdateNameForm",
  component: UpdateNameFormStory,
  args: { onSubmit: fn(async () => {}), isPending: false },
});

export const Default = meta.story({});

export const Pending = meta.story({ args: { isPending: true } });
