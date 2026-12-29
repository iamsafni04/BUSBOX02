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
   await page.waitForURL("**/login?backend=supabase");
   await page.getByRole("button",{name:"Sign In to Operator Portal"}).waitFor();
   assert.equal(await page.getByText("Supabase - Active operators only").count(),0);
   assert.equal(await page.getByRole("link",{name:"Switch to local practice"}).count(),0);
   await page.fill("input[type=email]","colombo@busbox.lk");
   const password=page.locator('input[name="password"]');
   assert.equal(await password.getAttribute("type"),"password");
   await password.fill("practice");
   await page.getByRole("button",{name:"Show password"}).click();
   assert.equal(await password.getAttribute("type"),"text");
   assert.equal(await password.inputValue(),"practice");
   await page.getByRole("button",{name:"Hide password"}).click();
   assert.equal(await password.getAttribute("type"),"password");
   assert.equal(await password.inputValue(),"practice");
   await page.click("form button.primary");
   await page.getByText(/Use your personal Supabase password/).waitFor();
   await page.goto("/login");
   await page.getByText("Do not use a real password.").waitFor();
   await page.fill("input[type=email]","batticaloa@example.test");
   await page.fill("input[type=password]","practice");
   await page.click("form button.primary");
   await page.waitForURL("**/dashboard");
   const roadMap=page.getByRole("region",{name:"Sri Lanka road map"});
   await roadMap.getByText("Batticaloa depot").waitFor();
   const mapBounds=await roadMap.locator(".leaflet-container").boundingBox();
   assert.ok(mapBounds);
   // Northern, central, eastern and southern reference hubs must fit together on load.
   for(const city of ["Jaffna","Colombo","Batticaloa","Matara"]){
     const pin=roadMap.locator(".busbox-osm-hub-icon").getByText(city,{exact:true});
     await pin.waitFor();
     const bounds=await pin.boundingBox();
     assert.ok(bounds &&
       bounds.y>=mapBounds.y && bounds.y+bounds.height<=mapBounds.y+mapBounds.height &&
       bounds.x>=mapBounds.x && bounds.x+bounds.width<=mapBounds.x+mapBounds.width,city);
   }
   const googleLink=await roadMap.getByRole("link",{name:"Open in Google Maps"}).getAttribute("href");
   assert.equal(new URL(googleLink).searchParams.get("query"),"7.717,81.701");
   await roadMap.getByRole("button",{name:"Show all Sri Lanka"}).click();
   await roadMap.getByText("Jaffna",{exact:true}).waitFor();
   await page.goto("/conductors");
   await page.getByText("+ Add New Conductor").click();
   await page.locator("[name=first]").waitFor();
   await page.getByText("Register from profile").click();
   await page.locator("[name=email]").waitFor();
   await page.goto("/assignments/new");
   await page.locator("select[name=conductor]").waitFor();
   assert.ok(await page.locator("select[name=conductor] option").count()>1);
   await page.getByRole("link",{name:"Sign out"}).click();
   await page.goto("/login?backend=local");
   await page.fill("input[type=email]","admin@busbox.lk");
   await page.fill("input[type=password]","practice");
   await page.click("form button.primary");
   await page.waitForURL("**/buses");
   assert.match(await page.locator("aside footer").innerText(),/Fleet admin/);
   await page.getByRole("heading",{name:"Registered Buses"}).waitFor();
   assert.deepEqual(external,[]);
   console.log("PASS localhost:3005 practice fallback, depot and admin login, map, roster and assignments");
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
