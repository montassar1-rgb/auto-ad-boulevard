import { expect, test } from "bun:test";

import { signUpProblem } from "./sign-up-rules";

test("a new account needs a password of at least 8 characters, as on the site", () => {
  expect(signUpProblem("ami@example.com", "1234567", "1234567")).toContain("8 caractères");
  expect(signUpProblem("ami@example.com", "12345678", "12345678")).toBeNull();
});

test("a new account needs a valid e-mail and the same password twice", () => {
  expect(signUpProblem("ami", "12345678", "12345678")).toContain("e-mail");
  expect(signUpProblem("ami@example.com", "12345678", "12345679")).toContain("identiques");
});
