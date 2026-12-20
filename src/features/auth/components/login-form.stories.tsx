import { useForm } from "react-hook-form";
import { fn } from "storybook/test";
import preview from "#.storybook/preview";
import type { LoginInput } from "../schemas";
import { LoginFormView, type LoginFormViewProps } from "./login-form";

// Drives the view with a local form: no network, no auth provider.
function LoginFormStory(props: Omit<LoginFormViewProps, "form">) {
  const form = useForm<LoginInput>({ defaultValues: { email: "", password: "" } });
  return <LoginFormView form={form} {...props} />;
}

const meta = preview.meta({
  title: "Auth/LoginForm",
  component: LoginFormStory,
  args: { onSubmit: fn(async () => {}), isPending: false, errorKey: null },
});

export const Default = meta.story({});

export const Pending = meta.story({ args: { isPending: true } });

export const InvalidCredentials = meta.story({ args: { errorKey: "errors.invalid_credentials" } });
