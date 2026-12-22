import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { NewCarCompareButton } from "./new-car-compare-button";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ to, children, ...props }: { to: string; children: ReactNode }) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
}));

afterEach(cleanup);

describe("bouton Comparer du neuf", () => {
  it("ouvre le comparateur électrique pour une voiture électrique", () => {
    render(<NewCarCompareButton fuel="electrique" />);
    expect(screen.getByRole("link", { name: "Comparer" })).toHaveAttribute(
      "href",
      "/comparateur-electrique",
    );
  });

  it.each(["essence", "diesel", "hybride", null])(
    "ouvre le comparateur non électrique pour %s",
    (fuel) => {
      render(<NewCarCompareButton fuel={fuel} />);
      expect(screen.getByRole("link", { name: "Comparer" })).toHaveAttribute(
        "href",
        "/comparateur-thermique",
      );
    },
  );
});
