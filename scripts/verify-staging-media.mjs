import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { createRequire } from "node:module";

const staging = process.env.SITE_BASE ?? "https://magic.ourown.one";

async function verifyShareMetadata() {
  const queue = await fetch(staging + "/api/ideas/test-queue");
  assert.equal(queue.status, 404);
  for (const [path, title] of [
    ["/", "MAGIC JusTICe Lab | Imagine Better Justice"],
    ["/innovation-labs", "Innovation Labs | MAGIC JusTICe Lab"],
    ["/projects/wpu-living-laboratory", "The WPU Living Laboratory | MAGIC JusTICe Lab"],
  ]) {
    const response = await fetch(staging + path, { headers: { "User-Agent": "Twitterbot/1.0" } });
    assert.equal(response.status, 200);
    const html = await response.text();
    assert.ok(html.includes(`<meta property="og:title" content="${title}"`));
    assert.ok(html.includes(`<link rel="canonical" href="${staging + path}"`));
    const image = path.startsWith("/projects") ? "/project-media/wpu-pickleball.webp" : "/images/hero-magic-lab.webp";
    assert.ok(html.includes(`<meta property="og:image" content="${staging}${image}"`));
    assert.ok(html.includes('<meta name="twitter:card" content="summary_large_image"'));
  }
  const sitemap = await fetch(staging + "/sitemap.xml");
  assert.equal(sitemap.status, 200);
  assert.match(await sitemap.text(), /<loc>[^<]+\/innovation-labs<\/loc>/);
}

const { chromium } = createRequire(import.meta.url)("playwright");

(async () => {
  await verifyShareMetadata();
  await mkdir("artifacts/phase2", { recursive: true });
  const browser = await chromium.launch();
  try {
    for (const viewport of [{width: 1440, height: 1000}, {width: 390, height: 844}]) {
      const page = await browser.newPage({ viewport, isMobile: viewport.width === 390, hasTouch: viewport.width === 390 });
      for (const route of [{name:'home', hash:'/', selector:'.hero-render img', count:1}, {name:'labs', hash:'/innovation-labs', selector:'.lab-image-grid img', count:3}, {name:'labs', hash:'/#/labs', selector:'.lab-image-grid img', count:3}]) {
        await page.goto(staging + route.hash, { waitUntil:'domcontentloaded' });
        const images = page.locator(route.selector);
        await images.first().waitFor({state:'attached'});
        assert.equal(await images.count(), route.count);
        for (const img of await images.all()) {
          await img.scrollIntoViewIfNeeded();
          await img.evaluate(node => node.decode());
          const layout = await img.evaluate(node => {
            const rect = node.getBoundingClientRect();
            return {width:rect.width, height:rect.height, naturalWidth:node.naturalWidth};
          });
          assert.ok(layout.width > 0 && layout.height > 0 && layout.naturalWidth === 1500);
        }
        if (route.name === 'home') {
          assert.match(await page.locator('h1').innerText(), /Imagine Better Justice\.\s+Build It Together\./);
          assert.equal(await page.locator('.ourown-credit + .featured-section .wpu-feature a').getAttribute('href'), '/projects/wpu-living-laboratory');
          const credit = page.locator('.hero + .ourown-credit');
          await credit.waitFor({state:'visible'});
          assert.match(await credit.innerText(), /Computing powered by OurOwn[\s\S]*Metazone Digital/);
          assert.equal(await credit.locator('a').getAttribute('href'), 'https://ourown.one/');
        } else {
          const credit = page.locator('.concept-gallery + .lab-computing');
          await credit.waitFor({state:'visible'});
          assert.match(await credit.innerText(), /OurOwn[\s\S]*Metazone Digital/);
        }
        assert.equal(await page.locator('footer .ourown-footer-credit').getAttribute('href'), 'https://ourown.one/');
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        if (!route.hash.includes("#")) {
          await page.evaluate(() => window.scrollTo(0, 0));
          await page.screenshot({ path: `artifacts/phase2/${viewport.width}-${route.name}.png`, fullPage: true });
        }
        console.log(viewport.width, route.name, route.count, 'decoded and visible');
      }
      await page.goto(staging + "/projects");
      await page.getByRole("heading", { name: "Projects", exact: true }).waitFor();
      if (viewport.width === 390) {
        const menu = page.getByRole("button", { name: "Menu", exact: true });
        await menu.click();
        await page.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: "Innovation Labs" }).waitFor({ state: "visible" });
        await page.getByRole("button", { name: "Close menu" }).click();
      }
      await page.screenshot({ path: `artifacts/phase2/${viewport.width}-projects.png`, fullPage: true });
      await page.locator("main .wpu-image").scrollIntoViewIfNeeded();
      await page.locator("main .wpu-image").evaluate(img => img.decode());
      const projectLink = page.getByRole("link", { name: /View case study.*WPU Living Laboratory/ });
      await projectLink.locator(".project-card-action").waitFor({ state: "visible" });
      if (viewport.width === 1440) {
        await projectLink.focus();
        assert.ok(await projectLink.evaluate(link => link.matches(":focus-visible")));
        await projectLink.press("Enter");
      } else {
        await projectLink.locator("img").tap();
      }
      await page.locator(".wpu-hero img").evaluate(img => img.decode());
      assert.equal(await page.locator(".appeal-steps li").count(), 3);
      await page.getByRole("heading", { name: "AI Governance in Practice: The WPU Living Laboratory" }).waitFor();
      assert.equal(await page.getByRole("link", { name: "World Pickleball Union" }).getAttribute("href"), "https://worldpickleball.world/");
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await page.getByRole("heading", { name: "At a glance" }).waitFor();
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({ path: `artifacts/phase2/${viewport.width}-wpu.png`, fullPage: true });
      await page.getByRole("link", { name: "Explore MAGIC Ideas" }).click();
      await page.getByRole("heading", { name: "MAGIC Ideas", exact: true }).waitFor();
      await page.getByRole("link", { name: "The WPU Living Laboratory" }).waitFor();
      await page.screenshot({ path: `artifacts/phase2/${viewport.width}-ideas.png`, fullPage: true });
      const form = page.getByRole("form", { name: "Practice an idea submission" });
      await form.getByLabel("I have a project underway").check();
      await form.getByLabel("Short title").fill("Fictional example");
      await form.getByLabel("What are you working on, and what would you like to improve?").fill("An example for testing the form.");
      await form.getByLabel("Who would this help?").fill("Example participants");
      await form.getByLabel("What have you tried, and what help do you need?").fill("Example review");
      await form.getByRole("button", { name: "Continue to your details" }).click();
      await form.getByRole("heading", { name: "About you" }).waitFor();
      await form.getByLabel("Full name").fill("Fictional Contributor");
      await form.getByLabel("Email address").fill("contributor@example.org");
      await form.getByRole("button", { name: "Continue to email verification" }).click();
      await page.getByRole("heading", { name: "Verify your email" }).waitFor();
      await page.getByRole("button", { name: "Simulate email verification" }).click();
      await page.getByRole("heading", { name: "Practice submission complete" }).waitFor();
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await page.goto(staging + "/projects");
      assert.equal(await page.getByRole("link", { name: "Explore MAGIC Ideas" }).getAttribute("href"), "/magic-ideas");
      await page.close();
    }
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
