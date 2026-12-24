import asyncio
from urllib.parse import quote
from random import randint
from camoufox.async_api import AsyncCamoufox

async def parse_ozon(query: str) -> list[dict]:
    if not query or not query.strip():
        return []

    url = f"https://ozon.ru/search/?text={quote(query.strip())}&from_global=true"

    async with AsyncCamoufox(headless="virtual", os='linux') as browser:
        page = await browser.new_page()
        await page.goto(url, wait_until="domcontentloaded")
        
        await asyncio.sleep(randint(1, 5))
        await page.mouse.wheel(0, 2000)
        await asyncio.sleep(2)

        items = await page.evaluate("""() => {
            const list = [];
            for (const link of document.querySelectorAll('a[href*="/product/"]')) {
                const title = link.textContent.trim();
                const card = link.closest('div[data-index]') || link.parentElement?.parentElement?.parentElement;
                const priceMatch = card?.innerText.match(/\\d[\\d\\s]*₽/);
                
                if (title.length > 10 && priceMatch && !list.some(x => x.title === title)) {
                    const cleanHref = link.href.split('?')[0].replace(/\\/$/, '');
                    const skuMatch = cleanHref.match(/-(\\d+)$/);
                    const sku = skuMatch ? skuMatch[1] : "Нет артикула";

                    const imgs = Array.from(card.querySelectorAll('img'));
                    const productImg = imgs.find(img => img.src && img.src.includes('ozone.ru') && !img.src.includes('c50')) || imgs[0];
                    const imageUrl = productImg ? (productImg.src || productImg.getAttribute('data-src')) : "";

                    list.push({ 
                        title: title, 
                        price: priceMatch[0].replace(/\\u2009/g, ' '), 
                        sku: sku, 
                        image: imageUrl,
                        url: cleanHref
                    });
                }
                if (list.length >= 20) break;
            }
            return list;
        }""")

    return items
