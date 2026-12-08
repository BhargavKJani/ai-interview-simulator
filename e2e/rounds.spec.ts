import { expect, test } from "@playwright/test";
import { ANSWERS } from "./helpers";

async function answerAll(page: import("@playwright/test").Page, count: number) {
  for (let i = 0; i < count; i++) {
    await page.getByTestId("answer-input").fill(ANSWERS[i % ANSWERS.length]);
    await page.getByTestId("submit-answer").click();
    await expect(page.getByTestId("eval-panel")).toBeVisible();
    if (i < count - 1) await page.getByTestId("next-question").click();
  }
  await page.getByTestId("finish-btn").click();
  await expect(page.getByTestId("report-card")).toBeVisible();
}

test("TCS-style campus round → 7-day plan → share image", async ({ page }) => {
  await page.goto("/interview");
  await page.getByTestId("role-frontend").click();
  await page.getByTestId("company-tcs").click();
  await page.getByTestId("count-3").click();
  await page.getByTestId("mode-text").click();
  await page.getByTestId("start-btn").click();
  await expect(page.getByTestId("progress-label")).toHaveText("Question 1 / 3");
  await expect(page.getByTestId("question-text")).toContainText("four pillars of OOP");
  await answerAll(page, 3);

  await page.getByTestId("make-plan").click();
  await expect(page.getByTestId("plan-day")).toHaveCount(7);
  await expect(page.getByTestId("prep-plan")).toContainText("TCS-style round");
  await expect(page.getByTestId("plan-whatsapp")).toHaveAttribute("href", /wa\.me/);

  const download = page.waitForEvent("download");
  await page.getByTestId("share-image").click();
  expect((await download).suggestedFilename()).toBe("interviewai-report.png");
  await expect(page.getByTestId("share-whatsapp")).toHaveAttribute("href", /scored/);
});

test("HR round in Hinglish", async ({ page }) => {
  await page.goto("/interview");
  await page.getByTestId("role-hr").click();
  await page.getByTestId("lang-hinglish").click();
  await page.getByTestId("count-3").click();
  await page.getByTestId("mode-text").click();
  await page.getByTestId("start-btn").click();
  await expect(page.getByTestId("question-text")).toContainText("Apne baare mein batao");
  await answerAll(page, 3);
});
