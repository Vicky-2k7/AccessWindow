import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ["--no-sandbox"],
});
try {
  const p = await b.newPage();
  p.setDefaultTimeout(3500);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(process.argv[2] || "http://127.0.0.1:4199");
  const btn = (t) =>
    p.getByRole("button", { name: t, exact: true }).first().click();
  const field = p.getByLabel("Public service goal");
  for (const [q, result] of [
    ["I need a caste certificate", ""],
    ["I lost my driving licence", "Duplicate driving licence"],
    ["I need an income certificate", "Income certificate"],
    ["I need a passport", ""],
    ["I need to register a small business", "Udyam registration"],
    [
      "I want to apply for an educational scholarship",
      "Post-matric scholarship",
    ],
  ]) {
    await field.fill("");
    await field.pressSequentially(q);
    await btn("Check with AI →");
    if (result)
      assert.ok((await p.locator("#checked").innerText()).includes(result));
    else {
      await p.getByRole("alert").waitFor();
      assert.equal(await p.locator(".summary").count(), 0);
    }
  }
  await field.press("Enter");
  await p.getByText(/Check 5 complete/).waitFor();
  await p
    .getByText(/Naive Bayes/)
    .first()
    .waitFor();
  await p.screenshot({ path: "/tmp/ac.png" });
  await btn("Add 30 min at counter 2");
  assert.match(await p.locator("aside").innerText(), /12:21/);
  await btn("Compare");
  await p.locator("button.event").nth(1).click();
  await btn("What if?");
  await p.getByText("Missing prerequisite", { exact: true }).click();
  await p.getByText("No route fits").waitFor();
  await btn("Reset");
  for (const name of [
    "Duplicate driving licence",
    "Income certificate",
    "Udyam registration",
    "Post-matric scholarship",
  ]) {
    await btn(name);
    await btn("Official sources");
    assert.match(
      await p.locator("#work a").first().getAttribute("href"),
      /^https:/,
    );
  }
  await p.setViewportSize({ width: 375, height: 812 });
  for (const t of ["Journey", "Compare", "What if?", "Official sources"]) {
    await btn(t);
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      t,
    );
  }
  await btn("Post-matric scholarship");
  await btn("Documents");
  await p.locator("#work select").selectOption("yes");
  await p.getByText(/Potentially eligible/).waitFor();
  await p.getByText("Aadhaar", { exact: true }).click();
  await p.getByText("No route fits").waitFor();
  await btn("Use sample readiness");
  const file = p.locator("input[type=file]");
  await file.setInputFiles({
    name: "example.txt",
    mimeType: "text/plain",
    buffer: Buffer.from(
      "Income Certificate Name: Test Income 2400 Expiry 02/01/2024",
    ),
  });
  await p.getByText(/Possible expiry/).waitFor();
  if (!process.argv[2]) {
    const image = await p.evaluate(() => {
      let c = document.createElement("canvas");
      c.width = 1100;
      c.height = 310;
      let g = c.getContext("2d");
      g.fillStyle = "white";
      g.fillRect(0, 0, c.width, c.height);
      g.fillStyle = "black";
      g.font = "44px Arial";
      [
        "INCOME CERTIFICATE",
        "Name: Example",
        "Income 40000",
        "Expiry 02/01/2024",
      ].forEach((s, i) => g.fillText(s, 50, 60 + 60 * i));
      return c.toDataURL().split(",")[1];
    });
    await file.setInputFiles({
      name: "demo.png",
      mimeType: "image/png",
      buffer: Buffer.from(image, "base64"),
    });
    await p.waitForTimeout(4000);
    console.log(await p.locator("#work [role=status]").last().innerText());
    await p
      .getByText(/Income certificate · Matches/)
      .waitFor({ timeout: 12000 });
  }
  await btn("Service analytics");
  await p.getByLabel("Filter service").selectOption("1");
  await btn("Journey");
  const download = p.waitForEvent("download");
  await btn("Download offline plan ↓");
  await download;
  await p.getByLabel("Guidance language").selectOption("2");
  await p.getByText("ప్రయాణం", { exact: true }).waitFor();
  await p.getByLabel("Guidance language").selectOption("1");
  await p.getByText("यात्रा", { exact: true }).waitFor();
  await p.getByLabel("Guidance language").selectOption("0");
  await p.getByText("Large print & guide").click();
  await p.getByText("Low data").click();

  await btn("Custom route ↗");
  await p.locator(".apply").click();
  await p.locator(".yes").waitFor();
  assert.deepEqual(errors, []);
  console.log("Browser checks passed");
} finally {
  await b.close();
}
