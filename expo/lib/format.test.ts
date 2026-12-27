import { expect, test } from "bun:test";

import { currencySign, dialLink, formatKm, formatPhone, fuelLabel, group } from "./format";

test("prices and mileage are grouped by thousands", () => {
  expect(group(42500)).toBe("42 500");
  expect(group(950)).toBe("950");
  expect(formatKm(125000)).toBe("125 000 km");
});

test("currency follows the listing, dinar by default", () => {
  expect(currencySign("TND")).toBe("DT");
  expect(currencySign("EUR")).toBe("€");
  expect(currencySign("???")).toBe("DT");
});

test("fuel and phone are shown as on the site", () => {
  expect(fuelLabel("electrique")).toBe("Électrique");
  expect(fuelLabel("hydrogène")).toBe("Hydrogène");
  expect(formatPhone("24188358")).toBe("24 188 358");
  expect(dialLink("+216 24 188 358")).toBe("tel:+21624188358");
});
