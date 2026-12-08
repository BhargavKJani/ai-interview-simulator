import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { ANSWERS } from "./helpers";

const jd = readFileSync("tests/fixtures/jd.txt", "utf8");

test("practice for a real job: PDF resume + JD → match → tailored interview → report", async ({ page }) => {
  await page.goto("/interview");
  await page.getByTestId("job-toggle").click();
  await page.getByTestId("resume-file").setInputFiles("tests/fixtures/resume.pdf");
  await expect(page.getByTestId("resume-text")).toHaveValue(/checkout page/);
  // Start on another role: pasting the JD should switch to Frontend.
  await page.getByTestId("role-android").click();
  await page.getByTestId("jd-text").fill(jd);
  await expect(page.getByTestId("match-score")).toHaveText(/\d+%/);
  await expect(page.getByTestId("missing-skills")).toContainText("Next.js");
  await expect(page.getByTestId("job-enabled")).toBeChecked();
  await expect(page.getByTestId("role-frontend")).toContainText("Selected");

  await page.getByTestId("difficulty-mid").click();
  await page.getByTestId("count-3").click();
  await page.getByTestId("mode-text").click();
  await page.getByTestId("start-btn").click();
  await expect(page.getByTestId("question-text")).toContainText("On your resume you wrote");
  for (let i = 0; i < 3; i++) {
    await page.getByTestId("answer-input").fill(ANSWERS[i]);
    await page.getByTestId("submit-answer").click();
    await expect(page.getByTestId("eval-panel")).toBeVisible();
    if (i < 2) {
      await page.getByTestId("next-question").click();
      if (i === 0) await expect(page.getByTestId("question-text")).toContainText(/React|TypeScript|Redux/);
    }
  }
  await page.getByTestId("finish-btn").click();
  await expect(page.getByTestId("report-target")).toContainText("Frontend Engineer (React)");

  // Resume and JD are remembered on this device, and can be cleared.
  await page.goto("/interview");
  await expect(page.getByTestId("resume-text")).toHaveValue(/checkout page/);
  await page.getByRole("button", { name: "Clear resume and job" }).click();
  await expect(page.getByTestId("resume-text")).toHaveValue("");
});
