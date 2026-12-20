import { useForm } from "react-hook-form";
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-react";
import { WithIntl } from "@/test/intl";
import type { UpdateNameInput } from "../schemas";
import { UpdateNameFormView } from "./update-name-form";

function Harness({ onSubmit }: { onSubmit: () => Promise<void> }) {
  const form = useForm<UpdateNameInput>({ defaultValues: { displayName: "Ana" } });
  return <UpdateNameFormView form={form} onSubmit={onSubmit} isPending={false} />;
}

describe("UpdateNameFormView", () => {
  it("labels the field and submits", async () => {
    const onSubmit = vi.fn(async (e?: { preventDefault(): void }) => e?.preventDefault());
    const screen = await render(
      <WithIntl>
        <Harness onSubmit={onSubmit} />
      </WithIntl>,
    );
    await expect.element(screen.getByLabelText("Nom affiché")).toHaveValue("Ana");
    await screen.getByRole("button", { name: "Enregistrer" }).click();
    expect(onSubmit).toHaveBeenCalled();
  });
});
