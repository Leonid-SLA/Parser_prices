import asyncio
import re
from decimal import Decimal
from random import randint
from urllib.parse import quote

from camoufox.async_api import AsyncCamoufox


import os

PROFILE_DIR = os.path.join(os.getcwd(), "camoufox_profile")

async def parse_ozon(query: str) -> list[dict]:
    if not query or not query.strip():
        return []

    domain = "https://" + "www.ozon.ru"
    search_url = f"{domain}/search/?text={quote(query.strip())}&from_global=true"

    async with AsyncCamoufox(
        headless="virtual",
        os="linux",
        persistent_context=True,
        user_data_dir=PROFILE_DIR,
        humanize=True,
    ) as context:
        page = context.pages[0] if context.pages else await context.new_page()
        await page.set_viewport_size({"width": 1440, "height": 900})

        # 1. Сначала заходим на главную для получения чистых антибот-кук
        await page.goto(domain, wait_until="domcontentloaded", timeout=30000)

        for attempt in range(5):
            title = await page.title()
            if "antibot" not in title.lower() and "no connection" not in title.lower() and "доступ ограничен" not in title.lower():
                break
            print(f"[Парсер] Проходим проверку на главной ({attempt + 1}/5) | Title: {title}")
            # Если появилась кнопка обновления на заглушке — пробуем нажать
            refresh_btn = await page.query_selector("button")
            if refresh_btn and "no connection" in title.lower():
                await refresh_btn.click()
            await page.mouse.move(randint(200, 900), randint(200, 600))
            await asyncio.sleep(3)

        # 2. Переходим на страницу поиска
        await page.goto(search_url, wait_until="domcontentloaded", timeout=30000)

        try:
            await page.wait_for_selector('a[href*="/product/"]', timeout=15000)
        except Exception:
            print(f"[Парсер поиска] Карточки не загрузились. Итоговый title: {await page.title()}")
            return []

        await asyncio.sleep(randint(1, 2))
        await page.mouse.wheel(0, 1500)
        await asyncio.sleep(1.5)

        items = await page.evaluate("""() => {
            const list = [];
            for (const link of document.querySelectorAll('a[href*="/product/"]')) {
                const title = link.textContent.trim();
                const card = link.closest('div[data-index]') || link.parentElement?.parentElement?.parentElement;
                const priceMatch = card?.innerText.match(/\\d[\\d\\s\\u2009]*₽/);
                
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

        print(f"[Парсер поиска] Найдено товаров: {len(items)}")
        return items


import json

async def parse_prices_by_skus(skus: list[str]) -> dict[str, Decimal]:
    if not skus:
        return {}

    updated_prices: dict[str, Decimal] = {}
    domain = "https://" + "www.ozon.ru"
    product_base = domain + "/product/"

    async with AsyncCamoufox(
        headless="virtual",
        os="linux",
        persistent_context=True,
        user_data_dir=PROFILE_DIR,
        humanize=True,
    ) as context:
        page = context.pages[0] if context.pages else await context.new_page()
        await page.set_viewport_size({"width": 1440, "height": 900})

        for idx, raw_sku in enumerate(skus, start=1):
            sku = str(raw_sku).strip()
            url = f"{product_base}{sku}/"

            try:
                await page.goto(url, wait_until="domcontentloaded", timeout=25000)

                # Если на первом запросе вылезла проверка антибота — ждём её прохождения
                title = await page.title()
                if "antibot" in title.lower() or "no connection" in title.lower():
                    print(f"[Обновление цен] Антибот на SKU {sku}, ждём...")
                    await page.mouse.move(randint(200, 800), randint(200, 600))
                    await asyncio.sleep(5)

                try:
                    await page.wait_for_selector("text=₽", timeout=8000)
                except Exception:
                    pass

                await asyncio.sleep(randint(1, 2))

                data = await page.evaluate("""() => {
                    // 1. Приоритет: главный блок цены на карточке товара Ozon
                    const priceWidget = document.querySelector('[data-widget="webPrice"]');
                    if (priceWidget) {
                        const rawPrices = [];
                        for (const el of priceWidget.querySelectorAll('span')) {
                            if (el.children.length > 0) continue;
                            const txt = el.innerText ? el.innerText.trim() : '';
                            if (!/^\\d[\\d\\s\\u2009]*₽$/.test(txt)) continue;

                            // Пропускаем старую зачёркнутую цену
                            const style = window.getComputedStyle(el);
                            if (style.textDecorationLine.includes('line-through')) continue;

                            const val = parseInt(txt.replace(/\\D/g, ''), 10);
                            if (val > 0) {
                                rawPrices.push({ text: txt, val: val });
                            }
                        }
                        if (rawPrices.length > 0) {
                            // Берём актуальную минимальную цену в виджете (она же отображается в поиске)
                            rawPrices.sort((a, b) => a.val - b.val);
                            return { price: rawPrices[0].text, source: 'webPrice' };
                        }
                    }

                    // 2. Запасной вариант: микроразметка schema.org
                    const scripts = document.querySelectorAll('script[type="application/ld+json"]');
                    for (const s of scripts) {
                        try {
                            const parsed = JSON.parse(s.textContent);
                            const offers = parsed.offers || (parsed['@graph'] && parsed['@graph'].find(x => x.offers)?.offers);
                            if (offers) {
                                const price = Array.isArray(offers) ? offers[0]?.price : offers.price;
                                if (price) {
                                    return { price: String(price), source: 'ld+json' };
                                }
                            }
                        } catch (e) {}
                    }

                    return null;
                }""")

                if data and data.get("price"):
                    digits = re.sub(r"\D", "", str(data["price"]).split(".")[0])
                    if digits:
                        updated_prices[sku] = Decimal(digits)
                        print(f"[Обновление {idx}/{len(skus)}] SKU {sku}: {digits} ₽ ({data['source']})")
                else:
                    print(f"[Обновление {idx}/{len(skus)}] Не удалось получить цену для SKU {sku} (title: {await page.title()})")

                # Небольшая пауза между товарами, чтобы не триггерить бан по IP
                await asyncio.sleep(randint(2, 4))

            except Exception as e:
                print(f"[Обновление {idx}/{len(skus)}] Ошибка на SKU {sku}: {e}")

    return updated_prices
