// PriceTech — демонстраційна аналітика цін.
// Поки що використовуються тестові дані. Пізніше їх можна буде отримувати з API.
function getLast7Days() {
    const dates = [];
    const today = new Date();

    for (let i = 6; i >= 0; i--) {
        const date = new Date(today);
        date.setDate(today.getDate() - i);

        dates.push(
            `${String(date.getDate()).padStart(2, "0")}.${String(date.getMonth() + 1).padStart(2, "0")}`
        );
    }

    return dates;
}
const productData = {
    milk: {
        name: "Молоко",
        dates7: getLast7Days(),
        prices7: [34, 36, 35, 39, 31, 34, 42],
        today: 42, week: 29, max: 67,
        warning: "Ціна зараз на 28% вища, ніж була 2 тижні тому."
    },
    coffee: {
        name: "Кава мелена",
        dates7: getLast7Days(),
        prices7: [139, 135, 137, 132, 129, 131, 129],
        today: 129, week: 139, max: 159,
        warning: "Ціна знизилася порівняно з початком періоду."
    },
    eggs: {
        name: "Яйця курячі",
        dates7: getLast7Days(),
        prices7: [52, 51, 53, 50, 49, 51, 49.9],
        today: 49.9, week: 52, max: 59,
        warning: "Ціна поступово знижується протягом тижня."
    },
    pasta: {
        name: "Макарони",
        dates7: getLast7Days(),
        prices7: [38, 39, 37, 36, 37, 35, 35],
        today: 35, week: 38, max: 42,
        warning: "Ціна майже не змінювалася протягом тижня."
    }
};

const productSelect = document.querySelector("#product-select");
const storeSelect = document.querySelector("#analytics-store");

let catalogProducts = [];
let priceHistory = [];
const productSearch = document.querySelector("#analytics-search");
const periodButtons = document.querySelectorAll(".period-button");
const chartCanvas = document.querySelector("#price-chart");
const todayPrice = document.querySelector("#today-price");
const weekPrice = document.querySelector("#week-price");
const maxPrice = document.querySelector("#max-price");
const warning = document.querySelector("#deal-warning");
const detailsButton = document.querySelector("#details-button");
const extraDetails = document.querySelector("#insight-extra");
const chartRange = document.querySelector("#chart-range");

let currentPeriod = 7;
let priceChart;
async function loadStores() {
    try {
        const response = await fetch("/api/products", { cache: "no-store" });

        if (!response.ok) {
            throw new Error("Не вдалося завантажити каталог");
        }

        const data = await response.json();
        catalogProducts = Array.isArray(data.products) ? data.products : [];
const historyResponse = await fetch("/api/price-history");
if (historyResponse.ok) {
    priceHistory = await historyResponse.json();
}

        const stores = [
            ...new Set(catalogProducts.map(product => product.store).filter(Boolean))
        ].sort((a, b) => a.localeCompare(b, "uk"));

        storeSelect.innerHTML = '<option value="">Усі магазини</option>';

        stores.forEach(store => {
            const option = document.createElement("option");
            option.value = store;
            option.textContent = store;
            storeSelect.appendChild(option);
        });
    } catch (error) {
        console.error("Помилка завантаження магазинів:", error);
    }
}

// Для довших періодів генеруємо демонстраційні точки на основі тестової історії.
// У реальному продукті тут будуть фактичні дати та ціни з бази даних.
function formatDate(date) {
    return `${String(date.getDate()).padStart(2, "0")}.${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function getChartData(product, period) {
    const today = new Date();
    const labels = [];
    const values = [];
const firstSavedProduct = priceHistory
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date))
    .map(day => day.products.find(item =>
        String(item.id) === String(catalogProduct.id)
    ))
    .find(item => item);

const initialPrice = firstSavedProduct
    ? Number(String(firstSavedProduct.price).replace(",", "."))
    : Number(String(catalogProduct.price).replace(",", "."));

    if (period === 7) {
        for (let i = 6; i >= 0; i--) {
            const date = new Date(today);
            date.setDate(today.getDate() - i);

            labels.push(formatDate(date));
        }

        return {
            labels,
            values: product.prices7
        };
    }

    const points = period === 30 ? 30 : period === 90 ? 90 : 180;

    for (let i = points - 1; i >= 0; i--) {
        const date = new Date(today);
        date.setDate(today.getDate() - i);

        labels.push(formatDate(date));

        const base = product.prices7[
            (points - 1 - i) % product.prices7.length
        ];

        const variation = Math.sin((points - 1 - i) * 1.7) * (product.today * 0.07);

        values.push(Number(Math.max(1, base + variation).toFixed(1)));
    }

    return { labels, values };
}
function renderChart() {
    const selectedName = productSelect.value;

    const catalogProduct = catalogProducts.find(product =>
        product.name === selectedName &&
        (!storeSelect.value || product.store === storeSelect.value)
    );

    const demoProduct = Object.values(productData).find(product =>
        product.name === selectedName
    );

    const product = catalogProduct || demoProduct;

    if (!product) {
        if (priceChart) {
            priceChart.destroy();
            priceChart = null;
        }

        todayPrice.textContent = "Немає даних";
        weekPrice.textContent = "—";
        maxPrice.textContent = "—";
        warning.querySelector("strong").textContent =
            "Для цього товару ще немає історії цін.";
        return;
    }

const chartData = catalogProduct
    ? (() => {
        const labels = [];
        const values = [];
        const days = currentPeriod;

        const historyByDate = new Map();

        priceHistory.forEach(day => {
            const savedProduct = day.products.find(item =>
                String(item.id) === String(catalogProduct.id)
            );

            if (savedProduct) {
                const price = Number(
                    String(savedProduct.price).replace(",", ".")
                );

                if (Number.isFinite(price) && price > 0) {
                    historyByDate.set(day.date, price);
                }
            }
        });

        const sortedDates = [...historyByDate.keys()].sort();

        const firstPrice = sortedDates.length > 0
            ? historyByDate.get(sortedDates[0])
            : Number(String(catalogProduct.price).replace(",", "."));

        let lastPrice = firstPrice;

        for (let i = days - 1; i >= 0; i--) {
            const date = new Date();
            date.setDate(date.getDate() - i);

            const dateKey =
                `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

            labels.push(date.toLocaleDateString("uk-UA", {
                day: "2-digit",
                month: "2-digit"
            }));

            if (historyByDate.has(dateKey)) {
                lastPrice = historyByDate.get(dateKey);
            }

            values.push(lastPrice);
        }

        return { labels, values };
    })()
    : getChartData(product, currentPeriod);
    if (priceChart) {
        priceChart.destroy();
    }

    priceChart = new Chart(chartCanvas, {
        type: "line",
        data: {
            labels: chartData.labels,
            datasets: [{
                label: `Ціна: ${product.name}`,
                data: chartData.values,
                borderColor: "#19e99b",
                backgroundColor: (context) => {
                    const chart = context.chart;
                    const { ctx, chartArea } = chart;
                    if (!chartArea) return "rgba(25,233,155,.12)";
                    const gradient = ctx.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
                    gradient.addColorStop(0, "rgba(25,233,155,.28)");
                    gradient.addColorStop(1, "rgba(25,233,155,0)");
                    return gradient;
                },
                borderWidth: 2,
                pointRadius: 2.5,
                pointHoverRadius: 5,
                pointBackgroundColor: "#19e99b",
                pointBorderColor: "#071426",
                pointBorderWidth: 1,
                fill: true,
                tension: 0.38
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: { intersect: false, mode: "index" },
            plugins: {
                legend: { display: false },
                tooltip: {
                    backgroundColor: "#102139",
                    titleColor: "#ffffff",
                    bodyColor: "#19e99b",
                    borderColor: "rgba(25,233,155,.35)",
                    borderWidth: 1,
                    callbacks: {
                        label: context => ` ${context.parsed.y.toLocaleString("uk-UA")} ₴`
                    }
                }
            },
            scales: {
                x: {
                    grid: { display: false },
                    ticks: { color: "#91a2b9", maxTicksLimit: 5, font: { size: 9 } },
                    border: { display: false }
                },
                y: {
                    grid: { color: "rgba(255,255,255,.07)" },
                    ticks: { color: "#91a2b9", font: { size: 9 }, callback: value => `${value}₴` },
                    border: { display: false }
                }
            }
        }
    });

if (catalogProduct) {
    const price = Number(String(catalogProduct.price).replace(",", "."));

    todayPrice.textContent = `${price.toLocaleString("uk-UA")} ₴`;
    weekPrice.textContent = "Історії немає";
    maxPrice.textContent = "Історії немає";

    warning.querySelector("strong").textContent =
        `Поточна ціна в магазині ${catalogProduct.store}. Історія цін ще не доступна.`;
} else {
    todayPrice.textContent = `${product.today.toLocaleString("uk-UA")} ₴`;
    weekPrice.textContent = `${product.week.toLocaleString("uk-UA")} ₴`;
    maxPrice.textContent = `${product.max.toLocaleString("uk-UA")} ₴`;

    warning.querySelector("strong").textContent = product.warning;
}
    chartRange.textContent = currentPeriod === 7 ? "Останні 7 днів" :
        currentPeriod === 30 ? "Останні 30 днів" :
        currentPeriod === 90 ? "Останні 3 місяці" : "Останні 6 місяців";
}

periodButtons.forEach(button => {
    button.addEventListener("click", () => {
        currentPeriod = Number(button.dataset.period);
        periodButtons.forEach(item => {
            const active = item === button;
            item.classList.toggle("active", active);
            item.setAttribute("aria-pressed", String(active));
        });
        renderChart();
    });
});

productSelect.addEventListener("change", renderChart);

storeSelect.addEventListener("change", () => {
    const selectedStore = storeSelect.value;
    const selectedProduct = productSelect.value;

    const products = catalogProducts.filter(product =>
        !selectedStore || product.store === selectedStore
    );

    const names = [...new Set(products.map(product => product.name).filter(Boolean))];

    productSelect.innerHTML = "";

    names.forEach(name => {
        const option = document.createElement("option");
        option.value = name;
        option.textContent = name;
        productSelect.appendChild(option);
    });

    if (names.length > 0) {
        productSelect.value = names.includes(selectedProduct)
            ? selectedProduct
            : names[0];
    }

    renderChart();
});

productSearch.addEventListener("input", () => {
    const query = productSearch.value.trim().toLocaleLowerCase("uk-UA");
    const selectedStore = storeSelect.value;

    const products = catalogProducts.filter(product =>
        (!selectedStore || product.store === selectedStore) &&
        product.name &&
        product.name.toLocaleLowerCase("uk-UA").includes(query)
    );

    const names = [...new Set(products.map(product => product.name))];

    productSelect.innerHTML = "";

    names.forEach(name => {
        const option = document.createElement("option");
        option.value = name;
        option.textContent = name;
        productSelect.appendChild(option);
    });

    if (names.length > 0) {
        productSelect.value = names[0];
    }

    renderChart();
});


detailsButton.addEventListener("click", () => {
    extraDetails.hidden = !extraDetails.hidden;
    detailsButton.textContent = extraDetails.hidden ? "Детальніше" : "Згорнути";
});

document.querySelectorAll("[data-demo]").forEach(link => {
    link.addEventListener("click", event => {
        event.preventDefault();
        const toast = document.querySelector("#toast");
        toast.textContent = link.dataset.demo;
        toast.classList.add("show");
        clearTimeout(window.analyticsToastTimer);
        window.analyticsToastTimer = setTimeout(() => toast.classList.remove("show"), 2500);
    });
});

document.querySelector("#top-search").addEventListener("keydown", event => {
    if (event.key === "Enter") window.location.href = "search.html";
});

loadStores();
renderChart();

console.log("PriceTech Analytics: сторінка аналітики завантажена.");
