import asyncio
import re
from decimal import Decimal
from random import randint
from urllib.parse import quote

from camoufox.async_api import AsyncCamoufox


async def parse_ozon(query: str) -> list[dict]:
    if not query or not query.strip():
        return []

    url = f"https://ozon.ru/search/?text={quote(query.strip())}&from_global=true"

    async with AsyncCamoufox(headless="virtual", os="linux") as browser:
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


async def parse_prices_by_skus(skus: list[str]) -> dict[str, Decimal]:
    if not skus:
        return {}

    updated_prices: dict[str, Decimal] = {}

    async with AsyncCamoufox(headless="virtual", os="linux") as browser:
        page = await browser.new_page()

        for raw_sku in skus:
            sku = str(raw_sku).strip()
            # Переходим сразу на прямую страницу товара по артикулу
            url = f"https://ozon.ru/{sku}/"
            try:
                await page.goto(url, wait_until="domcontentloaded", timeout=20000)
                await asyncio.sleep(randint(2, 4))

                # Ищем блок с ценой непосредственно на странице карточки товара
                price_text = await page.evaluate("""() => {
                    // Ozon кладёт актуальную цену (с Ozon Картой или обычную) в виджет webPrice
                    const priceWidget = document.querySelector('[data-widget="webPrice"]');
                    if (priceWidget) {
                        const match = priceWidget.innerText.match(/\\d[\\d\\s\\u2009]*₽/);
                        if (match) return match[0];
                    }
                    // Запасной вариант — поиск первой крупной цены в верхней части страницы
                    const spans = Array.from(document.querySelectorAll('span'));
                    for (const span of spans) {
                        const txt = span.innerText.trim();
                        if (/^\\d[\\d\\s\\u2009]*₽$/.test(txt)) {
                            return txt;
                        }
                    }
                    return null;
                }""")

                if price_text:
                    digits = re.sub(r"\D", "", price_text)
                    if digits:
                        updated_prices[sku] = Decimal(digits)
                else:
                    print(f"[Парсер] Не найдена цена для SKU {sku}, текущий URL: {page.url}")

            except Exception as e:
                print(f"[Парсер] Ошибка при загрузке SKU {sku}: {e}")

    return updated_prices
