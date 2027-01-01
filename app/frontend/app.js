let currentItems = [];
let lastSearchQuery = "";
let savedCategories = [];
let allGoodsFromDB = [];
let activeCategory = null;
let activeProductId = null;

// Управление темой (Светлая / Тёмная)
const themeToggleBtn = document.getElementById('themeToggleBtn');
const savedTheme = localStorage.getItem('ozon_parser_theme');

if (savedTheme === 'dark') {
    document.documentElement.setAttribute('data-theme', 'dark');
}

themeToggleBtn.addEventListener('click', () => {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    if (isDark) {
        document.documentElement.removeAttribute('data-theme');
        localStorage.setItem('ozon_parser_theme', 'light');
    } else {
        document.documentElement.setAttribute('data-theme', 'dark');
        localStorage.setItem('ozon_parser_theme', 'dark');
    }
});

// Элементы центрального поиска
const searchForm = document.getElementById('searchForm');
const queryInput = document.getElementById('queryInput');
const clearBtn = document.getElementById('clearBtn');
const submitBtn = document.getElementById('submitBtn');
const loaderBox = document.getElementById('loaderBox');
const productsGrid = document.getElementById('productsGrid');
const controlsBar = document.getElementById('controlsBar');
const countLabel = document.getElementById('countLabel');
const sortSelect = document.getElementById('sortSelect');
const statsBadge = document.getElementById('statsBadge');

// Элементы правого виджета
const rightChecklist = document.getElementById('rightChecklist');
const saveProductsBtn = document.getElementById('saveProductsBtn');

// Элементы левого виджета
const categorySearchInput = document.getElementById('categorySearchInput');
const categoriesList = document.getElementById('categoriesList');
const updatePricesBtn = document.getElementById('updatePricesBtn');
const openDeleteModalBtn = document.getElementById('openDeleteModalBtn');

// Элементы модального окна удаления
const deleteModal = document.getElementById('deleteModal');
const closeModalBtn = document.getElementById('closeModalBtn');
const modalCategoriesList = document.getElementById('modalCategoriesList');
const confirmDeleteBtn = document.getElementById('confirmDeleteBtn');

// Очистка строки поиска
queryInput.addEventListener('input', () => {
    clearBtn.style.display = queryInput.value ? 'block' : 'none';
});

clearBtn.addEventListener('click', () => {
    queryInput.value = '';
    clearBtn.style.display = 'none';
    queryInput.focus();
});

// Реальный поиск товаров через FastAPI и парсер Ozon
searchForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const query = queryInput.value.trim();
    if (!query) return;

    sortSelect.value = 'default';
    lastSearchQuery = query;
    submitBtn.disabled = true;
    loaderBox.style.display = 'block';
    controlsBar.style.display = 'none';
    productsGrid.innerHTML = '';
    statsBadge.textContent = 'Парсинг Ozon...';

    try {
        const response = await fetch('/api/parser/search?q=' + encodeURIComponent(query));
        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.detail || 'Ошибка при получении данных');
        }

        currentItems = data.items || [];

        if (currentItems.length === 0) {
            const emptyDiv = document.createElement('div');
            emptyDiv.className = 'empty-hint';
            emptyDiv.style.gridColumn = '1/-1';
            emptyDiv.textContent = 'По вашему запросу товары не найдены';
            productsGrid.appendChild(emptyDiv);

            renderRightChecklist([]);
            statsBadge.textContent = 'Ничего не найдено';
        } else {
            renderProducts(currentItems);
            renderRightChecklist(currentItems);
            controlsBar.style.display = 'flex';
            countLabel.textContent = currentItems.length;
            statsBadge.textContent = 'Запрос: «' + query + '»';
        }
    } catch (error) {
        const errDiv = document.createElement('div');
        errDiv.className = 'empty-hint';
        errDiv.style.gridColumn = '1/-1';
        errDiv.style.color = 'var(--danger)';
        errDiv.textContent = 'Ошибка: ' + error.message;
        productsGrid.appendChild(errDiv);

        statsBadge.textContent = 'Ошибка поиска';
    } finally {
        submitBtn.disabled = false;
        loaderBox.style.display = 'none';
    }
});

// Сортировка центральных карточек
sortSelect.addEventListener('change', () => {
    const mode = sortSelect.value;
    let sorted = [...currentItems];
    const parsePrice = (str) => parseInt(str.replace(/\D/g, ''), 10) || 0;

    if (mode === 'price_asc') {
        sorted.sort((a, b) => parsePrice(a.price) - parsePrice(b.price));
    } else if (mode === 'price_desc') {
        sorted.sort((a, b) => parsePrice(b.price) - parsePrice(a.price));
    }

    renderProducts(sorted);
});
// Отрисовка центральных карточек
function renderProducts(items) {
    productsGrid.innerHTML = '';
    items.forEach((item, index) => {
        const card = document.createElement('div');
        card.className = 'card';

        const inner = document.createElement('div');

        const imgWrap = document.createElement('div');
        imgWrap.className = 'card-img-wrap';

        const badge = document.createElement('span');
        badge.className = 'rank-badge';
        badge.textContent = '#' + (index + 1);

        const img = document.createElement('img');
        img.src = item.image;
        img.alt = item.title;

        imgWrap.appendChild(badge);
        imgWrap.appendChild(img);

        const priceDiv = document.createElement('div');
        priceDiv.className = 'card-price';
        priceDiv.textContent = item.price;

        const skuDiv = document.createElement('div');
        skuDiv.className = 'card-sku';

        const skuSpan = document.createElement('span');
        skuSpan.textContent = 'Арт: ';
        const skuStrong = document.createElement('strong');
        skuStrong.textContent = item.sku;
        skuSpan.appendChild(skuStrong);

        const copyBtn = document.createElement('button');
        copyBtn.className = 'copy-sku-btn';
        copyBtn.textContent = 'Копировать';
        copyBtn.onclick = () => copySku(item.sku, copyBtn);

        skuDiv.appendChild(skuSpan);
        skuDiv.appendChild(copyBtn);

        const titleLink = document.createElement('a');
        titleLink.href = item.url;
        titleLink.target = '_blank';
        titleLink.className = 'card-title';
        titleLink.title = item.title;
        titleLink.textContent = item.title;

        inner.appendChild(imgWrap);
        inner.appendChild(priceDiv);
        inner.appendChild(skuDiv);
        inner.appendChild(titleLink);

        card.appendChild(inner);
        productsGrid.appendChild(card);
    });
}

// Отрисовка правого виджета с общим флажком "Выбрать всё"
function renderRightChecklist(items) {
    rightChecklist.innerHTML = '';
    if (!items.length) {
        const hint = document.createElement('div');
        hint.className = 'empty-hint';
        hint.textContent = 'Сначала выполните поиск товаров';
        rightChecklist.appendChild(hint);
        saveProductsBtn.disabled = true;
        return;
    }

    saveProductsBtn.disabled = false;

    const selectAllLabel = document.createElement('label');
    selectAllLabel.className = 'check-row';
    selectAllLabel.style.borderBottom = '2px solid var(--border)';
    selectAllLabel.style.fontWeight = '700';

    const selectAllCheckbox = document.createElement('input');
    selectAllCheckbox.type = 'checkbox';
    selectAllCheckbox.id = 'selectAllCheckbox';
    selectAllCheckbox.checked = true;

    const selectAllInfo = document.createElement('div');
    selectAllInfo.className = 'check-row-info';

    const selectAllTitle = document.createElement('span');
    selectAllTitle.className = 'check-row-title';
    selectAllTitle.textContent = 'Выбрать всё';

    selectAllInfo.appendChild(selectAllTitle);
    selectAllLabel.appendChild(selectAllCheckbox);
    selectAllLabel.appendChild(selectAllInfo);
    rightChecklist.appendChild(selectAllLabel);

    items.forEach((item, idx) => {
        const label = document.createElement('label');
        label.className = 'check-row';

        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.className = 'item-checkbox';
        cb.value = idx;
        cb.checked = true;

        const info = document.createElement('div');
        info.className = 'check-row-info';

        const titleSpan = document.createElement('span');
        titleSpan.className = 'check-row-title';
        titleSpan.textContent = item.title;

        const priceSpan = document.createElement('span');
        priceSpan.className = 'check-row-price';
        priceSpan.textContent = item.price;

        info.appendChild(titleSpan);
        info.appendChild(priceSpan);
        label.appendChild(cb);
        label.appendChild(info);
        rightChecklist.appendChild(label);
    });

    const itemCheckboxes = rightChecklist.querySelectorAll('.item-checkbox');

    selectAllCheckbox.addEventListener('change', () => {
        itemCheckboxes.forEach(cb => {
            cb.checked = selectAllCheckbox.checked;
        });
    });

    itemCheckboxes.forEach(cb => {
        cb.addEventListener('change', () => {
            const allChecked = Array.from(itemCheckboxes).every(box => box.checked);
            selectAllCheckbox.checked = allChecked;
        });
    });
}

// Сохранение выбранных товаров в базу данных
saveProductsBtn.addEventListener('click', async () => {
    const checkedBoxes = rightChecklist.querySelectorAll('.item-checkbox:checked');
    if (checkedBoxes.length === 0) return;

    const payload = Array.from(checkedBoxes).map(cb => {
        const idx = parseInt(cb.value, 10);
        const item = currentItems[idx];
        const numericPrice = parseFloat(item.price.replace(/[^\d.,]/g, '').replace(',', '.')) || 0;

        return {
            Product: {
                name: item.title.slice(0, 255),
                sku: String(item.sku),
                articul: String(item.sku),
                category: lastSearchQuery,
                image: item.image || null
            },
            Price: {
                product_id: 0,
                value: numericPrice
            }
        };
    });

    saveProductsBtn.disabled = true;

    try {
        const response = await fetch('/api/products/batch-save', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        const result = await response.json();
        if (!response.ok) {
            throw new Error(result.detail || 'Ошибка сохранения');
        }

        if (lastSearchQuery && !savedCategories.includes(lastSearchQuery)) {
            savedCategories.push(lastSearchQuery);
            renderCategoriesList(categorySearchInput.value);
        }

        saveProductsBtn.classList.add('saved');
        setTimeout(() => {
            saveProductsBtn.classList.remove('saved');
        }, 1800);
    } catch (error) {
        alert('Не удалось сохранить товары: ' + error.message);
    } finally {
        saveProductsBtn.disabled = false;
    }
});

function copySku(sku, btnElement) {
    navigator.clipboard.writeText(sku);
    const oldText = btnElement.textContent;
    btnElement.textContent = 'Скопировано!';
    setTimeout(() => {
        btnElement.textContent = oldText;
    }, 1500);
}
// Поиск по списку категорий слева
categorySearchInput.addEventListener('input', (e) => {
    renderCategoriesList(e.target.value);
});

// Кнопка обновления цен
updatePricesBtn.addEventListener('click', async () => {
    const btnText = updatePricesBtn.querySelector('.btn-text');
    const btnSpinner = updatePricesBtn.querySelector('.btn-spinner');

    updatePricesBtn.disabled = true;
    btnText.textContent = 'Обновление цен...';
    btnSpinner.style.display = 'inline-block';

    try {
        const response = await fetch('/api/goods/update-prices', {
            method: 'POST'
        });
        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.detail || 'Ошибка при обновлении цен');
        }

        if (activeCategory) {
            await openCategoryAnalytics(activeCategory);
        }

        btnText.textContent = 'Обновлено: ' + data.updated + ' из ' + data.total;
        setTimeout(() => {
            btnText.textContent = 'Обновить цены товаров';
        }, 2500);
    } catch (error) {
        alert('Не удалось обновить цены: ' + error.message);
        btnText.textContent = 'Обновить цены товаров';
    } finally {
        updatePricesBtn.disabled = false;
        btnSpinner.style.display = 'none';
    }
});

// Модальное окно удаления
openDeleteModalBtn.addEventListener('click', () => {
    modalCategoriesList.innerHTML = '';

    if (savedCategories.length === 0) {
        const hint = document.createElement('div');
        hint.className = 'empty-hint';
        hint.textContent = 'Список категорий пуст';
        modalCategoriesList.appendChild(hint);
    } else {
        savedCategories.forEach(cat => {
            const label = document.createElement('label');
            label.className = 'check-row';

            const cb = document.createElement('input');
            cb.type = 'checkbox';
            cb.value = cat;

            const span = document.createElement('span');
            span.className = 'check-row-title';
            span.textContent = cat;

            label.appendChild(cb);
            label.appendChild(span);
            modalCategoriesList.appendChild(label);
        });
    }

    deleteModal.style.display = 'flex';
});

closeModalBtn.addEventListener('click', () => {
    deleteModal.style.display = 'none';
});

deleteModal.addEventListener('click', (e) => {
    if (e.target === deleteModal) {
        deleteModal.style.display = 'none';
    }
});

confirmDeleteBtn.addEventListener('click', async () => {
    const checked = Array.from(modalCategoriesList.querySelectorAll('input[type="checkbox"]:checked'));
    if (checked.length === 0) return;

    const toDelete = checked.map(cb => cb.value);
    confirmDeleteBtn.disabled = true;

    try {
        await Promise.all(
            toDelete.map(async (category) => {
                const response = await fetch('/api/goods/?category=' + encodeURIComponent(category), {
                    method: 'DELETE'
                });

                if (!response.ok) {
                    const errData = await response.json().catch(() => ({}));
                    throw new Error(errData.detail || 'Ошибка при удалении категории "' + category + '"');
                }
            })
        );

        savedCategories = savedCategories.filter(cat => !toDelete.includes(cat));
        if (activeCategory && toDelete.includes(activeCategory)) {
            backToSearchBtn.click();
        } else {
            renderCategoriesList(categorySearchInput.value);
        }

        confirmDeleteBtn.classList.add('deleted');
        setTimeout(() => {
            confirmDeleteBtn.classList.remove('deleted');
            deleteModal.style.display = 'none';
        }, 1200);
    } catch (error) {
        alert(error.message);
    } finally {
        confirmDeleteBtn.disabled = false;
    }
});
// ==========================================
// МОДУЛЬ АНАЛИТИКИ КАТЕГОРИЙ И ГРАФИКА ЦЕН
// ==========================================
const searchCenter = document.querySelector('main.center-content:not(.analytics-view)');
const searchRightWidget = document.querySelector('aside.right-widget:not(.analytics-view)');
const analyticsCenter = document.getElementById('analyticsCenter');
const analyticsRightWidget = document.getElementById('analyticsRightWidget');
const backToSearchBtn = document.getElementById('backToSearchBtn');

const analyticsCategoryBadge = document.getElementById('analyticsCategoryBadge');
const analyticsProductTitle = document.getElementById('analyticsProductTitle');
const analyticsCurrentPrice = document.getElementById('analyticsCurrentPrice');
const analyticsPriceDiff = document.getElementById('analyticsPriceDiff');
const analyticsProductSpecs = document.getElementById('analyticsProductSpecs');
const analyticsLastUpdated = document.getElementById('analyticsLastUpdated');
const priceChartContainer = document.getElementById('priceChartContainer');
const smartAdviceCard = document.getElementById('smartAdviceCard');
const smartAdviceIcon = document.getElementById('smartAdviceIcon');
const smartAdviceTitle = document.getElementById('smartAdviceTitle');
const smartAdviceText = document.getElementById('smartAdviceText');
const rightCategoryTitle = document.getElementById('rightCategoryTitle');
const categoryProductsList = document.getElementById('categoryProductsList');

// Переключение обратно на главный экран поиска
backToSearchBtn.addEventListener('click', () => {
    activeCategory = null;
    activeProductId = null;
    analyticsCenter.style.display = 'none';
    analyticsRightWidget.style.display = 'none';
    backToSearchBtn.style.display = 'none';

    searchCenter.style.display = 'block';
    searchRightWidget.style.display = 'flex';
    statsBadge.textContent = lastSearchQuery ? 'Запрос: «' + lastSearchQuery + '»' : 'Готов к поиску';
    renderCategoriesList(categorySearchInput.value);
});

// Отрисовка категорий слева
function renderCategoriesList(filterText = '') {
    categoriesList.innerHTML = '';
    const query = filterText.trim().toLowerCase();
    const filtered = savedCategories.filter(cat => cat.toLowerCase().includes(query));

    if (filtered.length === 0) {
        const hint = document.createElement('div');
        hint.className = 'empty-hint';
        hint.textContent = 'Нет сохранённых категорий';
        categoriesList.appendChild(hint);
        return;
    }

    filtered.forEach(cat => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'category-item' + (activeCategory === cat ? ' active' : '');
        btn.textContent = cat;
        btn.addEventListener('click', () => openCategoryAnalytics(cat));
        categoriesList.appendChild(btn);
    });
}

// Открытие экрана аналитики выбранной категории
async function openCategoryAnalytics(categoryName) {
    activeCategory = categoryName;
    renderCategoriesList(categorySearchInput.value);

    analyticsCenter.style.display = 'none';
    analyticsRightWidget.style.display = 'none';
    void analyticsCenter.offsetWidth;

    searchCenter.style.display = 'none';
    searchRightWidget.style.display = 'none';
    analyticsCenter.style.display = 'block';
    analyticsRightWidget.style.display = 'flex';
    backToSearchBtn.style.display = 'inline-block';

    statsBadge.textContent = 'Категория: «' + categoryName + '»';
    rightCategoryTitle.textContent = categoryName;
    analyticsCategoryBadge.textContent = categoryName;

    await fetchGoodsFromDB();

    const categoryProducts = allGoodsFromDB.filter(g => g.category === categoryName);
    renderCategoryProductsRight(categoryProducts);

    if (categoryProducts.length > 0) {
        const productToShow = categoryProducts.find(p => p.id === activeProductId) || categoryProducts[0];
        selectProductForAnalytics(productToShow);
    } else {
        analyticsProductTitle.textContent = 'В этой категории пока нет товаров';
        analyticsCurrentPrice.textContent = '— ₽';
        analyticsPriceDiff.textContent = 'Нет данных';
        analyticsPriceDiff.className = 'price-diff-badge neutral';
        analyticsProductSpecs.innerHTML = '';
        if (analyticsLastUpdated) analyticsLastUpdated.textContent = 'Обновлено: —';
        priceChartContainer.innerHTML = '<div class="empty-hint">Нет истории цен</div>';
    }
}

// Правый столбик: список товаров категории
function renderCategoryProductsRight(products) {
    categoryProductsList.innerHTML = '';
    if (!products.length) {
        categoryProductsList.innerHTML = '<div class="empty-hint">Список товаров пуст</div>';
        return;
    }

    products.forEach(prod => {
        const sortedPrices = [...(prod.prices || [])].sort(
            (a, b) => new Date(a.recorded_at) - new Date(b.recorded_at)
        );
        const lastPrice = sortedPrices.length ? Number(sortedPrices[sortedPrices.length - 1].value) : null;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'saved-product-item' + (prod.id === activeProductId ? ' active' : '');

        const titleDiv = document.createElement('div');
        titleDiv.className = 'saved-product-name';
        titleDiv.textContent = prod.name;

        const metaDiv = document.createElement('div');
        metaDiv.className = 'saved-product-meta';

        const skuSpan = document.createElement('span');
        skuSpan.style.color = 'var(--text-muted)';
        skuSpan.style.fontSize = '12px';
        skuSpan.textContent = 'Арт: ' + prod.sku;

        const priceSpan = document.createElement('span');
        priceSpan.className = 'saved-product-price';
        priceSpan.textContent = lastPrice !== null ? lastPrice.toLocaleString('ru-RU') + ' ₽' : '— ₽';

        metaDiv.appendChild(skuSpan);
        metaDiv.appendChild(priceSpan);
        btn.appendChild(titleDiv);
        btn.appendChild(metaDiv);

        btn.addEventListener('click', () => selectProductForAnalytics(prod));
        categoryProductsList.appendChild(btn);
    });
}

// Форматирование даты и времени строго БЕЗ секунд (ДД.ММ.ГГГГ, ЧЧ:ММ)
function formatDbDateFull(isoString) {
    const d = new Date(isoString);
    return d.toLocaleString('ru-RU', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

// Короткий формат для подписей под графиком (ДД.ММ, ЧЧ:ММ)
function formatDbDateShort(isoString) {
    const d = new Date(isoString);
    return d.toLocaleString('ru-RU', {
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
    });
}

// Выбор товара и расчёт статистики по центру
function selectProductForAnalytics(product) {
    activeProductId = product.id;
    const categoryProducts = allGoodsFromDB.filter(g => g.category === activeCategory);
    renderCategoryProductsRight(categoryProducts);

    analyticsProductTitle.textContent = product.name;
    
    const thumbWrap = document.getElementById('chartProductThumbWrap');
    const thumbImg = document.getElementById('chartProductImg');
    if (thumbWrap && thumbImg) {
        if (product.image) {
            thumbImg.src = product.image;
            thumbImg.alt = product.name;
            thumbWrap.style.display = 'flex';
        } else {
            thumbWrap.style.display = 'none';
            thumbImg.src = '';
        }
    }


    const prices = [...(product.prices || [])]
        .map(p => ({
            value: Number(p.value),
            date: new Date(p.recorded_at),
            rawDate: p.recorded_at
        }))
        .sort((a, b) => a.date - b.date);

    if (prices.length === 0) {
        analyticsCurrentPrice.textContent = '— ₽';
        analyticsPriceDiff.textContent = 'Нет записей';
        analyticsPriceDiff.className = 'price-diff-badge neutral';
        analyticsProductSpecs.innerHTML = '';
        if (analyticsLastUpdated) analyticsLastUpdated.textContent = 'Обновлено: —';
        priceChartContainer.innerHTML = '<div class="empty-hint">История цен отсутствует</div>';
        return;
    }

    const first = prices[0];
    const current = prices[prices.length - 1];
    const prev = prices.length > 1 ? prices[prices.length - 2] : current;
    const minPrice = Math.min(...prices.map(p => p.value));
    const maxPrice = Math.max(...prices.map(p => p.value));
    const avgPrice = Math.round(prices.reduce((acc, p) => acc + p.value, 0) / prices.length);

    analyticsCurrentPrice.textContent = current.value.toLocaleString('ru-RU') + ' ₽';

    const diff = current.value - prev.value;
    if (diff < 0) {
        analyticsPriceDiff.textContent = '▼ Дешевле на ' + Math.abs(diff).toLocaleString('ru-RU') + ' ₽';
        analyticsPriceDiff.className = 'price-diff-badge down';
    } else if (diff > 0) {
        analyticsPriceDiff.textContent = '▲ Дороже на ' + diff.toLocaleString('ru-RU') + ' ₽';
        analyticsPriceDiff.className = 'price-diff-badge up';
    } else {
        analyticsPriceDiff.textContent = '• Цена без изменений';
        analyticsPriceDiff.className = 'price-diff-badge neutral';
    }

    const totalDiff = current.value - first.value;
    const totalDiffStr = totalDiff === 0
        ? '0 ₽ (0%)'
        : (totalDiff > 0 ? '+' : '') + totalDiff.toLocaleString('ru-RU') + ' ₽ (' + Math.round((totalDiff / first.value) * 100) + '%)';

    analyticsProductSpecs.innerHTML =
        '<div class="spec-box">' +
            '<span class="spec-label">Артикул Ozon</span>' +
            '<span class="spec-value">' + product.sku + '</span>' +
        '</div>' +
        '<div class="spec-box">' +
            '<span class="spec-label">Мин / Средняя / Макс</span>' +
            '<span class="spec-value">' + minPrice.toLocaleString('ru-RU') + ' / ' + avgPrice.toLocaleString('ru-RU') + ' / ' + maxPrice.toLocaleString('ru-RU') + ' ₽</span>' +
        '</div>' +
        '<div class="spec-box">' +
            '<span class="spec-label">Замеров / Тренд</span>' +
            '<span class="spec-value">' + prices.length + ' шт. (' + totalDiffStr + ')</span>' +
        '</div>' +
        '<div class="spec-box">' +
            '<span class="spec-label">Ссылка на товар</span>' +
            '<a class="spec-link" href="https://ozon.ru' + product.sku + '/" target="_blank">Открыть на Ozon ↗</a>' +
        '</div>';

    if (analyticsLastUpdated) {
        analyticsLastUpdated.textContent = 'Обновлено: ' + formatDbDateFull(current.rawDate);
    }

    renderTradingChart(prices);
    renderSmartAdvice(current.value, prev.value, minPrice, maxPrice, avgPrice, prices.length);
}
// Трейдинговая ломаная линия (зелёная вниз, красная вверх)
function renderTradingChart(prices) {
    priceChartContainer.innerHTML = '';

    const pointStep = 115;
    const padLeft = 55;
    const padRight = 55;
    const padTop = 38;
    const padBottom = 52;
    const height = 290;
    const width = Math.max(priceChartContainer.clientWidth || 600, padLeft + padRight + (prices.length - 1) * pointStep);

    const values = prices.map(p => p.value);
    let minVal = Math.min(...values);
    let maxVal = Math.max(...values);
    if (minVal === maxVal) {
        minVal = Math.max(0, minVal * 0.9);
        maxVal = maxVal * 1.1 || 100;
    }

    const plotHeight = height - padTop - padBottom;
    const getX = (idx) => prices.length === 1 ? width / 2 : padLeft + idx * pointStep;
    const getY = (val) => padTop + plotHeight - ((val - minVal) / (maxVal - minVal)) * plotHeight;

    const svgNS = 'http://w3.org';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('width', width);
    svg.setAttribute('height', height);
    svg.setAttribute('class', 'trading-svg');

    for (let i = 0; i <= 3; i++) {
        const y = padTop + (plotHeight / 3) * i;
        const line = document.createElementNS(svgNS, 'line');
        line.setAttribute('x1', 15);
        line.setAttribute('x2', width - 15);
        line.setAttribute('y1', y);
        line.setAttribute('y2', y);
        line.setAttribute('stroke', 'var(--border)');
        line.setAttribute('stroke-dasharray', '4 4');
        svg.appendChild(line);
    }

    for (let i = 1; i < prices.length; i++) {
        const x1 = getX(i - 1);
        const y1 = getY(prices[i - 1].value);
        const x2 = getX(i);
        const y2 = getY(prices[i].value);

        const diff = prices[i].value - prices[i - 1].value;
        const color = diff > 0 ? '#ef4444' : diff < 0 ? '#10b981' : '#3b82f6';

        const seg = document.createElementNS(svgNS, 'line');
        seg.setAttribute('x1', x1);
        seg.setAttribute('y1', y1);
        seg.setAttribute('x2', x2);
        seg.setAttribute('y2', y2);
        seg.setAttribute('stroke', color);
        seg.setAttribute('stroke-width', '3.5');
        seg.setAttribute('stroke-linecap', 'round');
        svg.appendChild(seg);
    }

    prices.forEach((p, idx) => {
        const cx = getX(idx);
        const cy = getY(p.value);
        let pointColor = '#3b82f6';

        if (idx > 0) {
            const diff = p.value - prices[idx - 1].value;
            if (diff > 0) pointColor = '#ef4444';
            if (diff < 0) pointColor = '#10b981';
        }

        const circle = document.createElementNS(svgNS, 'circle');
        circle.setAttribute('cx', cx);
        circle.setAttribute('cy', cy);
        circle.setAttribute('r', '5.5');
        circle.setAttribute('fill', pointColor);
        circle.setAttribute('stroke', 'var(--bg-card)');
        circle.setAttribute('stroke-width', '2');
        svg.appendChild(circle);

        const priceLabel = document.createElementNS(svgNS, 'text');
        priceLabel.setAttribute('x', cx);
        priceLabel.setAttribute('y', cy - 12);
        priceLabel.setAttribute('text-anchor', 'middle');
        priceLabel.setAttribute('fill', 'var(--text-main)');
        priceLabel.setAttribute('font-size', '12');
        priceLabel.setAttribute('font-weight', '700');
        priceLabel.textContent = p.value.toLocaleString('ru-RU') + ' ₽';
        svg.appendChild(priceLabel);

        const dateStr = formatDbDateShort(p.rawDate);
        const parts = dateStr.split(', ');
        const dayPart = parts[0] || dateStr;
        const timePart = parts[1] || '';

        const dateLabel = document.createElementNS(svgNS, 'text');
        dateLabel.setAttribute('x', cx);
        dateLabel.setAttribute('y', height - 24);
        dateLabel.setAttribute('text-anchor', 'middle');
        dateLabel.setAttribute('fill', 'var(--text-muted)');
        dateLabel.setAttribute('font-size', '11');
        dateLabel.textContent = dayPart;
        svg.appendChild(dateLabel);

        if (timePart) {
            const timeLabel = document.createElementNS(svgNS, 'text');
            timeLabel.setAttribute('x', cx);
            timeLabel.setAttribute('y', height - 10);
            timeLabel.setAttribute('text-anchor', 'middle');
            timeLabel.setAttribute('fill', 'var(--text-muted)');
            timeLabel.setAttribute('font-size', '10');
            timeLabel.textContent = timePart;
            svg.appendChild(timeLabel);
        }
    });

    priceChartContainer.appendChild(svg);
}

// Умная сводка рекомендации к покупке
function renderSmartAdvice(current, prev, min, max, avg, count) {
    smartAdviceCard.className = 'smart-advice-card';

    if (count < 2) {
        smartAdviceIcon.textContent = '🕒';
        smartAdviceTitle.textContent = 'Недостаточно данных для точного прогноза';
        smartAdviceText.textContent = 'Зафиксирована только стартовая цена (' + current.toLocaleString('ru-RU') + ' ₽). Нажмите «Обновить цены товаров» позже, чтобы отследить динамику скидок.';
        return;
    }

    // Если за все замеры цена ни разу не менялась (min === max)
    if (min === max) {
        smartAdviceIcon.textContent = '⚖️';
        smartAdviceTitle.textContent = 'Цена стабильна и пока не менялась';
        smartAdviceText.textContent = 'За все ' + count + ' замера(ов) цена держится на одном уровне — ' + current.toLocaleString('ru-RU') + ' ₽. Скидок или повышений пока не зафиксировано.';
        return;
    }

    if (current <= min) {
        smartAdviceCard.classList.add('buy-now');
        smartAdviceIcon.textContent = '🔥';
        smartAdviceTitle.textContent = 'Отличный момент для покупки — минимальная цена!';
        smartAdviceText.textContent = 'Текущая цена (' + current.toLocaleString('ru-RU') + ' ₽) находится на историческом минимуме за весь период наблюдений (средняя цена — ' + avg.toLocaleString('ru-RU') + ' ₽, максимум был ' + max.toLocaleString('ru-RU') + ' ₽). Рекомендуется брать сейчас.';
    } else if (current < prev && current <= avg) {
        smartAdviceCard.classList.add('buy-now');
        smartAdviceIcon.textContent = '✅';
        smartAdviceTitle.textContent = 'Выгодно покупать: цена пошла вниз';
        smartAdviceText.textContent = 'Товар подешевел по сравнению с прошлым замером (' + prev.toLocaleString('ru-RU') + ' ₽) и сейчас стоит ниже своей средней цены (' + avg.toLocaleString('ru-RU') + ' ₽). Хороший момент для заказа.';
    } else if (current >= max) {
        smartAdviceCard.classList.add('wait');
        smartAdviceIcon.textContent = '⏳';
        smartAdviceTitle.textContent = 'Лучше подождать — цена на пике';
        smartAdviceText.textContent = 'Сейчас товар стоит по максимальной зафиксированной цене (' + current.toLocaleString('ru-RU') + ' ₽). Ранее он опускался до ' + min.toLocaleString('ru-RU') + ' ₽ — есть смысл дождаться следующей акции.';
    } else if (current > prev) {
        smartAdviceCard.classList.add('wait');
        smartAdviceIcon.textContent = '📈';
        smartAdviceTitle.textContent = 'Цена выросла — стоит понаблюдать';
        smartAdviceText.textContent = 'Зафиксирован рост цены с ' + prev.toLocaleString('ru-RU') + ' ₽ до ' + current.toLocaleString('ru-RU') + ' ₽. Средняя цена за период составляет ' + avg.toLocaleString('ru-RU') + ' ₽, минимальная — ' + min.toLocaleString('ru-RU') + ' ₽.';
    } else {
        smartAdviceIcon.textContent = '⚖️';
        smartAdviceTitle.textContent = 'Цена стабильна, около средних значений';
        smartAdviceText.textContent = 'Текущая цена (' + current.toLocaleString('ru-RU') + ' ₽) близка к средней (' + avg.toLocaleString('ru-RU') + ' ₽). Если товар нужен срочно — можно брать, но на распродажах цена опускалась до ' + min.toLocaleString('ru-RU') + ' ₽.';
    }
}


// Загрузка товаров и категорий из БД
async function fetchGoodsFromDB() {
    const response = await fetch('/api/goods/');
    if (!response.ok) {
        throw new Error('Ошибка при получении товаров из БД');
    }
    allGoodsFromDB = await response.json();
    const uniqueCategories = new Set(
        allGoodsFromDB
            .map(item => item.category)
            .filter(cat => cat && cat.trim() !== '')
    );
    savedCategories = Array.from(uniqueCategories);
}

async function loadCategoriesFromDB() {
    try {
        await fetchGoodsFromDB();
    } catch (error) {
        console.error('Не удалось загрузить категории:', error);
        savedCategories = [];
    } finally {
        renderCategoriesList();
    }
}

loadCategoriesFromDB();
