import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import UnstickFlow from "./UnstickFlow";

vi.mock("@/lib/quantumEntropy", () => ({ randomInt: vi.fn(), getLastEntropySource: () => "local" }));
vi.mock("./QuantumEntropyBadge", () => ({ default: () => null }));
afterEach(cleanup);

function reachOptions() {
  render(<UnstickFlow />);
  fireEvent.change(screen.getByPlaceholderText("e.g. which course to sign up for"), { target: { value: "Choose a course" } });
  fireEvent.click(screen.getByRole("button", { name: "Next" }));
}

function reachAction() {
  fireEvent.click(screen.getByRole("button", { name: "Waiting to be sure" }));
  fireEvent.click(screen.getByRole("button", { name: "Next" }));
}

describe("Unstick progression", () => {
  it("saves a typed option on Next without requiring the plus button", () => {
    reachOptions();
    fireEvent.change(screen.getByPlaceholderText("Add an option…"), { target: { value: "Painting" } });
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    reachAction();
    expect(screen.getByRole("button", { name: "Painting" })).toBeTruthy();
  });
  it("completes all four steps without adding options", () => {
    reachOptions();
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    reachAction();
    fireEvent.change(screen.getByPlaceholderText("One small next action…"), { target: { value: "Open course page" } });
    fireEvent.click(screen.getByRole("button", { name: "That's my one thing" }));
    expect(screen.getByText("Open course page")).toBeTruthy();
  });
});