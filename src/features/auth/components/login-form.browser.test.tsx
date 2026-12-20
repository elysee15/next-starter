import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-react";
import { WithIntl } from "@/test/intl";
import { useForm } from "react-hook-form";
import type { LoginInput } from "../schemas";
import { LoginFormView, type LoginFormViewProps } from "./login-form";

function Harness(props: Partial<LoginFormViewProps>) {
  const form = useForm<LoginInput>({ defaultValues: { email: "", password: "" } });
  return (
    <LoginFormView form={form} onSubmit={vi.fn()} isPending={false} errorKey={null} {...props} />
  );
}

const mount = (props: Partial<LoginFormViewProps> = {}) =>
  render(
    <WithIntl>
      <Harness {...props} />
    </WithIntl>,
  );

describe("LoginFormView", () => {
  it("labels its fields", async () => {
    const screen = await mount();
    await expect.element(screen.getByLabelText("Email")).toBeVisible();
    await expect.element(screen.getByLabelText("Mot de passe")).toBeVisible();
  });

  it("disables the submit button while pending", async () => {
    const screen = await mount({ isPending: true });
    await expect.element(screen.getByRole("button", { name: "Se connecter" })).toBeDisabled();
  });

  it("shows the error in an alert", async () => {
    const screen = await mount({ errorKey: "errors.invalid_credentials" });
    await expect
      .element(screen.getByRole("alert"))
      .toHaveTextContent("Email ou mot de passe incorrect.");
  });
});
