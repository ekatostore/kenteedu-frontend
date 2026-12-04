import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it } from "vitest";

import { ConfirmProvider, useConfirm } from "./confirm";

function Example() {
  const confirm = useConfirm();
  const [answer, setAnswer] = useState("none");
  return (
    <>
      <button
        type="button"
        onClick={async () =>
          setAnswer(
            String(
              await confirm({
                title: "Remove this message?",
                description: "Everyone sees it was removed.",
                confirmLabel: "Remove the message",
              }),
            ),
          )
        }
      >
        Remove
      </button>
      <p>answer: {answer}</p>
    </>
  );
}

describe("ConfirmProvider", () => {
  it("asks in the app's dialog and answers yes or no", async () => {
    const user = userEvent.setup();
    render(
      <ConfirmProvider>
        <Example />
      </ConfirmProvider>,
    );
    await user.click(screen.getByRole("button", { name: "Remove" }));
    const dialog = screen.getByRole("alertdialog", { name: "Remove this message?" });
    expect(dialog).toHaveAccessibleDescription("Everyone sees it was removed.");
    await user.click(screen.getByRole("button", { name: "Remove the message" }));
    expect(await screen.findByText("answer: true")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Remove" }));
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(await screen.findByText("answer: false")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Remove" }));
    await user.keyboard("{Escape}");
    expect(await screen.findByText("answer: false")).toBeInTheDocument();
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });
});
