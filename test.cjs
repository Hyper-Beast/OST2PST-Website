// Run after generate.py with dist served over HTTP.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const base = process.argv[2] || 'http://127.0.0.1:8795';

async function test() {
  const browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL});
  try {
    const xml = await (await fetch(base + '/sitemap.xml')).text();
    const paths = [...xml.matchAll(/<loc>https:\/\/ost2pst\.kirin\.work(.*?)<\/loc>/g)].map(m => m[1]);
    assert.equal(paths.length,60);
    assert.equal(new Set(paths).size,60);
    const errors = [];
    const queue = paths.slice();
    async function check() {
      const p = await browser.newPage({reducedMotion:'reduce'});
      p.on('pageerror',e => errors.push(e.message));
      p.on('response',r => {if (r.status()>=400) errors.push(r.url())});
      while (queue.length) {
        const path = queue.shift();
        await p.goto(base+path);
        const meta = await p.evaluate(async () => {
          await document.fonts.ready;
          const lang = document.documentElement.lang;
          const schema = JSON.parse(document.querySelector('script[type="application/ld+json"]').textContent);
          const home = lang === 'en-US' ? '/' : '/' + lang.toLowerCase() + '/';
          const links = [...document.links];
          for (const img of document.querySelectorAll('img[src]')) {
            img.loading = 'eager';
            await img.decode();
            if (img.matches('.shot') && (!img.src.includes(lang+'-') || img.naturalWidth!==1784 || img.naturalHeight!==1061 ||
                !new URL(img.src).searchParams.has('v'))) throw Error('Unexpected wizard screenshot '+img.src);
          }
          if (schema['@type']==='FAQPage') {
            const entries = [...document.querySelectorAll('.faq details')];
            if (entries.length!==8 || schema.mainEntity.length!==entries.length || !schema.mainEntity.every((q,i)=>
              q.name===entries[i].querySelector('summary').textContent &&
              q.acceptedAnswer.text===entries[i].querySelector('p').textContent)) throw Error(location.href);
          }
          const viewer='https://github.com/Hyper-Beast/OpenMailStudio';
          const readme=lang==='en-US'?viewer:viewer+'/blob/main/docs/i18n/README.'+lang+'.md';
          const route=location.pathname.slice(home.length);
          const donations = document.querySelector('.donations');
          const providers = [...document.querySelectorAll('.donation-links a')];
          const targets = ['https://paypal.me/KirinH93','https://ko-fi.com/hyperbeast'];
          if (!donations?.querySelector('span')?.textContent.includes('OpenMailStudio') ||
              providers.length!==2 || providers.some((a,i)=>a.href!==targets[i] ||
                a.target!=='_blank' || !a.relList.contains('noopener') || !a.relList.contains('noreferrer')))
            throw Error('Donation links '+location.href);
          const promo=document.querySelector('#openmailstudio .promo');
          if (document.querySelector('.maintenance a')?.href!==readme ||
              !document.querySelector('.maintenance strong')?.textContent.includes('OST2PST') ||
              !links.some(a=>a.getAttribute('href')===home+'#openmailstudio') ||
              /mailarchive\s*pro|9nf5ljnfhjbg|-pro\.webp/i.test(document.documentElement.outerHTML))
            throw Error('Maintenance notice '+location.href);
          if (Boolean(promo)!==['','how-to-convert/','without-outlook/','faq/'].includes(route) ||
              (promo && (promo.querySelector('.primary')?.href!==viewer+'/releases/latest' ||
                promo.querySelector('.preview')?.href!==readme ||
                !promo.querySelector('.preview img[src="/assets/message.webp"]'))))
            throw Error('OpenMailStudio recommendation '+location.href);
          const releases='https://github.com/Hyper-Beast/OST2PST/releases';
          const zip=releases+'/download/v1.3.1.0/OST2PST-Windows-x64-v1.3.1.0.zip';
          const downloads=links.filter(a=>a.href.startsWith(releases+'/download/'));
          const expected=['faq/','privacy/'].includes(route)?0:1;
          if (downloads.length!==expected || downloads.some(a=>a.href!==zip) ||
              links.some(a=>a.href===releases) || document.querySelector('.versions'))
            throw Error('Expected only the final portable release on '+location.href);
          if (schema['@type']==='SoftwareApplication') {
            const version = schema.softwareVersion;
            if (!version || !schema.downloadUrl.endsWith('/v'+version+'/OST2PST-Windows-x64-v'+version+'.zip') ||
                !links.some(a=>a.href===schema.downloadUrl)) throw Error('Download '+location.href);
          }
          const stores = links.filter(a=>a.hostname==='apps.microsoft.com');
          return {
            lang, language:schema.inLanguage, url:schema.url,
            h1:document.querySelectorAll('h1').length,
            canonical:document.querySelector('link[rel=canonical]').href,
            alternate:[...document.querySelectorAll('link[hreflang]')].map(a=>new URL(a.href).pathname),
            links:links.filter(a=>a.origin===location.origin).map(a=>a.pathname),
            store:stores.length>0 && stores.every(a=>a.target==='_blank' && a.relList.contains('noopener') &&
              a.relList.contains('noreferrer') && a.search==='?cid=ost2pst_website' &&
              a.pathname==='/detail/9PK80SGX7K82')
          };
        });
        assert.equal(meta.lang,meta.language);
        assert.equal(meta.h1,1);
        assert.equal(meta.url,meta.canonical);
        assert.equal(meta.canonical,'https://ost2pst.kirin.work'+path);
        assert.equal(meta.alternate.length,11);
        assert([...meta.links,...meta.alternate].every(url=>paths.includes(url)));
        assert(meta.store,path);
        for (const width of [1440,1121,768,390,320]) {
          await p.setViewportSize({width,height:850});
          if (await p.evaluate(()=>document.documentElement.scrollWidth > innerWidth+1))
            errors.push(path+' overflow at '+width);
          if (await p.locator('.donation-links a').evaluateAll(links=>links.some(a=>{
            const box=a.getBoundingClientRect();
            return box.left<0 || box.right>innerWidth || box.width<80 || box.height<(innerWidth<=760?44:38);
          }))) errors.push(path+' donation button bounds at '+width);
        }
      }
      await p.close();
    }
    await Promise.all([check(),check(),check()]);
    const p = await browser.newPage({reducedMotion:'reduce'});
    p.setDefaultTimeout(5000);
    await p.context().route('https://apps.microsoft.com/**',r=>r.fulfill({body:'Store'}));
    await p.context().route('https://paypal.me/**',r=>r.fulfill({body:'PayPal'}));
    await p.context().route('https://ko-fi.com/**',r=>r.fulfill({body:'Ko-fi'}));
    await p.goto(base+'/');
    for (const a of await p.locator('a[href^="https://apps.microsoft.com/"], .donation-links a').all()) {
      const [popup] = await Promise.all([p.waitForEvent('popup'),a.click()]);
      await popup.waitForLoadState();
      assert.equal(popup.url(),await a.getAttribute('href'));
      assert.equal(await popup.evaluate(()=>window.opener),null);
      await popup.close();
    }
    for (const path of paths.filter(x=>x==='/' || /^\/\w\w-\w\w\/$/.test(x))) {
      await p.goto(base+path);
      await p.click('.frame');
      await p.click('dialog .next');
      assert.equal(await p.textContent('.counter'),'2 / 2');
      await p.locator('.viewport img').evaluate(async img=>{
        await img.decode();
        if (img.naturalWidth!==1784 || img.naturalHeight!==1061 ||
            !new URL(img.src).searchParams.has('v')) throw Error('Unexpected result screenshot '+img.src);
      });
      await p.click('.viewport img');
      assert(await p.isVisible('.viewport.zoom'));
      await p.keyboard.press('Escape');
      await p.click('.faq details:first-of-type summary');
      assert(await p.isVisible('.faq details[open] p'));
    }
    await p.setViewportSize({width:390,height:844});
    await p.goto(base+'/without-outlook/');
    await p.click('.languages summary');
    await p.click('.languages a[lang="zh-CN"]');
    await p.waitForURL(base+'/zh-cn/without-outlook/');
    await p.click('.hamburger');
    await p.click('nav a[href="/zh-cn/command-line/"]');
    await p.waitForURL(base+'/zh-cn/command-line/');
    // Keep the user's system clipboard untouched.
    await p.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>window.copied=text}}));
    for (const block of await p.locator('.command').all()) {
      await block.locator('button').click();
      assert.equal(await p.evaluate(()=>window.copied),await block.locator('code').textContent());
    }
    assert.deepEqual(errors,[]);
    console.log('60 routes at 5 widths, SEO, images, Store and donation links, galleries, FAQ, menus and CLI copy passed.');
  } finally {
    await browser.close();
  }
}
test().catch(e=>{console.error(e);process.exitCode=1});
