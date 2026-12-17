const { chromium } = require("@playwright/test"); const path = require("path");
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 844 } });
 await p.goto(process.env.SUMV_URL); await p.setInputFiles("#file", path.join(__dirname, "fixtures", "plan-inner-walls.png"));
 await p.evaluate(() => document.getElementById("ok-plan").click()); await p.locator("#chk16").check({ force: true }); await p.locator("#chk12").check({ force: true }); await p.locator("#chkCommon").check({ force: true });
 console.log(await p.evaluate(() => [...document.querySelectorAll("#chakra path")].map(e => (e.getAttribute("fill")||"NONE") + " | " + (e.getAttribute("d")||"").slice(0,60)).filter(x=>!x.startsWith("none")).join("\n")));
 await b.close(); })();
