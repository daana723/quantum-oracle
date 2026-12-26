import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import CardBack from "./CardBack";

afterEach(cleanup);

describe("CardBack", () => {
  it("can be drawn by click, Enter or Space", () => {
    const onClick = vi.fn();
    render(<CardBack onClick={onClick} isAnimating={false} />);
    const card = screen.getByRole("button", { name: "Reveal your card" });
    expect(card.tabIndex).toBe(0);
    fireEvent.click(card);
    fireEvent.keyDown(card, { key: "Enter" });
    fireEvent.keyDown(card, { key: " " });
    expect(onClick).toHaveBeenCalledTimes(3);
  });

  it("cannot be drawn again while it is being revealed", () => {
    const onClick = vi.fn();
    render(<CardBack onClick={onClick} isAnimating />);
    const card = screen.getByRole("button");
    fireEvent.click(card);
    fireEvent.keyDown(card, { key: "Enter" });
    expect(onClick).not.toHaveBeenCalled();
  });

  it("is not a button when it is only decoration", () => {
    render(<CardBack isAnimating={false} size="small" />);
    expect(screen.queryByRole("button")).toBeNull();
  });
});
