import { chromium } from "playwright-core";

const browser = await chromium.launch({ channel: "chrome" });
const button = (page, name) => page.getByRole("button", { name });
let stage = "loading Rally";
try {
  const host = await browser.newPage();
  const phone = await browser.newPage({
    viewport: { width: 390, height: 844 },
  });
  for (const page of [host, phone]) {
    page.setDefaultTimeout(15000);
    page.on("response", (response) => {
      const path = new URL(response.url()).pathname;
      if (["/auth/v1/signup", "/rest/v1/rpc/rally_room"].includes(path))
        console.log(path, response.status());
    });
  }
  await host.goto("https://pinkorris812.github.io/rally/?check=" + Date.now());
  stage = "finding phone controls";
  await button(host, /Join or host|手機加入或主持/).click();
  stage = "creating a room";
  await button(host, /Create room|建立房間/).click();
  await host.waitForURL(/room=[A-F0-9]{8}/);
  try {
    stage = "opening the invitation";
    await phone.goto(host.url());
    // A first-time guest cannot read the room until they join.
    await phone
      .locator("#stage [role=status]")
      .filter({ hasText: /Room unavailable|房間已關閉/ })
      .waitFor();
    stage = "joining from a second browser context";
    await phone.getByLabel(/Your name|名字/).fill("Rally Test");
    await button(phone, /^(Join|加入)$/).click();
    for (const page of [phone, host])
      await page
        .getByText(/Rally Test #\d+/)
        .first()
        .waitFor();
    stage = "closing the test room";
  } finally {
    host.on("dialog", (dialog) => dialog.accept());
    await button(host, /Close room|關閉房間/).click();
    await host.waitForURL((url) => !url.searchParams.has("room"));
  }
} catch {
  console.error("::error::Live check failed while " + stage);
  process.exitCode = 1;
} finally {
  await browser.close();
}
