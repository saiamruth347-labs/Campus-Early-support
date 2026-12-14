import { expect, test } from "@playwright/test";

test.describe("Campus Early Support End-to-End Verification", () => {
  test("A01-A09: Full Rahul journey, deduplication, desk isolation, reopen/close, and exact 48h clock boundary", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") {
        consoleErrors.push(msg.text());
      }
    });

    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Hello, Rahul" })).toBeVisible();
    await expect(page.getByText("Attendance access is off")).toBeVisible();

    await page.getByRole("button", { name: "Skip tour" }).click();

    await page.getByRole("link", { name: "Review LMS access" }).first().click();
    await expect(page.getByRole("heading", { name: "Campus LMS · Simulation" })).toBeVisible();
    await page.getByRole("button", { name: "Decline and keep manual support" }).click();
    await expect(page.getByText("You declined simulated LMS attendance access")).toBeVisible();

    await page.getByRole("link", { name: "Review LMS access" }).first().click();
    await page.getByRole("button", { name: "Allow read-only attendance" }).click();
    await expect(page.getByText("94%", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("69% (Week 7)")).toBeVisible();
    await expect(page.getByText("Week 5", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("Week 6", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("Sustained change", { exact: true })).toBeVisible();

    await page.getByRole("button", { name: "Show as table" }).click();
    const table = page.getByRole("region", { name: "Weekly attendance data table" });
    await expect(table).toContainText("95%");
    await expect(table).toContainText("69%");

    await page.getByRole("link", { name: "Check-in" }).click();
    const stressGroup = page.getByRole("group", { name: "Stress" });
    await stressGroup.getByRole("button", { name: "High" }).click();
    const finGroup = page.getByRole("group", { name: "Financial strain (optional)" });
    await finGroup.getByRole("button", { name: "Skip" }).click();
    await page.getByRole("button", { name: /Save check-in for Week 7/i }).click();
    await expect(page.getByText("Saved for you")).toBeVisible();
    await expect(page.getByRole("region", { name: "Private check-in history table" })).toContainText(
      "Skipped (null)"
    );

    await page.getByRole("link", { name: "Find support" }).click();
    await page.getByRole("button", { name: /Family responsibilities/i }).click();
    await page.getByLabel(/Academic Flexibility Desk/i).check();
    await page.getByLabel(/Financial Aid Desk/i).check();
    await page.getByRole("button", { name: "Confirm and send selected requests" }).click();

    await expect(page.getByText("2 independent requests submitted")).toBeVisible();
    await page.getByRole("link", { name: "Track in My requests" }).click();
    await expect(page.getByText("CES-101").first()).toBeVisible();
    await expect(page.getByText("CES-102").first()).toBeVisible();

    await page.getByRole("button", { name: "Presenter" }).click();
    await page.getByLabel("Simulated role").selectOption("desk_staff");
    await expect(page.getByText("CES-101").first()).toBeVisible();
    await expect(page.getByText("CES-102")).toHaveCount(0);
    await expect(page.getByText(/Caring for a sick family member/)).toHaveCount(1);

    await page.getByRole("button", { name: "Hide presenter bar" }).click();
    await expect(page.getByText(/Caring for a sick family member/)).toHaveCount(0);

    await page.getByRole("button", { name: "Accept and set In progress" }).click();
    await page
      .getByLabel("Specific action taken or offered")
      .fill("Lab submission extended to Friday. The second assessment still needs review.");
    await page.getByRole("button", { name: "Send outcome to student" }).click();

    await page.getByRole("button", { name: "Presenter" }).click();
    await page.getByLabel("Simulated role").selectOption("student");
    await page.getByRole("link", { name: "My requests", exact: true }).click();

    const ces101 = page.getByRole("article", { name: "Request CES-101" });
    await ces101.getByRole("button", { name: "Partly" }).click();
    await expect(ces101).toContainText("Reopened");
    const ces102 = page.getByRole("article", { name: "Request CES-102" });
    await expect(ces102).toContainText("Submitted");

    await page.getByLabel("Simulated role").selectOption("desk_staff");
    await page.getByRole("button", { name: "Accept and set In progress" }).click();
    await page
      .getByLabel("Specific action taken or offered")
      .fill("Second assessment moved to next Tuesday as agreed.");
    await page.getByRole("button", { name: "Send outcome to student" }).click();

    await page.getByLabel("Simulated role").selectOption("student");
    await page.getByRole("link", { name: "My requests", exact: true }).click();
    await ces101.getByRole("button", { name: "Yes" }).click();
    await expect(ces101).toContainText("Confirmed and closed by you");

    await ces102.getByRole("button", { name: "Send reminder" }).click();
    await expect(ces102).toContainText("Student sent a polite follow-up reminder.");

    await page.getByRole("button", { name: "+47h 59m" }).click();
    await ces102.getByRole("button", { name: "Send reminder" }).click();
    await expect(ces102).toContainText("At least 48 hours must pass");

    await page.getByRole("button", { name: "+1m" }).click();
    await expect(ces102).toContainText("48 hours have passed");
    await ces102.getByRole("button", { name: "Send reminder" }).click();
    await expect(ces102).toContainText("17 Dec 2026, 10:00 am IST");
    await expect(ces102).toContainText("Next reminder allowed at 19 Dec 2026, 10:00 am IST");

    expect(consoleErrors).toEqual([]);
  });

  test("A10-A15 & B01-B05: Profile coverage, safety, capsule revocation, metrics suppression, and responsive layout", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") {
        consoleErrors.push(msg.text());
      }
    });

    await page.goto("/");
    await page.getByRole("button", { name: "Presenter" }).click();
    await page.getByLabel("Simulated student").selectOption("stu_meera");
    await page.getByRole("link", { name: "Review LMS access" }).first().click();
    await page.getByRole("button", { name: "Allow read-only attendance" }).click();
    await expect(page.getByText("Insufficient evidence", { exact: true }).first()).toBeVisible();

    await page.getByLabel("Simulated student").selectOption("stu_kavya");
    await page.getByRole("link", { name: "Find support" }).first().click();
    await page.getByRole("button", { name: /Money or travel costs/i }).click();
    await page.getByLabel(/Financial Aid Desk/i).check();
    await page.getByRole("button", { name: "Confirm and send selected requests" }).click();
    await expect(page.getByText("1 independent request submitted")).toBeVisible();

    await page.getByLabel("Simulated student").selectOption("stu_arjun");
    await page.getByRole("button", { name: /Interview practice/i }).click();
    await expect(page.getByText("Communication Lab").first()).toBeVisible();
    await expect(page.getByText("Career Mentor Desk").first()).toBeVisible();

    await page.getByRole("button", { name: /A habit I want help with/i }).click();
    await expect(page.getByText("Private Counselling Desk").first()).toBeVisible();
    await expect(page.getByText("Academic Flexibility Desk")).toHaveCount(0);

    await page.getByRole("link", { name: "Urgent help" }).first().click();
    await expect(
      page.getByText("This demo cannot contact emergency services or campus staff.")
    ).toBeVisible();
    await expect(page.getByText("Call 112 directly.")).toBeVisible();
    await page.getByRole("button", { name: "Create simulated on-call event" }).click();
    await expect(page.getByText("Simulation only. Nobody was notified.").first()).toBeVisible();

    await page.getByLabel("Simulated role").selectOption("services_manager");
    await expect(page.getByText(/Aggregate metrics suppressed/i)).toBeVisible();
    await page.getByLabel(/Use larger synthetic operations dataset/i).check();
    await expect(page.getByText("12 distinct students")).toBeVisible();

    await page.getByLabel("Simulated role").selectOption("student");
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto("/");
    const laptopOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 2
    );
    expect(laptopOverflow).toBe(false);

    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/");
    const mobileOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 2
    );
    expect(mobileOverflow).toBe(false);

    expect(consoleErrors).toEqual([]);
  });
});
