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
   assert.deepEqual(external,[]);
   console.log("PASS localhost:3005 Batticaloa login, island map, Google Maps link, roster, both forms and assignment list");
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
