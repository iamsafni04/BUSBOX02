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
      await see("EP 2345");
      await go("/conductors");
      await see("Sample 3");
      if(width===1440){
        await click("+ Add New Conductor");
        await page.fill("[name=first]","Test");
        await page.fill("[name=last]","Staff");
        await page.fill("[name=email]","new@example.test");
        await page.fill("[name=nic]","000000004567");
        await page.fill("[name=phone]","0000001111");
        const confirmClick=async text=>{page.once("dialog",d=>d.accept());await click(text);};
        await confirmClick("Save Conductor");
        await see("Test Staff");
        await page.fill("input[type=search]","Test Staff");
        await click("Edit");
        await page.fill("[name=name]","Updated Staff");
        await confirmClick("Save changes");
        await see("Updated Staff");
        await page.reload();
        await see("Updated Staff");
        await page.fill("input[type=search]","Updated Staff");
        await confirmClick("Deactivate");
        await see("Activate");
        await confirmClick("Activate");
        await see("Deactivate");
        await click("Assign trip");
        assert.match(await page.locator("select[name=conductor] option:checked").innerText(),/Updated Staff/);
        await go("/conductors");
        console.log("PASS: register, edit, reload, deactivate, reactivate and preselect");
      }
      await page.fill("input[type=search]","Sample 3");
      await click("Assign trip");
      await page.selectOption("select[name=route]",{index:1});
      await page.selectOption("select[name=bus]",{index:1});
      await page.selectOption("select[name=conductor]",{index:1});
      const day=width===390?"02":"01";
      const year=new Date().getFullYear()+1;
      await page.fill("[name=departure]",year+"-03-"+day+"T09:00");
      await page.fill("[name=arrival]",year+"-03-"+day+"T11:00");
      assert.equal(await page.inputValue("[name=destination]"),"Colombo (MK)");
      page.once("dialog",d=>d.accept());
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
      await see("WP 2309");
      await go("/assignments");
      await see("Colombo");
      await see("No matching trips.");
      if(width===390){
        await go("/assignments/new");
        await page.selectOption("select[name=route]",{label:"1 Colombo → Kandy"});
        assert.equal(await page.inputValue("[name=destination]"),"Kandy North (KN)");
        await page.selectOption("select[name=bus]",{index:1});
        await page.selectOption("select[name=conductor]",{index:1});
        await page.fill("[name=departure]",year+"-04-01T09:00");
        await page.fill("[name=arrival]",year+"-04-01T12:30");
        page.on("dialog",d=>d.accept());
        await click("Confirm assignment");
        await click("Depart");
        await see("ON_ROUTE");
        await go("/availability");
        await see("Available now (0)");
        await login("kandy");
        await go("/availability");
        await see("Available now (1)");
        await click("Confirm arrival");
        await see("Available now (2)");
        await page.getByText(/WP 2309/).first().waitFor();
        await login("colombo");
        await go("/availability");
        await see("Available now (0)");
        await go("/network");
        await page.fill("input[type=search]","Kandy");
        await see("KN · Kandy North");
        await see("Kandy · 20000");
        console.log("PASS: Colombo to Kandy handover and postal search");
      }
      await page.close();
      console.log(width,"PASS: two depots, assignment, cancellation, GPS, incident, maintenance");
    }
  } finally {await browser?.close();await server.close();await db.close();}
}
test().catch(e=>{console.error(e);process.exitCode=1});
