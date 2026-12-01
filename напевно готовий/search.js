
/* ==========================================
   1. ДЕМО-БАЗА ТОВАРІВ
========================================== */

const products = [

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


/* ==========================================
   2. ЗНАХОДИМО ЕЛЕМЕНТИ HTML
========================================== */

const productGrid = document.querySelector("#product-grid");

const productSearch = document.querySelector("#product-search");
const globalSearch = document.querySelector("#global-search");

const categoryButtons = document.querySelectorAll(".category-chip");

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

    return `

        <article class="product-card">

            <div class="product-image">
                ${product.emoji}
            </div>

            <div class="product-info">

                <h3>${product.name}</h3>

                <p class="product-store">
                    🏪 ${product.store}
                </p>

                <p class="product-rating">
                    ★ ${product.rating} / 5
                </p>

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

                <div class="product-distance">
                    📍 ${product.distance} км
                </div>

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

function filterProducts() {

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

        const matchesName = product.name
            .toLocaleLowerCase("uk-UA")
            .includes(query);

        const matchesCategory =
            selectedCategory === "all" ||
            selectedCategory === "Продукти" ||
            product.category === selectedCategory;

        const matchesStore =
            selectedStores.length === 0 ||
            selectedStores.includes(product.store);

        const matchesPrice =
            product.price >= min &&
            product.price <= max;

        const matchesDistance =
            product.distance <= maxDistance;

        const matchesDiscount =
            !discountFilter.checked ||
            product.oldPrice !== null;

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

    filtered.forEach(product => {

        productGrid.innerHTML += createProductCard(product);

    });

}


/* ==========================================
   7. ВИБІР КАТЕГОРІЇ
========================================== */

categoryButtons.forEach(button => {

    button.addEventListener("click", function () {

        categoryButtons.forEach(item => {
            item.classList.remove("selected");
        });

        button.classList.add("selected");

        selectedCategory = button.dataset.category;

        filterProducts();

    });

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

    categoryButtons.forEach(button => {

        button.classList.toggle(
            "selected",
            button.dataset.category === "all"
        );

    });

    sortSelect.value = "price-asc";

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
   15. ЗАПУСК СТОРІНКИ
========================================== */

filterProducts();

renderCart();

console.log("PriceTech Search успішно завантажено!");
