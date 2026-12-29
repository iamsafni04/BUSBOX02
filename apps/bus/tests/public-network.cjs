// Read-only smoke test for the public network and operator sign-in on port 3005.
const {chromium}=require("playwright-core");
const assert=require("node:assert/strict");
(async()=>{
  const browser=await chromium.launch({channel:"chrome"});
  try {
    for (const width of [1440,390]) {
      const page=await browser.newPage({baseURL:"http://localhost:3005",viewport:{width,height:900}});
      const errors=[];
      page.on("response",r=>{if(r.url().includes(".supabase.co/")) console.log(r.request().method(),new URL(r.url()).pathname,r.status());});
      page.on("pageerror",e=>errors.push(e.message));
      page.setDefaultTimeout(15000);
      await page.goto("/login?mode=demo",{waitUntil:"domcontentloaded"});
      await page.getByText("Supabase - Active operators only").waitFor();
      await page.locator('a[href="/network"]').click();
      await page.waitForFunction(()=>document.querySelectorAll(".metrics h1").length===4 &&
        Array.from(document.querySelectorAll(".metrics h1")).every(el=>/^[0-9]+$/.test(el.textContent)));
      const counts=await page.locator(".metrics h1").allTextContents();
      let total=0;
      for(const dir of ["Matara","Maharagama"]) {
        await page.getByLabel("Direction").selectOption(dir);
        for(const d of ["Tue-Thu","Fri-Sat","Sun-Mon"]){
          await page.getByLabel("Service days").selectOption(d);
          total+=await page.locator("tbody tr").count();
        }
      }
      assert.equal(total,200);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
      await page.goto("/assignments",{waitUntil:"domcontentloaded"});
      await page.waitForURL("**/login");
      assert.deepEqual(errors,[]);
      console.log(width,"Live counts",counts,"archive rows",total,"login gate passed");
      await page.close();
    }
  } finally {await browser.close();}
})().catch(e=>{console.error(e.message);process.exitCode=1;});
