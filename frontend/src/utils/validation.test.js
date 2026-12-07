// Run with: npm test (node --test). Mirrors the cases in auth_test.go.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  isValidEmail,
  passwordProblem,
  isOldEnough,
  latestAllowedBirthDate,
} from "./validation.js";

test("emails", () => {
  for (const ok of ["maria@example.com", "maria.p+test@mail.example.co.uk", "giannis@my-site.gr"]) {
    assert.equal(isValidEmail(ok), true, ok);
  }
  for (const bad of ["a@a", "a@a.", "a@.com", "a@a.c", "a@a.c0m", "a@-ex.com", "a@ex_ample.com", "not-an-email"]) {
    assert.equal(isValidEmail(bad), false, bad);
  }
});

test("passwords", () => {
  for (const ok of ["Secret123!", "Ωmega_2026", "Pass word 1#"]) {
    assert.equal(passwordProblem(ok), "", ok);
  }
  for (const bad of ["Sh0rt!", "secret123!", "Secretabc!", "Secret1234", "Secret 123"]) {
    assert.notEqual(passwordProblem(bad), "", bad);
  }
});

test("age", () => {
  assert.equal(isOldEnough("2001-04-17"), true);
  assert.equal(isOldEnough(latestAllowedBirthDate()), true); // exactly 13 today
  const twelve = new Date();
  twelve.setFullYear(twelve.getFullYear() - 12);
  assert.equal(isOldEnough(twelve.toISOString().slice(0, 10)), false);
});