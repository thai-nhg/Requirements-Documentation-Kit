// Records the frames of assets/demo-panel.gif: the reader on the documents that assets/demo.gif ends with.
// 1. From the repo root: node bin/view.js assets/demo/panel/ShopLite --no-open --port 1212
// 2. Run this function with Playwright (for example the Playwright MCP run_code tool, filename
//    assets/demo/record-panel.js). It writes .frames/panel/f00001.png ... at about 11 frames a second.
// 3. Encode with the ffmpeg in the VHS image:
//    docker run --rm --entrypoint sh -v "$PWD:/vhs" rdk-vhs -c "ffmpeg -y -framerate 11.2 -i .frames/panel/f%05d.png -vf 'tpad=stop_mode=clone:stop_duration=2,split[a][b];[a]palettegen=stats_mode=diff[p];[b][p]paletteuse=dither=none:diff_mode=rectangle' assets/demo-panel.gif"
async (page) => {
  const dir = '.frames/panel';
  await page.setViewportSize({ width: 1400, height: 900 }); // same size as demo.tape
  await page.goto('http://localhost:1212/');
  await page.evaluate(() => localStorage.setItem('rdk-theme', 'dark'));
  await page.goto('http://localhost:1212/#/ShopLite/00-Project-State.md');
  await page.reload();
  await page.waitForSelector('#content h1');
  // screenshots do not draw the OS cursor, so draw one
  await page.addStyleTag({ content: '#fake-cursor{position:fixed;z-index:99;width:18px;height:18px;margin:-2px 0 0 -2px;pointer-events:none;background:url("data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 18 18%22><path d=%22M2 1l12 7-5 1 3 6-2 1-3-6-4 4z%22 fill=%22white%22 stroke=%22black%22/></svg>") no-repeat}' });
  await page.evaluate(() => { const c = document.createElement('div'); c.id = 'fake-cursor'; c.style.left = '700px'; c.style.top = '450px'; document.body.appendChild(c); addEventListener('mousemove', e => { c.style.left = e.clientX + 'px'; c.style.top = e.clientY + 'px'; }, true); });
  await page.mouse.move(700, 450);

  let rec = true, n = 0;
  const loop = (async () => { while (rec) { const t = Date.now(); await page.screenshot({ path: `${dir}/f${String(++n).padStart(5, '0')}.png` }); await new Promise(r => setTimeout(r, Math.max(0, 80 - (Date.now() - t)))); } })();
  const wait = ms => page.waitForTimeout(ms);
  const moveTo = async (loc) => { const b = await loc.boundingBox(); await page.mouse.move(b.x + Math.min(b.width / 2, 40), b.y + b.height / 2, { steps: 15 }); };
  const go = async (loc) => { await moveTo(loc); await wait(250); await loc.click(); };

  await wait(2200);
  await go(page.locator('#toc a', { hasText: '1.3 Source Register' })); await wait(3000); // the table the terminal showed
  await go(page.locator('#toc a', { hasText: '3. Current Position' })); await wait(2500);
  await go(page.locator('#nav a', { hasText: 'BRD' }).first()); await wait(1500);
  await go(page.locator('#toc a', { hasText: '2.3 Business Objectives' })); await wait(2500);
  await go(page.locator('#toc a', { hasText: '6.2 Stakeholder' })); await wait(1200);
  await moveTo(page.locator('#content a.ref', { hasText: 'BG-ORD-001' }).last()); await wait(2500); // ID preview
  await page.mouse.move(1000, 700, { steps: 8 }); await wait(400);
  await page.keyboard.press('Control+k'); await wait(500);
  await page.keyboard.type('customer accounts', { delay: 90 }); await wait(1500);
  await go(page.locator('#search-results li', { hasText: 'Open Questions' }).first()); await wait(4000); // the terminal's next step

  rec = false; await loop;
  return { frames: n, url: page.url() };
}
