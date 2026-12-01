
/* ==========================================
   1. ДЕМО-БАЗА ТОВАРІВ
========================================== */

const demoProducts = [

    {
        id: 1,
        name: "Молоко 2,5% Яготинське",
        category: "Молочні",
        store: "АТБ",
        price: 42,
        oldPrice: 52,
        distance: 0.8,
        rating: 4.8,
        emoji: "🥛"
    },

    {
        id: 2,
        name: "Молоко 2,5% Простоквашино",
        category: "Молочні",
        store: "Сільпо",
        price: 45,
        oldPrice: 49,
        distance: 1.2,
        rating: 4.7,
        emoji: "🥛"
    },

    {
        id: 3,
        name: "Молоко 2,5% Ферма",
        category: "Молочні",
        store: "VARUS",
        price: 48,
        oldPrice: null,
        distance: 1.5,
        rating: 4.6,
        emoji: "🥛"
    },

    {
        id: 4,
        name: "Кава мелена",
        category: "Бакалія",
        store: "АТБ",
        price: 129,
        oldPrice: 159,
        distance: 0.8,
        rating: 4.9,
        emoji: "☕"
    },

    {
        id: 5,
        name: "Яйця курячі 10 шт.",
        category: "Продукти",
        store: "Ашан",
        price: 49.90,
        oldPrice: 55,
        distance: 2.3,
        rating: 4.7,
        emoji: "🥚"
    },

    {
        id: 6,
        name: "Макарони твердих сортів",
        category: "Бакалія",
        store: "Сільпо",
        price: 32.50,
        oldPrice: null,
        distance: 1.2,
        rating: 4.5,
        emoji: "🍝"
    },

    {
        id: 7,
        name: "Йогурт натуральний",
        category: "Молочні",
        store: "АТБ",
        price: 34.90,
        oldPrice: 42,
        distance: 0.8,
        rating: 4.8,
        emoji: "🥣"
    },

    {
        id: 8,
        name: "Яблука свіжі 1 кг",
        category: "Продукти",
        store: "VARUS",
        price: 39,
        oldPrice: 45,
        distance: 1.5,
        rating: 4.6,
        emoji: "🍎"
    },

    {
        id: 9,
        name: "Сік яблучний",
        category: "Напої",
        store: "Ашан",
        price: 54.90,
        oldPrice: 65,
        distance: 2.3,
        rating: 4.7,
        emoji: "🧃"
    },

    {
        id: 10,
        name: "Пральний порошок",
        category: "Побутова хімія",
        store: "Сільпо",
        price: 145,
        oldPrice: 180,
        distance: 1.2,
        rating: 4.5,
        emoji: "🧴"
    },

    {
        id: 11,
        name: "Шампунь",
        category: "Краса",
        store: "VARUS",
        price: 89,
        oldPrice: null,
        distance: 1.5,
        rating: 4.4,
        emoji: "🧴"
    },

    {
        id: 12,
        name: "Навушники бездротові",
        category: "Електроніка",
        store: "Ашан",
        price: 499,
        oldPrice: 599,
        distance: 2.3,
        rating: 4.8,
        emoji: "🎧"
    }

];


/* Поточний список товарів: спочатку демо, потім замінюється реальними даними з /api/products */
let products = demoProducts;
let lastUpdated = null;
const PAGE_SIZE = 12;
let currentPage = 1;
let totalPages = 1;

function esc(value) {
    return String(value ?? "").replace(/[&<>"']/g, c => (
        {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]
    ));
}

/* API -> формат карток цієї сторінки */
function fromApi(p) {
    return {
        id: p.id,
        name: p.name,
        category: p.category,
        brand: p.brand,
        store: p.store,
        price: p.price,
        oldPrice: p.old || null,
        distance: null,
        rating: null,
        emoji: p.emoji || "🛍️",
        image: p.image || null,
        link: p.link || null
    };
}


/* ==========================================
   2. ЗНАХОДИМО ЕЛЕМЕНТИ HTML
========================================== */

const productGrid = document.querySelector("#product-grid");

const productSearch = document.querySelector("#product-search");
const globalSearch = document.querySelector("#global-search");

const categoriesBox = document.querySelector(".categories");
let categoryButtons = document.querySelectorAll(".category-chip");

const minPrice = document.querySelector("#min-price");
const maxPrice = document.querySelector("#max-price");

const distanceFilter = document.querySelector("#distance-filter");
const discountFilter = document.querySelector("#discount-filter");

const sortSelect = document.querySelector("#sort-select");

const applyButton = document.querySelector("#apply-filters");
const resetButton = document.querySelector("#reset-filters");

const clearSearchButton = document.querySelector("#clear-search");

const resultCount = document.querySelector("#result-count");

const cartItems = document.querySelector("#cart-items");
const cartCount = document.querySelector("#cart-count");
const cartTotal = document.querySelector("#cart-total");
const cartKcal = document.querySelector("#cart-kcal");

const clearCartButton = document.querySelector("#clear-cart");
const checkoutButton = document.querySelector("#checkout-button");


/* ==========================================
   3. СТАН СТОРІНКИ
========================================== */

let selectedCategory = "all";

let cart = [];


/* ==========================================
   4. ФОРМАТУВАННЯ ЦІНИ
========================================== */

function formatPrice(price) {

    return price.toLocaleString("uk-UA", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }) + " ₴";

}


/* ==========================================
   5. СТВОРЕННЯ КАРТКИ ТОВАРУ
========================================== */

function createProductCard(product) {

    const discount = product.oldPrice
        ? Math.round(
            (1 - product.price / product.oldPrice) * 100
        )
        : 0;

    const nut = Nutrition.analyze(product);

    const kcalLine = nut.known
        ? `<p class="product-kcal" title="Орієнтовно">🔥 ${Math.round(nut.per100.k)} ккал/100 г${nut.pack ? ` · ≈${Math.round(nut.pack.k)} ккал/${esc(nut.label)}` : ""}</p>`
        : "";

    return `

        <article class="product-card">

            <div class="product-image">
                ${product.image
                    ? `<img src="${esc(product.image)}" alt="" loading="lazy" referrerpolicy="no-referrer"
                        style="max-width:100%;max-height:100%;object-fit:contain"
                        onerror="this.replaceWith(document.createTextNode('${product.emoji}'))">`
                    : product.emoji}
            </div>

            <div class="product-info">

                <h3>${product.link
                    ? `<a href="${esc(product.link)}" target="_blank" rel="noopener noreferrer" style="color:inherit;text-decoration:none">${esc(product.name)}</a>`
                    : esc(product.name)}</h3>

                <p class="product-store">
                    🏪 ${esc(product.store)}
                </p>

                ${kcalLine}

                ${product.rating ? `<p class="product-rating">★ ${product.rating} / 5</p>` : `<p class="product-rating">${esc(product.brand || product.category)}</p>`}

                ${
                    discount > 0
                    ? `<span class="discount-label">-${discount}%</span>`
                    : ""
                }

            </div>

            <div class="product-buy">

                <div class="product-price">
                    ${formatPrice(product.price)}
                </div>

                ${
                    product.oldPrice
                    ? `<div class="old-price">
                        ${formatPrice(product.oldPrice)}
                    </div>`
                    : ""
                }

                ${product.distance != null ? `<div class="product-distance">📍 ${product.distance} км</div>` : ""}

                <button
                    class="add-button"
                    data-id="${product.id}"
                >
                    🛒 Додати
                </button>

            </div>

        </article>

    `;

}


/* ==========================================
   6. ФІЛЬТРАЦІЯ ТОВАРІВ
========================================== */

function filterProducts(keepLimit) {

    if (keepLimit !== true) currentPage = 1;

    const query = productSearch.value
        .trim()
        .toLocaleLowerCase("uk-UA");

    const min = minPrice.value === ""
        ? 0
        : Number(minPrice.value);

    const max = maxPrice.value === ""
        ? Infinity
        : Number(maxPrice.value);

    const maxDistance = distanceFilter.value === "all"
        ? Infinity
        : Number(distanceFilter.value);

    const selectedStores = Array.from(
        document.querySelectorAll('input[name="store"]:checked')
    ).map(input => input.value);


    let filtered = products.filter(product => {

        const matchesName = (product.name + " " + (product.brand || "") + " " + product.category)
            .toLocaleLowerCase("uk-UA")
            .includes(query);

        const matchesCategory =
            selectedCategory === "all" ||
            product.category === selectedCategory;

        const matchesStore =
            selectedStores.length === 0 ||
            selectedStores.includes(product.store);

        const matchesPrice =
            product.price >= min &&
            product.price <= max;

        const matchesDistance =
            maxDistance === Infinity ||
            product.distance == null ||
            product.distance <= maxDistance;

        const matchesDiscount =
            !discountFilter.checked ||
            Boolean(product.oldPrice);

        return (
            matchesName &&
            matchesCategory &&
            matchesStore &&
            matchesPrice &&
            matchesDistance &&
            matchesDiscount
        );

    });


    /* СОРТУВАННЯ */

    switch (sortSelect.value) {

        case "price-asc":
            filtered.sort((a, b) => a.price - b.price);
            break;

        case "price-desc":
            filtered.sort((a, b) => b.price - a.price);
            break;

        case "name":
            filtered.sort((a, b) =>
                a.name.localeCompare(b.name, "uk")
            );
            break;

        case "discount":
            filtered.sort((a, b) => {
                const discountA = a.oldPrice
                    ? (a.oldPrice - a.price) / a.oldPrice
                    : 0;

                const discountB = b.oldPrice
                    ? (b.oldPrice - b.price) / b.oldPrice
                    : 0;

                return discountB - discountA;
            });
            break;

    }


    /* ВИВЕДЕННЯ РЕЗУЛЬТАТІВ */

    productGrid.innerHTML = "";

    resultCount.textContent = filtered.length;

    if (filtered.length === 0) {

        productGrid.innerHTML = `
            <div class="empty-state">
                <h3>😕 Нічого не знайдено</h3>
                <p>Спробуй змінити параметри пошуку</p>
            </div>
        `;

        return;

    }

    totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));

    if (currentPage > totalPages) currentPage = totalPages;

    const start = (currentPage - 1) * PAGE_SIZE;

    productGrid.innerHTML = filtered
        .slice(start, start + PAGE_SIZE)
        .map(createProductCard)
        .join("");

    if (totalPages > 1) {
        productGrid.insertAdjacentHTML("beforeend", createPagination(start, filtered.length));
    }

}


/* Пагінація: « ‹ 1 2 [3] 4 5 … 126 › » */
function createPagination(start, total) {

    const pages = new Set([1, totalPages]);
    for (let i = currentPage - 2; i <= currentPage + 2; i++) pages.add(i);

    const list = [...pages]
        .filter(p => p >= 1 && p <= totalPages)
        .sort((a, b) => a - b);

    let buttons = "";
    let prev = 0;

    list.forEach(p => {
        if (p - prev > 1) buttons += `<span class="page-dots">…</span>`;
        buttons += `<button class="page-btn${p === currentPage ? " active" : ""}" data-page="${p}">${p}</button>`;
        prev = p;
    });

    const from = start + 1;
    const to = Math.min(start + PAGE_SIZE, total);

    return `
        <div class="pagination">
            <div class="pagination-buttons">
                <button class="page-btn" data-page="1" ${currentPage === 1 ? "disabled" : ""} aria-label="На початок" title="На початок">«</button>
                <button class="page-btn" data-page="${currentPage - 1}" ${currentPage === 1 ? "disabled" : ""} aria-label="Попередня" title="Попередня">‹</button>
                ${buttons}
                <button class="page-btn" data-page="${currentPage + 1}" ${currentPage === totalPages ? "disabled" : ""} aria-label="Наступна" title="Наступна">›</button>
                <button class="page-btn" data-page="${totalPages}" ${currentPage === totalPages ? "disabled" : ""} aria-label="В кінець" title="В кінець">»</button>
            </div>
            <small>Показано ${from}–${to} із ${total}</small>
        </div>
    `;

}


/* ==========================================
   7. ВИБІР КАТЕГОРІЇ
========================================== */

categoriesBox.addEventListener("click", function (event) {

    const button = event.target.closest(".category-chip");

    if (!button) return;

    document.querySelectorAll(".category-chip").forEach(item => {
        item.classList.remove("selected");
    });

    button.classList.add("selected");

    selectedCategory = button.dataset.category;

    filterProducts();

});


/* ==========================================
   8. ПОШУК
========================================== */

productSearch.addEventListener("input", function () {

    globalSearch.value = productSearch.value;

    filterProducts();

});

globalSearch.addEventListener("input", function () {

    productSearch.value = globalSearch.value;

    filterProducts();

});


clearSearchButton.addEventListener("click", function () {

    productSearch.value = "";
    globalSearch.value = "";

    filterProducts();

});


/* ==========================================
   9. КНОПКИ ФІЛЬТРІВ
========================================== */

applyButton.addEventListener("click", filterProducts);

sortSelect.addEventListener("change", filterProducts);


resetButton.addEventListener("click", function () {

    minPrice.value = "";
    maxPrice.value = "";

    distanceFilter.value = "all";

    discountFilter.checked = false;

    document.querySelectorAll('input[name="store"]').forEach(input => {
        input.checked = false;
    });

    selectedCategory = "all";

    document.querySelectorAll(".category-chip").forEach(button => {

        button.classList.toggle(
            "selected",
            button.dataset.category === "all"
        );

    });

    sortSelect.value = "price-asc";

    productSearch.value = "";
    globalSearch.value = "";

    filterProducts();

});


/* ==========================================
   10. ДОДАВАННЯ ДО КОШИКА
========================================== */

productGrid.addEventListener("click", function (event) {

    const button = event.target.closest(".add-button");

    if (!button) return;

    const id = Number(button.dataset.id);

    const product = products.find(item => item.id === id);

    if (!product) return;

    const existingItem = cart.find(item => item.id === id);

    if (existingItem) {

        existingItem.quantity++;

    } else {

        cart.push({
            ...product,
            quantity: 1
        });

    }

    renderCart();

});


/* ==========================================
   11. ВІДОБРАЖЕННЯ КОШИКА
========================================== */

function renderCart() {

    const totalCount = cart.reduce(
        (sum, item) => sum + item.quantity,
        0
    );

    const totalPrice = cart.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0
    );

    const totalKcal = cart.reduce((sum, item) => {
        const a = Nutrition.analyze(item);
        return sum + (a.known && a.pack ? a.pack.k * item.quantity : 0);
    }, 0);

    cartKcal.textContent = "≈ " + Math.round(totalKcal).toLocaleString("uk-UA") + " ккал";

    cartCount.textContent = totalCount;

    cartTotal.textContent = formatPrice(totalPrice);


    if (cart.length === 0) {

        cartItems.innerHTML = `
            <div class="cart-empty">
                <span>🛍️</span>
                <p>Тут поки порожньо</p>
                <small>Додавай товари з результатів пошуку</small>
            </div>
        `;

        return;

    }


    cartItems.innerHTML = cart.map(item => `

        <div class="cart-item">

            <div>
                <div class="cart-item-name">
                    ${item.emoji} ${item.name}
                </div>

                <div class="cart-item-price">
                    ${formatPrice(item.price)} × ${item.quantity}
                </div>
            </div>

            <button
                class="remove-item"
                data-id="${item.id}"
                aria-label="Видалити товар"
            >
                ×
            </button>

        </div>

    `).join("");

}


/* ==========================================
   12. ВИДАЛЕННЯ ТОВАРУ З КОШИКА
========================================== */

cartItems.addEventListener("click", function (event) {

    const button = event.target.closest(".remove-item");

    if (!button) return;

    const id = Number(button.dataset.id);

    const item = cart.find(product => product.id === id);

    if (!item) return;

    item.quantity--;

    if (item.quantity <= 0) {

        cart = cart.filter(product => product.id !== id);

    }

    renderCart();

});


/* ==========================================
   13. ОЧИЩЕННЯ КОШИКА
========================================== */

clearCartButton.addEventListener("click", function () {

    cart = [];

    renderCart();

});


/* ==========================================
   14. ПЕРЕХІД ДО КОШИКА
========================================== */

checkoutButton.addEventListener("click", function () {

    if (cart.length === 0) {

        alert("Спочатку додай товари до кошика!");

        return;

    }

    alert(
        "У кошику " +
        cartCount.textContent +
        " товарів на суму " +
        cartTotal.textContent
    );

});


/* ==========================================
   14a. КОШИК → ВКЛАДКА «КАЛОРІЇ»
========================================== */

document.querySelector("#to-calories").addEventListener("click", function () {

    if (cart.length === 0) {
        alert("Спочатку додай товари до кошика!");
        return;
    }

    let saved = [];

    try { saved = JSON.parse(localStorage.getItem("pt_calories_v1")) || []; } catch (e) { saved = []; }

    cart.forEach(item => {

        const a = Nutrition.analyze(item);

        if (!a.known) return;

        const exist = saved.find(s => s.id === item.id);

        if (exist) {
            exist.qty += item.quantity;
            return;
        }

        saved.push({
            id: item.id, name: item.name, store: item.store, price: item.price || 0, image: item.image || null,
            emoji: a.emoji, grams: a.grams, label: a.label, step: a.step || 1,
            per100: a.per100, qty: item.quantity
        });

    });

    try { localStorage.setItem("pt_calories_v1", JSON.stringify(saved)); } catch (e) { /* без збереження */ }

    window.location.href = "calories.html";

});


/* ==========================================
   14b. ПЕРЕМИКАННЯ СТОРІНОК
========================================== */

productGrid.addEventListener("click", function (event) {

    const button = event.target.closest(".page-btn");

    if (!button || button.disabled) return;

    currentPage = Number(button.dataset.page);

    filterProducts(true);

    document.querySelector(".results-toolbar")
        .scrollIntoView({ behavior: "smooth", block: "start" });

});


/* ==========================================
   14c. ЖИВІ ДАНІ З СЕРВЕРА (/api/products)
========================================== */

function buildCategoryChips() {

    const counts = {};

    products.forEach(p => {
        counts[p.category] = (counts[p.category] || 0) + 1;
    });

    const top = Object.keys(counts)
        .sort((a, b) => counts[b] - counts[a])
        .slice(0, 14);

    if (selectedCategory !== "all" && !top.includes(selectedCategory) && counts[selectedCategory]) {
        top.push(selectedCategory);
    }

    categoriesBox.innerHTML =
        `<button class="category-chip${selectedCategory === "all" ? " selected" : ""}" data-category="all">Усі</button>` +
        top.map(c => `<button class="category-chip${selectedCategory === c ? " selected" : ""}" data-category="${esc(c)}">${esc(c)}</button>`).join("");

}

function buildStoreFilter() {

    const checked = new Set(
        Array.from(document.querySelectorAll('input[name="store"]:checked')).map(i => i.value)
    );

    const stores = [...new Set(products.map(p => p.store))].sort((a, b) => a.localeCompare(b, "uk"));

    const group = document.querySelector('input[name="store"]')?.closest(".filter-group");

    if (!group) return;

    group.innerHTML = "<h3>Магазин</h3>" + stores.map(store => `
        <label class="filter-option">
            <input type="checkbox" name="store" value="${esc(store)}" ${checked.has(store) ? "checked" : ""}>
            <span>${esc(store)}</span>
        </label>
    `).join("");

}

function hideUnknownFilters() {

    /* У даних магазинів немає відстані — ховаємо цей фільтр */
    if (products.every(p => p.distance == null)) {
        const group = distanceFilter.closest(".filter-group");
        if (group) group.style.display = "none";
    }

}

async function loadProducts() {

    try {

        const response = await fetch("/api/products", { cache: "no-store" });

        if (!response.ok) throw new Error(response.status);

        const data = await response.json();

        if (Array.isArray(data.products) && data.products.length && data.updated !== lastUpdated) {

            lastUpdated = data.updated;

            products = data.products.map(fromApi);

            buildCategoryChips();
            buildStoreFilter();
            hideUnknownFilters();

            /* оновлюємо ціни товарів, що вже лежать у кошику */
            cart = cart
                .map(item => {
                    const fresh = products.find(p => p.id === item.id);
                    return fresh ? { ...fresh, quantity: item.quantity } : item;
                });

            renderCart();

        }

    } catch (error) {

        console.warn("API недоступне, показано демо-товари", error);

    }

    filterProducts(true);

}


/* ==========================================
   15. ЗАПУСК СТОРІНКИ
========================================== */

filterProducts();

renderCart();

loadProducts();

setInterval(loadProducts, 10 * 60 * 1000);

console.log("PriceTech Search успішно завантажено!");
