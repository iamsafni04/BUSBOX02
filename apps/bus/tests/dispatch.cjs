// Exercise both depot accounts in Chrome against actual PostgreSQL functions.
const {start}=require("./local.cjs");
const {chromium}=require("playwright-core");
const assert=require("node:assert/strict");
async function test() {
  const {server,db}=await start(0);
  let browser;
  try {
    browser=await chromium.launch({channel:"chrome"});
    for (const width of [1440,390]) {
      const page=await browser.newPage({baseURL:server.resolvedUrls.local[0],viewport:{width,height:850}});
      page.setDefaultTimeout(5000);
      const go=async p=>{await page.goto(p,{waitUntil:"domcontentloaded"});};
      const see=async s=>page.getByText(s,{exact:true}).first().waitFor();
      const click=async s=>page.getByText(s,{exact:true}).first().click();
      const login=async city=>{
        await go("/login");
        await page.fill("input[type=email]",city+"@example.test");
        await page.fill("input[type=password]","practice");
        await page.click("form button.primary");
        await page.waitForURL("**/dashboard");
        await go("/buses");
      };
      await login("batticaloa");
      await see("TEST-001");
      await go("/conductors");
      await see("Sample 3 · 000003");
      await click("Assign trip");
      await page.selectOption("select[name=route]",{index:1});
      await page.selectOption("select[name=bus]",{index:1});
      await page.selectOption("select[name=conductor]",{index:1});
      const day=width===390?"02":"01";
      const year=new Date().getFullYear()+1;
      await page.fill("[name=departure]",year+"-03-"+day+"T09:00");
      await page.fill("[name=arrival]",year+"-03-"+day+"T11:00");
      await click("Confirm assignment");
      await see("Trip assigned.");
      await see("SCHEDULED");
      page.once("dialog",d=>d.accept());
      await click("Cancel trip");
      await see("CANCELLED");
      await go("/monitoring");
      await see("Recent signal");
      await see("Open map");
      await go("/breakdown");
      await see("Sample stop · Inspect tyre");
      await go("/maintenance");
      await page.locator("[name=reason]").first().fill("Oil change");
      await click("Send to workshop");
      await see("Oil change");
      await click("Release from workshop");
      await see("Out of workshop");
      await go("/dashboard");
      await see("Batticaloa");
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
      await login("colombo");
      await see("TEST-002");
      await go("/assignments");
      await see("Colombo");
      await see("No matching trips.");
      await page.close();
      console.log(width,"PASS: two depots, assignment, cancellation, GPS, incident, maintenance");
    }
  } finally {await browser?.close();await server.close();await db.close();}
}
test().catch(e=>{console.error(e);process.exitCode=1});
