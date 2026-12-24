const assert=require('node:assert/strict');
const {chromium}=require('playwright');

(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  for(const width of [320,390,768,1440]){
   const page=await browser.newPage({viewport:{width,height:width<800?844:1000},isMobile:width<800,hasTouch:width<800,deviceScaleFactor:1});
   // The browser checks the integration URL and frame size without contacting a third-party map.
   await page.route('https://maps.google.com/**',route=>route.fulfill({contentType:'text/html',body:'<p>Map iframe test fixture</p>'}));
   await page.goto(process.env.TEST_URL||'http://127.0.0.1:3131',{waitUntil:'domcontentloaded',timeout:60000});
   await page.locator('.heroAction').waitFor();
   assert.match(await page.locator('.meta').innerText(),/27–28 FEB 2027/);
   assert.equal(await page.locator('#workshop-details-heading').innerText(),'Workshop details');
   const workshopCopy=await page.locator('#workshop-details').textContent();
   const faqCopy=await page.locator('#faq').textContent();
   const tentative=/still being confirmed|to be confirmed|confirmed separately|pending confirmation|not finalized|does not guarantee a place|does not confirm a place|production-ready product is not guaranteed|aim for a usable AI prototype/i;
   assert.doesNotMatch(workshopCopy,tentative);
   assert.doesNotMatch(faqCopy,tentative);
   assert.match(workshopCopy,/₹25,000.*Applying is free/);
   assert.match(faqCopy,/privacy policy/i);
   assert.equal(await page.locator("#faq a[href=\"/privacy\"]").count(),1);
   assert.equal(await page.locator('#workshop-details .workshopFacts > div').count(),6);
   assert.equal(await page.locator('#faq details').count(),10);
   const apply=page.locator('.heroAction a').first();
   assert.equal((await apply.innerText()).trim(),'Apply to attend');
   assert.equal(await apply.getAttribute('href'),'/register');
   await page.locator('.heroSecondary').click();
   await page.waitForFunction(()=>location.hash==='#early');
   const venue=page.locator('#early');
   assert.match(await venue.innerText(),/27–28 February 2027/);
   assert.match(await venue.innerText(),/NSCI Club, Mumbai/);
   assert.match(await venue.innerText(),/Lala Lajpatrai Marg/);
   const map=venue.locator('iframe');
   assert.equal(await map.getAttribute('loading'),'lazy');
   assert.match(new URL(await map.getAttribute('src')).searchParams.get('q'),/NSCI Club, Mumbai/);
   await venue.getByRole('button',{name:'Enable map interaction'}).click();
   assert.equal(await map.evaluate(el=>getComputedStyle(el).pointerEvents),'auto');
   await venue.getByRole('button',{name:'Disable map interaction'}).click();
   assert.equal(await map.evaluate(el=>getComputedStyle(el).pointerEvents),'none');
   const directions=venue.getByRole('link',{name:'Get directions'});
   assert.match(new URL(await directions.getAttribute('href')).searchParams.get('destination'),/NSCI Club, Mumbai/);
   const boxes=await page.evaluate(()=>({viewport:innerWidth,doc:document.documentElement.scrollWidth,map:document.querySelector('#early iframe').getBoundingClientRect().toJSON(),section:document.querySelector('#early').getBoundingClientRect().toJSON()}));
   assert.ok(boxes.doc<=boxes.viewport+1,JSON.stringify(boxes));
   assert.ok(boxes.map.width>200&&boxes.map.height>=220);
   assert.ok(boxes.map.right<=boxes.viewport+1);
   const layout=await venue.evaluate(el=>({padding:parseFloat(getComputedStyle(el).paddingLeft),copy:el.querySelector('.venueCopy').getBoundingClientRect().toJSON(),map:el.querySelector('.venueMap').getBoundingClientRect().toJSON()}));
   assert.ok(layout.padding>=16, `Venue card needs inner padding: ${JSON.stringify(layout)}`);
   assert.ok(width>800?layout.map.left>=layout.copy.right:layout.map.top>=layout.copy.bottom, `Venue layout incorrect at ${width}px`);
   if(process.env.SCREENSHOTS){await page.locator('#early').screenshot({path:`${process.env.SCREENSHOTS}/venue-${width}.png`}); await page.locator('.hero').screenshot({path:`${process.env.SCREENSHOTS}/hero-${width}.png`});}
   const venueApply=venue.getByRole('link',{name:'Apply to attend the two-day workshop.'});
   assert.equal(await venueApply.getAttribute('href'),'/register');
   assert.ok((await venueApply.boundingBox()).height>=44);
   await venueApply.click();
   await page.waitForURL('**/register',{timeout:60000});
   await page.getByRole('heading',{name:'ATTENDEE APPLICATION'}).waitFor({timeout:60000});
   await page.goBack({waitUntil:'domcontentloaded'});
   await apply.click();
   await page.waitForURL('**/register',{timeout:60000});
   await page.getByRole('heading',{name:'ATTENDEE APPLICATION'}).waitFor({timeout:60000});
   assert.match(await page.locator('.workshopIntro').innerText(),/27–28 February 2027.*NSCI Club, Mumbai/s);
   console.log(`PASS ${width}px: date, original form route, anchor, venue, map controls, directions, no horizontal overflow, form logistics`);
   await page.close();
  }
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
