// Check the running developer portal without changing anyone's records.
const {chromium}=require("playwright-core");
const assert=require("node:assert/strict");
(async()=>{
 const browser=await chromium.launch({channel:"chrome"});
 try{
   const page=await browser.newPage({baseURL:"http://localhost:3005"});
   page.setDefaultTimeout(12000);
   const external=[];
   page.on("request",r=>{if(r.url().includes(".supabase.co"))external.push(r.method());});
   await page.goto("/login?backend=local");
   await page.getByText("Switch to team Supabase").click();
   await page.getByText("Supabase - Active operators only").waitFor();
   await page.fill("input[type=email]","colombo@busbox.lk");
   await page.fill("input[type=password]","practice");
   await page.click("form button.primary");
   await page.getByText(/Use your personal Supabase password/).waitFor();
   await page.getByText("Switch to local practice").click();
   await page.getByText("Do not use a real password.").waitFor();
   await page.fill("input[type=email]","colombo@example.test");
   await page.fill("input[type=password]","practice");
   await page.click("form button.primary");
   await page.waitForURL("**/dashboard");
   await page.goto("/conductors");
   await page.getByText("+ Add New Conductor").click();
   await page.locator("[name=first]").waitFor();
   await page.getByText("Register from profile").click();
   await page.locator("[name=email]").waitFor();
   await page.goto("/assignments/new");
   await page.locator("select[name=conductor]").waitFor();
   assert.ok(await page.locator("select[name=conductor] option").count()>1);
   assert.deepEqual(external,[]);
   console.log("PASS localhost:3005 login, roster, both forms, assignment list, no Supabase requests");
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
