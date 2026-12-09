import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import UserManual from "./UserManual";

describe("UserManual", () => {
  it("renders with the default size", () => {
    const { container } = render(<UserManual />);
    const svg = container.querySelector("svg");

    expect(svg).toBeInTheDocument();
    expect(svg).toHaveAttribute("viewBox", "0 0 1024 1024");
    expect(svg).toHaveAttribute("width", "36");
    expect(svg).toHaveAttribute("height", "36");
  });

  it("renders with a custom size", () => {
    const { container } = render(<UserManual size={30} />);
    const svg = container.querySelector("svg");

    expect(svg).toHaveAttribute("width", "30");
    expect(svg).toHaveAttribute("height", "30");
  });

  it("renders the manual label and its illustration", () => {
    const { container } = render(<UserManual />);

    expect(container.querySelector("path")).toBeInTheDocument();
    expect(container.querySelector("text")).toHaveTextContent("ManualdeUsuario");
  });
});
