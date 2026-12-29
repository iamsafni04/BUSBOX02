// Verify connected routes in Chrome without sending requests to the team project.
const { chromium } = require("playwright-core");
const path = require("node:path");
const assert = require("node:assert/strict");

async function test() {
  const root = path.resolve(__dirname, "..");
  const { build, preview } = await import("vite");
  process.env.VITE_BUS_MODE = "live";
  process.env.VITE_SUPABASE_URL = "https://test.supabase.co";
  process.env.VITE_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_mock";
  const config = {root, build:{outDir:"node_modules/.bus-test"}, logLevel:"error"};
  await build(config);
  const server = await preview({...config, preview:{host:"127.0.0.1",port:0}});
  let browser;
  try {
    browser = await chromium.launch({channel:"chrome"});
    for (const width of [1440,390]) {
    const page = await browser.newPage({baseURL:server.resolvedUrls.local[0],viewport:{width,height:850}});
    page.setDefaultTimeout(5000);
    let admin=false;
    const tables = {buses:[], routes:[], route_stops:[], bus_timetable_entries:[]};
    let active = false;
    await page.route("https://test.supabase.co/**", async route => {
      const req = route.request();
      const url = new URL(req.url());
      const name = url.pathname.split("/").pop();
      if (name === "token") return route.fulfill({json:{access_token:"mock",expires_in:3600,user:{id:"owner"}}});
      assert.equal(req.headers().authorization,"Bearer mock");
      if (name === "profiles") return route.fulfill({json:active ? [{id:"owner",role:admin?"ADMIN":"BUS_OPERATOR"}] : []});
      if (name === "bus_operators") return route.fulfill({json:[{company_name:"Operator",approval_status:"APPROVED"}]});
      if (name === "logout") return route.fulfill({status:204});
      if(name==="bus_operations")return route.fulfill({json:{incoming:[],targets:{},destinations:[],fleet:[],trips:[],conductors:[],depot:"Test"}});
      if(name==="bus_review_batch"){
        const ids=req.postDataJSON().p_ids;
        if(ids.length)assert.deepEqual(ids,["bt"]);
        return route.fulfill({json:ids.length?[]:[{uid:"bt",code:"BT",depot:"Batticaloa",login:"batticaloa@busbox.lk"}]});
      }
      if(name==="bus_fleet_directory")return route.fulfill({json:{depots:[{id:"owner",name:"Test"}],vehicles:tables.buses}});
      if(name==="bus_save_vehicle"){
        const b=req.postDataJSON();
        if(b.p_bus)tables.buses[0].parcel_capacity=b.p_capacity;
        else if(tables.buses.length)return route.fulfill({status:409,json:{}});
        else tables.buses.push({id:"1",editable:true,operator_id:b.p_depot,plate_number:b.p_plate,parcel_capacity:b.p_capacity});
        return route.fulfill({json:"1"});
      }
      const rows = tables[name];
      if (req.method() === "POST" && name === "buses" && rows.length)
        return route.fulfill({status:409,json:{}});
      if (req.method() === "POST") rows.push({id:"1",...req.postDataJSON()});
      if (req.method() === "PATCH") Object.assign(rows[0],req.postDataJSON());
      return route.fulfill({json:rows});
    });
    const submit = () => page.click("form button.primary");
    await page.goto("/buses");
    await page.fill("input[type=email]","operator@example.org");
    await page.fill("input[type=password]","test");
    await submit();
    await page.getByText("An active Bus Operator profile is required.").waitFor();
    active = true;
    await submit();
    await page.click('a[href="/buses/register"]');
    await page.fill("input[name=name]","TEST-1234");
    await page.fill("input[name=slots]","0");
    await submit();
    assert.equal(tables.buses.length,0);
    await page.fill("input[name=slots]","10");
    await submit();
    await page.getByText("Edit capacity").click();
    await page.fill("input[name=slots]","12");
    await submit();
    await page.getByText("12 parcels").waitFor();
    await page.reload();
    await page.getByText("12 parcels").waitFor();
    assert.equal(tables.buses[0].operator_id,"owner");
    await page.goto("/buses/register");
    await page.fill("input[name=name]","TEST-1234");
    await page.fill("input[name=slots]","12");
    await submit();
    await page.getByRole("alert").filter({hasText:"already exists"}).waitFor();
    await page.goto("/routes");
    await page.fill("input[name=name]","Test route");
    await submit();
    await page.getByText("Test route").click();
    await page.fill("input[name=name]","Test stop");
    await submit();
    await page.getByText("1. Test stop").waitFor();
    await page.goto("/schedules?id=1");
    await page.getByText("No verified timetable entries.").waitFor();
    tables.bus_timetable_entries.push({route_number:"EX-1",service_day:1,departure_local:"23:00",arrival_local:"02:00",arrival_day_offset:1,valid_from:"2026-12-01"});
    await page.reload();
    await page.getByText(/next day/).waitFor();
    if(width===390) await page.click('[aria-label="Menu"]');
    await page.click('[aria-label="Sign out"]');
    await page.goto("/buses");
    await page.waitForURL("**/login");
    admin=true;
    await page.fill("input[type=email]","admin@example.org");
    await page.fill("input[type=password]","test");
    await submit();
    await page.getByText("Review depots").click();
    await page.getByText("Select all",{exact:true}).click();
    page.once("dialog",d=>d.accept());
    await page.getByText("Approve and link (1)").click();
    await page.getByText("1 linked. 0 awaiting review.").waitFor();
    await page.close();
    console.log(width,"Connected portal mock checks passed");
    }
  } finally {
    await browser?.close();
    await server.close();
  }
}
test().catch(error => { console.error(error); process.exitCode=1; });
