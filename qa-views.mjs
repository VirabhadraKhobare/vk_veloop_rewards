export default async function run(page, ui) {
  const out = {};
  const sizes = [
    ["desktop", 1440, 900],
    ["laptop", 1024, 768],
    ["tablet", 768, 1024],
    ["mobile", 390, 844],
    ["small", 360, 740],
  ];
  await page.goto("http://localhost:5173");
  await page.waitForLoadState("networkidle");
  const hasEmail = await page.locator("input[name=email]").count();
  if (hasEmail) {
    await page.fill("input[name=email]", "admin@veloop.com");
    await page.fill("input[name=password]", "Adminviru@123");
    await page.getByRole("button", { name: "Sign in" }).click();
    await page.waitForTimeout(1500);
  }
  // pass captcha if present
  if (await page.locator(".cap-tile").count()) {
    const CATS = {
      animals: ["🐶", "🐱", "🦊", "🐼", "🦁", "🐸", "🐵", "🐰", "🐻", "🐯"],
      fruits: ["🍎", "🍌", "🍇", "🍓", "🍑", "🍍", "🥝", "🍉", "🍒", "🥑"],
      vehicles: ["🚗", "🚕", "🚌", "🏎️", "🚓", "🚑", "🚒", "🚚", "🏍️", "✈️"],
      "plants & nature": [
        "🌳",
        "🌻",
        "🌵",
        "🌴",
        "🍁",
        "🌸",
        "🌊",
        "⛰️",
        "🌈",
        "🍀",
      ],
    };
    for (let s = 0; s < 3; s++) {
      const prompt = await page.evaluate(
        () => document.querySelector(".cap-prompt")?.innerText || "",
      );
      const tiles = await page.evaluate(() =>
        [...document.querySelectorAll(".cap-tile")].map((el, i) => ({
          i,
          e: el.innerText,
        })),
      );
      let isAns;
      if (/Select every (.+)/.test(prompt)) {
        const e = prompt.match(/Select every (.+)/)[1].trim();
        isAns = (x) => x.e === e;
      } else if (/Select all (.+)/.test(prompt)) {
        const set = CATS[prompt.match(/Select all (.+)/)[1].trim()];
        isAns = (x) => set && set.includes(x.e);
      } else {
        const c = {};
        tiles.forEach((x) => (c[x.e] = (c[x.e] || 0) + 1));
        const r = Object.entries(c).sort((a, b) => a[1] - b[1])[0][0];
        isAns = (x) => x.e === r;
      }
      for (const x of tiles.filter(isAns))
        await page.locator(".cap-tile").nth(x.i).click();
      await page.getByRole("button", { name: "Verify" }).click();
      await page.waitForTimeout(600);
    }
    await page.getByRole("button", { name: "Enter VELOop" }).click();
  }
  await page.waitForSelector(".app-shell", { timeout: 10000 });
  const overflow = () =>
    page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    );
  for (const [name, w, h] of sizes) {
    await page.setViewportSize({ width: w, height: h });
    await page.waitForTimeout(400);
    for (const path of [
      "/user-profile",
      "/rewards",
      "/achievements",
      "/referrals",
      "/withdrawals",
    ]) {
      await page.goto("http://localhost:5173" + path);
      await page.waitForTimeout(900);
      const ov = await overflow();
      out[`${name}:${path}`] = ov > 2 ? `H-OVERFLOW ${ov}px` : "ok";
      if (ov > 2)
        await page.screenshot({
          path: `shot-${name}${path.replace(/\//g, "_")}.png`,
        });
    }
    await page.goto("http://localhost:5173/admin");
    await page.waitForTimeout(900);
    const ov = await overflow();
    out[`${name}:/admin`] = ov > 2 ? `H-OVERFLOW ${ov}px` : "ok";
    await page.screenshot({ path: `shot-${name}-admin.png` });
  }
  return out;
}
