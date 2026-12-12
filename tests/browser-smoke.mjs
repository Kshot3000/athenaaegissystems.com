// Browser-only smoke suite; run in GitHub Actions (not in the static site).
import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { mkdir, readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import assert from "node:assert/strict";
const ORIGIN = "http://127.0.0.1:8874";
const pages = ["index.html","athena.html","aegis.html","experience.html","editions.html","integration.html","legal.html","terminal-preview.html","404.html"];
const failures = [];
const axeScript = createRequire(import.meta.url).resolve("axe-core/axe.min.js");
const server = spawn("python3", ["-m","http.server","8874","--bind","127.0.0.1"], {stdio:"ignore"});
const sleep = ms => new Promise(resolve => setTimeout(resolve,ms));
let browser;
try {
  for (let attempt=0; attempt<30; attempt++) {
    try { const response=await fetch(ORIGIN+"/index.html"); if(response.ok) break; } catch { /* server starting */ }
    await sleep(200);
  }
  await mkdir("qa-screenshots",{recursive:true});
  browser = await chromium.launch({headless:true,channel:"chrome"});
  for (const width of [320,360,390,768,960,1024,1440]) {
    const context = await browser.newContext({
      viewport: {width,height:width>=1024?900:width>=768?1024:844},
      reducedMotion:"reduce", deviceScaleFactor:1
    });
    await context.route(/^https:\/\/fonts\.(googleapis|gstatic)\.com\//,route=>route.abort());
    for(const pathname of pages) {
      const page=await context.newPage();
      const errors=[];
      page.on("pageerror", error => errors.push(error.message));
      try {
        const response = await page.goto(ORIGIN+"/"+pathname,{waitUntil:"load",timeout:18000});
        assert.equal(response.status(),200,pathname+" must load");
        const audit = await page.evaluate(() => {
          const images=[...document.images].filter(img=>img.complete && !img.naturalWidth).map(img=>img.getAttribute("src"));
          return {
            width:innerWidth, scrollWidth:document.documentElement.scrollWidth,
            h1:document.querySelectorAll("h1").length,
            main:document.querySelectorAll("main").length,
            images
          };
        });
        assert.equal(audit.h1,1,pathname+" has one H1");
        assert.equal(audit.main,1,pathname+" has main");
        assert.equal(audit.images.length,0,pathname+" missing images "+audit.images.join(","));
        assert.ok(audit.scrollWidth<=width+5,pathname+" horizontal overflow "+audit.scrollWidth+" vs "+width);
        assert.deepEqual(errors,[],pathname+" uncaught JS");
        if (pathname === "index.html") {
          const scene = page.locator(".gw-hero-art");
          const toggle = page.locator("#athena-view");
          await toggle.waitFor({state:"visible"});
          assert.equal(await scene.getAttribute("data-view"),"portrait");
          assert.equal(await scene.getAttribute("data-frame"),"close");
          const stars=page.locator(".portrait-stars .star-shortcut");
          assert.equal(await stars.count(),6);
          assert.equal(await stars.nth(2).getAttribute("aria-label"),"App preview");
          assert.equal(await stars.nth(2).innerText(),"Preview");
          assert.deepEqual(await stars.evaluateAll(els=>els.map(el=>el.getAttribute("href"))),
            ["./athena.html","./aegis.html","./terminal-preview.html","./editions.html","#pricing","#faq"]);
          for(const star of await stars.all()) {
            const box=await star.boundingBox();
            assert.ok(box && box.width>=44 && box.height>=44 && box.x>=-1 && box.x+box.width<=width+1);
            assert.ok(await star.evaluate(el=>{
              const b=el.getBoundingClientRect();
              return el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));
            }),"star clear of other controls");
          }
          assert.equal(await stars.first().locator(".star-light").evaluate(el=>getComputedStyle(el,"::before").animationName),"none");
          await toggle.click();
          assert.ok(await stars.first().isHidden());
          const sphere = scene.locator(".cosmos");
          await sphere.waitFor({state:"visible"});
          await page.waitForFunction(() => {
            const canvas = document.querySelector(".cosmos");
            return canvas.getContext("2d").getImageData(canvas.width/2,canvas.height/2,1,1).data[3] === 255;
          },null,{timeout:3000});
          assert.equal(await scene.getAttribute("data-view"),"universe");
          const still = await sphere.evaluate(el => el.toDataURL());
          await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
          assert.ok(await sphere.evaluate((el,frame)=>el.toDataURL()===frame,still),"reduced motion is static");
          const orbs = page.locator(".solar-target");
          const dock = page.locator(".solar-open");
          assert.equal(await orbs.count(),6);
          assert.equal(await orbs.nth(2).getAttribute("title"),"App preview");
          await orbs.nth(2).click();
          assert.equal(await dock.evaluate(el=>el.style.getPropertyValue("--shortcut-tint")),"#28e5ff");
          assert.equal(await dock.innerText(),"App preview ↗");
          assert.ok(await dock.evaluate(el=>el === document.activeElement));
          await page.getByRole("button",{name:"Next shortcut"}).click();
          assert.equal(await dock.innerText(),"Editions ↗");
          await dock.press("ArrowLeft");
          assert.equal(await orbs.nth(2).getAttribute("aria-pressed"),"true");
          await dock.press("Escape");
          const icons = page.locator(".solar-strip button");
          assert.equal(await icons.count(),6);
          assert.ok(await dock.isHidden());
          assert.ok(await icons.nth(2).evaluate(el=>el===document.activeElement));
          await icons.nth(2).press("ArrowRight");
          assert.ok(await icons.nth(3).evaluate(el=>el===document.activeElement));
          await icons.nth(3).press("Enter");
          assert.equal(await dock.innerText(),"Editions ↗");
          await page.getByRole("button",{name:"Clear selection"}).click();
          assert.ok(await icons.first().isVisible());
          await toggle.click();
          assert.ok(await icons.first().isHidden());
          assert.ok(await scene.locator(".gw-launch-figure").isVisible());
          const framing = page.locator("#athena-framing");
          assert.equal(await scene.getAttribute("data-frame"),"close");
          assert.equal(await scene.locator(".portrait-live").count(),0);
          if(width===390||width===1440) {
            await page.screenshot({path:"qa-screenshots/portrait-"+width+".png",animations:"disabled"});
          }
          await framing.click();
          assert.equal(await scene.getAttribute("data-frame"),"full");
          await framing.click();
          await toggle.click();
          assert.ok(await sphere.isVisible());
          await toggle.click();
          assert.ok(await stars.first().isVisible());
          await toggle.evaluate(el=>el.blur());
          await page.evaluate(()=>scrollTo(0,0));
          const resources = await page.evaluate(() => performance.getEntriesByType("resource")
            .map(entry => new URL(entry.name).pathname));
          for (const asset of ["sanctuary-stage.webp","athena-launch.webp","constellation-meander.webp"])
            assert.ok(resources.includes("/assets/goddess/source/" + asset), "homepage goddess loads " + asset);
          assert.equal(await page.locator(".gw-hero-art .gw-halo").evaluate(el=>getComputedStyle(el).animationName),"none");
        }
        if((width===390||width===1440)&&["index.html","editions.html","terminal-preview.html","aegis.html"].includes(pathname)){
          await page.screenshot({path:"qa-screenshots/"+pathname.replace(".html","")+"-"+width+".png",animations:"disabled"});
        }
        if(width===390 || width===1440) {
          await page.addScriptTag({path:axeScript});
          const violations=await page.evaluate(async () => {
            const report = await window.axe.run(document, {runOnly:{type:"tag", values:["wcag2a","wcag2aa","wcag21a","wcag21aa"]}});
            return report.violations.map(rule => ({
              rule:rule.id,
              nodes:rule.nodes.map(node=>[node.target.join(" "), node.any.map(check=>check.message).join(" ")]),
            }));
          });
          for(const issue of violations) console.error("Accessibility",pathname,width,issue.rule,JSON.stringify(issue.nodes));
          assert.equal(violations.length,0,pathname+" automated accessibility findings");
        }
        if ((width===390||width===1440)&&["index.html","terminal-preview.html","editions.html"].includes(pathname)){
          const images=page.locator("img[src*='assets/app-20261211/']");
          assert.ok(await images.count()>=3);
          for(const img of await images.all()){
            await img.scrollIntoViewIfNeeded();
            assert.ok(await img.evaluate(async image=>{await image.decode();return image.naturalWidth>0}));
          }
          assert.equal(await page.locator("img[src*='athena-constellation-'],img[src*='-pc-concept'],img[src*='-mobile-concept'],.mode-visual").count(),0);
        }
        if (pathname === "index.html") {
          const action = await page.locator(".orrery-hero-actions a").first().boundingBox();
          assert.ok(action.y + await page.evaluate(()=>scrollY) + action.height <= page.viewportSize().height, "primary action above the fold");
          for (const card of await page.locator("#why .realm-card").all()) {
            const art = await card.locator(".realm-art").boundingBox();
            const copy = await card.locator(".realm-card-content").boundingBox();
            assert.ok(art.y + art.height <= copy.y + 1, "portrait clear of card text");
          }
          if ([390,960,1440].includes(width)) {
            const grid = page.locator("#why .realm-grid");
            await grid.scrollIntoViewIfNeeded();
            for (const img of await grid.locator("img").all()) await img.evaluate(el=>el.decode());
            // A tall screenshot stitched across scroll offsets can duplicate the sticky header.
            await grid.evaluate(el=>el.scrollIntoView({block:"start",behavior:"instant"}));
            await page.screenshot({path:"qa-screenshots/pair-"+width+".png",animations:"disabled"});
          }
        }
        if (pathname === "index.html" && width === 390) {
          await page.locator(".star-shortcut").last().press("Enter");
          await page.waitForURL("**/index.html#faq",{timeout:3000});
          await page.locator("#athena-view").click();
          await page.reload();
          await page.locator(".solar-target").nth(5).click();
          await page.locator(".solar-open").click();
          await page.waitForURL("**/index.html#faq",{timeout:3000});
        }
        console.log("PASS",pathname,width+"px");
      } catch(err) {
        failures.push(pathname+" / "+width+": "+String(err.message).slice(0,400));
        console.log("FAIL",pathname,width+"px",String(err.message).slice(0,300));
        try {await page.screenshot({path:"qa-screenshots/failed-"+pathname.replace(".html","")+"-"+width+".png",animations:"disabled"});}catch{}
      } finally {await page.close();}
    }
    await context.close();
  }
  const context=await browser.newContext({viewport:{width:390,height:844},reducedMotion:"reduce"});
  await context.route(/^https:\/\/fonts\.(googleapis|gstatic)\.com\//,route=>route.abort());
  const page=await context.newPage();
  const interactionErrors=[];
  page.on("pageerror",error=>interactionErrors.push(error.message));
  try{
    await page.goto(ORIGIN+"/terminal-preview.html",{waitUntil:"load"});
    // 2026-12-11: real captures only — no scripted prototype, orbs or fiction.
    assert.equal(await page.locator(".gw-app,.gw-orb,#gw-voice,#gw-look,#gw-form").count(),0);
    assert.ok(await page.locator("img[src*='assets/app-20261211/']").count()>=4);
    for(const img of await page.locator("img[src*='assets/app-20261211/']").all()){
      await img.scrollIntoViewIfNeeded();
      assert.ok(await img.evaluate(async image=>{await image.decode();return image.naturalWidth>0}));
    }
    assert.match(await page.locator("#live-obelisk figcaption").innerText(),/Real current app interface captured in development, before the on-device model loads/);
    assert.match(await page.locator("#app-tools figcaption").innerText(),/6 tools are available in the app today and 55 are planned/);
    assert.match(await page.locator("main").innerText(),/Native app required/);
    assert.ok(!(await page.locator("main").innerText()).includes("tides.md"));
    const trigger = page.locator("#obelisk-windows .capture-link");
    const viewer = page.locator("#capture-viewer");
    await trigger.focus();
    await page.keyboard.press("Enter");
    assert.ok(await viewer.isVisible());
    await viewer.locator("[data-action=zoom]").click();
    assert.ok(await viewer.locator(".viewer-stage").evaluate(el=>el.scrollWidth > el.clientWidth));
    await viewer.locator("[data-action=next]").click();
    assert.match(await viewer.locator("img").getAttribute("src"), /phone-main\.webp/);
    assert.equal(await viewer.locator(".enlarged").count(),0);
    await viewer.locator("img").evaluate(el=>el.decode());
    await page.screenshot({path:"qa-screenshots/viewer-390.png"});
    await page.keyboard.press("ArrowLeft");
    assert.match(await viewer.locator("img").getAttribute("src"), /desktop-main\.webp/);
    await page.keyboard.press("Escape");
    assert.ok(!await viewer.isVisible());
    assert.ok(await trigger.evaluate(el=>el===document.activeElement));
    console.log("PASS real app captures, honest captions, no prototype fiction");
  }catch(err){failures.push("real captures: "+err.message);console.log("FAIL real captures",err.message);}
  try {
    await page.emulateMedia({reducedMotion:"no-preference"});
    await page.goto(ORIGIN+"/index.html",{waitUntil:"load"});
    const portrait=page.locator(".gw-hero-art");
    await page.waitForFunction(()=>document.querySelector(".gw-hero-art").dataset.motion==="running",null,{timeout:4000});
    const glow=()=>page.locator(".portrait-stars .star-light").first()
      .evaluate(el=>getComputedStyle(el,"::before").animationPlayState);
    assert.equal(await glow(),"running");
    await page.locator("#world-motion-toggle").click();
    assert.equal(await glow(),"paused");
    await page.locator("#world-motion-toggle").click();
    assert.equal(await glow(),"running");
    const glAvailable=await page.evaluate(()=>!!document.createElement("canvas").getContext("webgl"));
    if(glAvailable) {
      await portrait.locator(".portrait-live").waitFor({state:"visible",timeout:5000});
      await page.mouse.move(135,194);
      await page.waitForFunction(()=>document.querySelector(".gw-hero-art").hasAttribute("data-animated"),null,{timeout:4000});
      await page.screenshot({path:"qa-screenshots/portrait-live.png"});
    } else assert.ok(await portrait.locator(".gw-launch-figure").isVisible());
    console.log("Portrait WebGL available",glAvailable);
    await page.emulateMedia({reducedMotion:"reduce"});
    await portrait.locator(".gw-launch-figure").waitFor({state:"visible",timeout:3500});
    await page.locator("#athena-view").click();
    assert.ok(await page.locator("#athena-framing").isHidden());
    await page.emulateMedia({reducedMotion:"no-preference"});
    await page.goto(ORIGIN+"/aegis.html",{waitUntil:"load"});
    const shield=page.locator(".guardian-portrait img");
    assert.match(await shield.getAttribute("src"),/aegis-flaming-shield\.webp/);
    assert.ok(await shield.evaluate(async image=>{await image.decode();return image.naturalWidth>0}));
    assert.equal(await page.locator("img[src*='aegis-fire'],img[src*='aegis-cybernetic'],img[src*='spartan-patrol']").count(),0);
    for (const [persona, art] of [["athena","athena-current.webp"],["aegis","aegis-flame.webp"]]) {
      await page.goto(ORIGIN+"/"+persona+".html",{waitUntil:"load"});
      const sky = await page.locator(".site-sky.elemental-scene").evaluate(element =>
        getComputedStyle(element,"::before").backgroundImage);
      assert.ok(sky.includes(art),sky);
    }
    console.log("PASS Aegis shield art and shared persona backgrounds");
  } catch(err){failures.push("scene motion: "+err.message);console.log("FAIL scene motion",err.message);}
  finally{await page.emulateMedia({reducedMotion:"reduce"});}
  try{
    await page.goto(ORIGIN+"/index.html",{waitUntil:"load"});
    await page.locator(".nav-toggle").click();
    assert.equal(await page.locator(".nav-toggle").getAttribute("aria-expanded"),"true");
    await page.keyboard.press("Escape");
    assert.equal(await page.locator(".nav-toggle").getAttribute("aria-expanded"),"false");
    assert.ok(await page.locator(".nav-toggle").evaluate(el=>el===document.activeElement));
    await page.locator(".nav-toggle").click();
    await page.locator(".primary-nav a").last().focus();
    await page.keyboard.press("Tab");
    assert.equal(await page.locator(".nav-toggle").getAttribute("aria-expanded"),"false");
    console.log("PASS mobile navigation toggle/Escape");
  }catch(err){failures.push("mobile navigation: "+err.message);console.log("FAIL mobile navigation",err.message.slice(0,400));}
  try {
    for (const [card, interest, value] of [["desktop","windows","Desktop Edition"],["mobile","android","Android Edition"]]) {
      await page.goto(ORIGIN+"/editions.html#"+card);
      await page.locator("#"+card+" a.button").click();
      await page.waitForURL(url => url.searchParams.get("interest")===interest && url.hash==="#contact");
      await page.locator("#inquiry-form").waitFor({state:"visible"});
      assert.equal(await page.locator("#inquiry-plan").inputValue(),value);
    }
    await page.locator("#inquiry-name").fill("Browser QA");
    await page.locator("#inquiry-email").fill("qa@example.invalid");
    await page.locator("#inquiry-message").fill("Android & Windows + accessibility");
    await page.locator("#inquiry-form button[type=submit]").click();
    const mail=new URL(await page.locator("#inquiry-mailto").getAttribute("href"));
    assert.equal(mail.protocol,"mailto:");
    assert.match(mail.searchParams.get("subject"),/Android edition/);
    assert.match(mail.searchParams.get("body"),/Android & Windows \+ accessibility/);
    assert.ok(!page.url().includes("example.invalid"));
    const draft=page.locator("#inquiry-draft-text");
    await context.grantPermissions(["clipboard-read","clipboard-write"]);
    await page.locator("#inquiry-copy").click();
    await page.getByText("Email copied, including the recipient and subject.").waitFor();
    assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),await draft.inputValue());
    await page.evaluate(()=>Object.defineProperty(navigator,"clipboard",{value:undefined,configurable:true}));
    await page.locator("#inquiry-copy").click();
    assert.ok(await draft.evaluate(el=>el.selectionStart===0 && el.selectionEnd===el.value.length));
    await page.locator("#inquiry-message").fill("Revised draft");
    assert.ok(await page.locator("#inquiry-draft").isHidden());
    assert.equal(await page.locator("#inquiry-mailto").getAttribute("href"),null);
    const faq=page.locator("#faq details").last();
    await faq.locator("summary").click();
    assert.match(await faq.locator("p").innerText(),/signed Windows installer/);
    assert.equal(await page.locator("#pricing a[href*='stripe.com']").count(),0);
    assert.equal(await page.locator("#pricing .purchase-card a").getAttribute("href"),"#contact");
    console.log("PASS both edition inquiries, prepared email, clipboard and manual copy, FAQ and sales-paused pricing (no checkout link)");
  } catch(err) {
    failures.push("visitor access: "+err.message);
    console.log("FAIL visitor access",err.message);
    await page.screenshot({path:"qa-screenshots/failed-inquiry.png",animations:"disabled"});
    const samples=await page.evaluate(async ()=>{
      const target=document.getElementById("inquiry-copy");
      if (!target) return {url:location.href};
      const samples=[];
      for (let i=0;i<3;i++) {
        await new Promise(resolve=>requestAnimationFrame(resolve));
        const bounds=target.getBoundingClientRect();
        samples.push({top:bounds.top,height:bounds.height,width:bounds.width,scrollY,
          pageHeight:document.documentElement.scrollHeight,transform:getComputedStyle(target).transform,
          focus:document.activeElement.id,status:document.getElementById("inquiry-feedback").textContent});
      }
      return samples;
    });
    console.log("Inquiry layout at failure",JSON.stringify(samples));
  }
  try {
    await page.goto(ORIGIN+"/integration.html");
    const block=page.getByRole("region",{name:"Installation commands"});
    await block.focus();
    assert.ok(await block.evaluate(el=>el===document.activeElement));
    await context.grantPermissions(["clipboard-read","clipboard-write"]);
    const copy=page.getByRole("button",{name:"Copy installation commands"});
    await copy.click();
    await page.getByRole("button",{name:"Copied ✓"}).waitFor();
    assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),await block.locator("code").textContent());
    await page.evaluate(()=>Object.defineProperty(navigator,"clipboard",{value:undefined,configurable:true}));
    await page.getByRole("button",{name:"Copy verification commands"}).click();
    assert.equal(await page.evaluate(()=>getSelection().toString()),await page.locator("#code-verify").textContent());
    console.log("PASS keyboard access to commands, clipboard copy and manual selection");
  } catch(err) {failures.push("developer guide: "+err.message);console.log("FAIL developer guide",err.message.slice(0,400));}
  try {
    await page.goto(ORIGIN+"/aegis.html");
    await page.locator("[data-gate-example=safe]").click();
    assert.equal(await page.locator("#gate-verdict").innerText(),"NO PATTERN FLAGGED");
    assert.equal(await page.locator("[data-gate-example=safe]").getAttribute("aria-pressed"),"true");
    await page.getByRole("link",{name:"Request an Aegis pilot"}).click();
    await page.locator("#inquiry-form").waitFor({state:"visible"});
    assert.equal(await page.locator("#inquiry-plan").inputValue(),"Aegis Security");
    await page.goto(ORIGIN+"/experience.html");
    await page.locator("[data-topic=integrations]").click();
    assert.match(await page.locator("#script-body").innerText(),/sales remain paused/);
    await page.locator("[data-topic=trust]").click();
    assert.equal(await page.locator("#script-title").innerText(),"Trust must be earned.");
    console.log("PASS Aegis example and pilot destination, Athena transcripts and pricing");
  } catch(err) {failures.push("persona pages: "+err.message);console.log("FAIL persona pages",err.message);}
  try {
    const offline=await browser.newContext({viewport:{width:360,height:800},javaScriptEnabled:false});
    const plain=await offline.newPage();
    await plain.route(/^https:\/\/fonts\./,route=>route.abort());
    await plain.goto(ORIGIN+"/index.html#contact");
    assert.ok(await plain.locator("#primary-nav a[href='./editions.html']").isVisible());
    assert.ok(await plain.locator("#inquiry-direct a[href^='mailto:']").isVisible());
    assert.ok(await plain.locator("#inquiry-form").isHidden());
    const notFound=await readFile("404.html","utf8");
    await plain.route("**/missing/nested/page",route=>route.fulfill({status:404,contentType:"text/html",body:notFound}));
    const response=await plain.goto(ORIGIN+"/missing/nested/page");
    assert.equal(response.status(),404);
    assert.equal(await plain.locator("header img").evaluate(el=>el.naturalWidth>0),true);
    await plain.getByRole("link",{name:"Return home"}).click();
    assert.equal(new URL(plain.url()).pathname,"/");
    await offline.close();
    console.log("PASS no-JavaScript navigation, direct inquiry and nested 404 recovery");
  } catch(err) {failures.push("static fallback: "+err.message);console.log("FAIL static fallback",err.message.slice(0,400));}
  if(interactionErrors.length) failures.push("browser exceptions: "+interactionErrors.join(", "));
  await context.close();
} finally {
  if(browser)await browser.close();
  server.kill("SIGTERM");
}
if(failures.length){
  console.error("\nBROWSER QA FAILURES ("+failures.length+"): \n"+failures.join("\n"));
  process.exitCode=1;
}
