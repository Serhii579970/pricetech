// PriceTech — калькулятор калорій для товарів каталогу (дані: /api/products + nutrition.js)

const KEY = "pt_calories_v1";
const NORM_KEY = "pt_calories_norm";

const $ = s => document.querySelector(s);

let items = load(KEY, []);
let catalog = [];          // [{ p, a }] — товар і його аналіз калорій
let byId = new Map();

function load(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch (e) { return fallback; }
}
function save(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* без збереження */ }
}

const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const int = v => Math.round(v).toLocaleString("uk-UA");
const dec = (v, d = 1) => v.toLocaleString("uk-UA", { minimumFractionDigits: 0, maximumFractionDigits: d });
const money = v => v.toLocaleString("uk-UA", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " ₴";

function thumb(image, emoji) {
    if (!image) return `<span class="food-emoji">${emoji}</span>`;
    return `<span class="food-emoji has-img"><img src="${esc(image)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.parentNode.classList.remove('has-img');this.replaceWith(document.createTextNode('${emoji}'))"></span>`;
}

/* ---------- склад розрахунку ---------- */

function lineOf(it) {
    const g = it.grams ? it.grams * it.qty : 0;
    return {
        grams: g,
        k: it.per100.k * g / 100,
        p: it.per100.p * g / 100,
        f: it.per100.f * g / 100,
        c: it.per100.c * g / 100,
        cost: it.price * it.qty
    };
}

function addProduct(p, a) {
    const exist = items.find(i => i.id === p.id);
    if (exist) {
        exist.qty = Math.round((exist.qty + (a.step || 1)) * 100) / 100;
    } else {
        items.push({
            id: p.id, name: p.name, store: p.store, price: p.price || 0, image: p.image || null,
            emoji: a.emoji, grams: a.grams, label: a.label, step: a.step || 1,
            per100: a.per100, qty: 1
        });
    }
    persist();
}

function persist() { save(KEY, items); renderItems(); }

/* ---------- відображення списку ---------- */

function renderItems() {

    const list = $("#food-list");

    list.innerHTML = items.map(it => {
        const l = lineOf(it);
        const weight = it.grams
            ? `${esc(it.label)} · ${int(it.per100.k)} ккал/100 г`
            : `<input class="grams-input" type="number" min="1" placeholder="вага, г" data-id="${esc(it.id)}"> · ${int(it.per100.k)} ккал/100 г`;
        return `
        <li class="food-item" data-id="${esc(it.id)}">
            ${thumb(it.image, it.emoji)}
            <span class="food-info">
                <strong title="${esc(it.name)}">${esc(it.name)}</strong>
                <small>${esc(it.store)} · ${weight}</small>
            </span>
            <span class="qty-box">
                <button type="button" data-act="minus" aria-label="Менше">−</button>
                <b>${dec(it.qty, 2)}</b>
                <button type="button" data-act="plus" aria-label="Більше">+</button>
            </span>
            <span class="food-total">
                <b>${it.grams ? int(l.k) + " ккал" : "— ккал"}</b>
                <small>${money(l.cost)}</small>
            </span>
            <button type="button" class="remove-food" data-act="remove" aria-label="Видалити" title="Видалити">×</button>
        </li>`;
    }).join("");

    $("#empty-foods").hidden = items.length !== 0;
    $("#food-count").textContent = items.length;

    updateTotals();
}

function updateTotals() {

    const t = { k: 0, p: 0, f: 0, c: 0, g: 0, cost: 0, costKnown: 0 };
    let top = null, cheap = null, unknownWeight = 0;

    items.forEach(it => {
        const l = lineOf(it);
        t.cost += l.cost;
        if (!it.grams) { unknownWeight++; return; }
        t.k += l.k; t.p += l.p; t.f += l.f; t.c += l.c; t.g += l.grams; t.costKnown += l.cost;
        if (!top || l.k > top.k) top = { name: it.name, k: l.k };
        const per1000 = l.k > 0 ? l.cost / l.k * 1000 : null;
        if (per1000 && (!cheap || per1000 < cheap.v)) cheap = { name: it.name, v: per1000 };
    });

    $("#total-calories").textContent = int(t.k);
    $("#stat-weight").textContent = t.g >= 1000 ? dec(t.g / 1000, 2) + " кг" : int(t.g) + " г";
    $("#stat-cost").textContent = money(t.cost);
    $("#stat-per1000").textContent = t.k > 0 ? money(t.costKnown / t.k * 1000) : "—";
    $("#stat-density").textContent = t.g > 0 ? int(t.k / t.g * 100) + " ккал" : "—";

    const norm = Number($("#norm").value) || 2000;
    $("#stat-days").textContent = t.k > 0 ? "≈ " + dec(t.k / norm, 1) + " дн. харчування" : "—";

    /* БЖВ та діаграма */
    const mk = { p: t.p * 4, f: t.f * 9, c: t.c * 4 };
    const sum = mk.p + mk.f + mk.c || 1;
    const pp = Math.round(mk.p / sum * 100), fp = Math.round(mk.f / sum * 100), cp = t.k > 0 ? Math.max(0, 100 - pp - fp) : 0;

    $("#macro-chart").style.setProperty("--protein", pp + "%");
    $("#macro-chart").style.setProperty("--fat", fp + "%");
    $("#protein-value").textContent = `${dec(t.p)} г (${pp}%)`;
    $("#fat-value").textContent = `${dec(t.f)} г (${fp}%)`;
    $("#carbs-value").textContent = `${dec(t.c)} г (${cp}%)`;

    const notes = [];
    if (top) notes.push(`🔥 Найкалорійніше: ${esc(top.name)} (${int(top.k)} ккал)`);
    if (cheap) notes.push(`💰 Найвигідніше: ${esc(cheap.name)} (${money(cheap.v)} за 1000 ккал)`);
    if (unknownWeight) notes.push(`⚠ У ${unknownWeight} поз. невідома вага — введи її в рядку, щоб врахувати.`);
    $("#calc-notes").innerHTML = notes.join("<br>");
}

/* ---------- події списку ---------- */

$("#food-list").addEventListener("click", e => {
    const btn = e.target.closest("[data-act]");
    if (!btn) return;
    const id = btn.closest(".food-item").dataset.id;
    const it = items.find(i => String(i.id) === id);
    if (!it) return;

    if (btn.dataset.act === "remove") items = items.filter(i => i !== it);
    if (btn.dataset.act === "plus") it.qty = Math.round((it.qty + it.step) * 100) / 100;
    if (btn.dataset.act === "minus") {
        it.qty = Math.round((it.qty - it.step) * 100) / 100;
        if (it.qty <= 0) items = items.filter(i => i !== it);
    }
    persist();
});

$("#food-list").addEventListener("change", e => {
    const input = e.target.closest(".grams-input");
    if (!input) return;
    const it = items.find(i => String(i.id) === input.dataset.id);
    const g = Number(input.value);
    if (it && g > 0) { it.grams = g; it.label = g + " г"; persist(); }
});

$("#reset-foods").addEventListener("click", () => { items = []; persist(); });

$("#norm").value = load(NORM_KEY, 2000);
$("#norm").addEventListener("input", () => { save(NORM_KEY, Number($("#norm").value) || 2000); updateTotals(); });

/* ---------- пошук товару для додавання ---------- */

const suggest = $("#food-suggest");

const stem = w => w.length > 4 ? w.slice(0, -1) : w;   // молоко → молок (молока, молоку…)

/* релевантність: 0 — назва починається зі слова, 1 — слово на початку іншого слова, 2 — десь усередині */
function searchCatalog(query, limit) {

    const words = query.trim().toLocaleLowerCase("uk-UA").split(/\s+/).filter(Boolean).map(stem);

    if (!words.length) return [];

    const found = [];

    for (const x of catalog) {

        if (!x.a.known) continue;

        const name = x.p.name.toLocaleLowerCase("uk-UA");
        let score = 0, ok = true;

        words.forEach((w, i) => {
            const idx = name.indexOf(w);
            if (idx === -1) { ok = false; return; }
            const atWord = idx === 0 || /[^а-яіїєґa-z0-9]/.test(name[idx - 1]);
            const s = idx === 0 ? 0 : atWord ? 1 : 2;
            score = Math.max(score, i === 0 ? s : Math.min(s, 1));
        });

        if (ok) found.push({ ...x, score });
    }

    found.sort((a, b) => a.score - b.score || a.p.name.length - b.p.name.length);

    return found.slice(0, limit);
}

$("#food-search").addEventListener("input", () => {

    const query = $("#food-search").value;

    if (!query.trim()) { suggest.hidden = true; return; }

    const found = searchCatalog(query, 8);

    suggest.innerHTML = found.length
        ? found.map(({ p, a }) => `
            <li data-id="${esc(p.id)}">
                ${thumb(p.image, a.emoji)}
                <span class="sg-name"><b>${esc(p.name)}</b><small>${esc(p.store)} · ${int(a.per100.k)} ккал · Б ${dec(a.per100.p)} Ж ${dec(a.per100.f)} В ${dec(a.per100.c)} /100 г${a.pack ? " · ≈" + int(a.pack.k) + " ккал/" + esc(a.label) : ""} · ${money(p.price || 0)}</small></span>
                <em>+</em>
            </li>`).join("")
        : `<li class="sg-empty">Такого товару немає в каталозі (або невідома калорійність)</li>`;

    suggest.hidden = false;
});

suggest.addEventListener("click", e => {
    const li = e.target.closest("li[data-id]");
    if (!li) return;
    const entry = byId.get(li.dataset.id);
    if (entry) addProduct(entry.p, entry.a);
    suggest.hidden = true;
    $("#food-search").value = "";
});

document.addEventListener("click", e => {
    if (!e.target.closest(".food-search")) suggest.hidden = true;
});

/* ---------- популярні продукти ---------- */

const POPULAR = [
    "молоко|молока", "хліб|батон|багет", "яйця|яйце", "куряче філе|філе куряче|філе курячого|курка|курятина|курчат",
    "гречка|крупа гречана", "рис", "картопля", "банани?", "яблука|яблуко", "сир(?!ок)", "кефір", "сметана",
    "макарони|спагеті", "морква", "огірки", "помідори", "вівсянка|пластівці вівсяні|геркулес", "масло",
    "сосиски", "ковбаса", "цибуля", "цукор"
].map(a => new RegExp("^(" + a + ")(?![а-яіїєґ])", "i"));

function renderPopular() {

    const picks = [];

    POPULAR.forEach(re => {
        const hit = catalog
            .filter(x => x.a.known && re.test(x.p.name.trim().toLocaleLowerCase("uk-UA")))
            .sort((a, b) => a.p.name.length - b.p.name.length)[0];
        if (hit && !picks.includes(hit)) picks.push(hit);
    });

    $("#popular-box").hidden = picks.length === 0;

    $("#popular-list").innerHTML = picks.slice(0, 12).map(({ p, a }) => `
        <li data-id="${esc(p.id)}" title="Додати до розрахунку">
            ${thumb(p.image, a.emoji)}
            <span class="sg-name"><b>${esc(p.name)}</b><small>${int(a.per100.k)} ккал/100 г · ${money(p.price || 0)}</small></span>
            <em>+</em>
        </li>`).join("");
}

$("#popular-list").addEventListener("click", e => {
    const li = e.target.closest("li[data-id]");
    const entry = li && byId.get(li.dataset.id);
    if (entry) addProduct(entry.p, entry.a);
});

/* ---------- підбір за поживністю ---------- */

const RANK_PAGE = 12;
let rankPage = 1;

/* ₴ за 100 г чистого білка */
function proteinCost(x) {
    const p = x.a.per100.p;
    return x.a.grams && x.p.price && p >= 2 ? (x.p.price / x.a.grams * 100) / p * 100 : null;
}

const SORTS = {
    cheap: { m: x => x.a.per1000,      dir: 1,  fmt: v => money(v) + " / 1000 ккал" },
    pcost: { m: proteinCost,           dir: 1,  fmt: v => money(v) + " / 100 г білка" },
    pdesc: { m: x => x.a.per100.p,     dir: -1, fmt: v => dec(v) + " г білка" },
    fasc:  { m: x => x.a.per100.f,     dir: 1,  fmt: v => dec(v) + " г жирів" },
    fdesc: { m: x => x.a.per100.f,     dir: -1, fmt: v => dec(v) + " г жирів" },
    casc:  { m: x => x.a.per100.c,     dir: 1,  fmt: v => dec(v) + " г вуглеводів" },
    cdesc: { m: x => x.a.per100.c,     dir: -1, fmt: v => dec(v) + " г вуглеводів" },
    kasc:  { m: x => x.a.per100.k > 0 ? x.a.per100.k : null, dir: 1,  fmt: v => int(v) + " ккал" },
    kdesc: { m: x => x.a.per100.k,     dir: -1, fmt: v => int(v) + " ккал" }
};

const PRESETS = {
    protein: { sort: "pdesc", f: { "p-min": 15 } },
    lowfat:  { sort: "fasc",  f: { "f-max": 3, "k-min": 1 } },
    lowcarb: { sort: "casc",  f: { "c-max": 5, "k-min": 1 } },
    light:   { sort: "kasc",  f: { "k-max": 80, "k-min": 1 } },
    pcost:   { sort: "pcost", f: { "p-min": 10 } },
    energy:  { sort: "cheap", f: { "k-min": 250 } }
};

function numField(id) {
    const v = $("#" + id).value;
    return v === "" ? null : Number(v);
}

function inRange(v, lo, hi) {
    return (lo === null || v >= lo) && (hi === null || v <= hi);
}

function renderRank() {

    const sort = SORTS[$("#rank-sort").value];
    const name = $("#nf-name").value.trim().toLocaleLowerCase("uk-UA");
    const store = $("#nf-store").value;

    const range = {
        k: [numField("nf-k-min"), numField("nf-k-max")],
        p: [numField("nf-p-min"), numField("nf-p-max")],
        f: [numField("nf-f-min"), numField("nf-f-max")],
        c: [numField("nf-c-min"), numField("nf-c-max")]
    };
    const price = [numField("nf-price-min"), numField("nf-price-max")];

    const rows = [];

    for (const x of catalog) {

        if (!x.a.known) continue;
        if (store && x.p.store !== store) continue;
        if (name && !x.p.name.toLocaleLowerCase("uk-UA").includes(name)) continue;

        const n = x.a.per100;
        if (!inRange(n.k, ...range.k) || !inRange(n.p, ...range.p) ||
            !inRange(n.f, ...range.f) || !inRange(n.c, ...range.c)) continue;
        if (!inRange(x.p.price || 0, ...price)) continue;

        const m = sort.m(x);
        if (m == null) continue;

        rows.push({ x, m });
    }

    rows.sort((a, b) => (a.m - b.m) * sort.dir || a.x.p.name.length - b.x.p.name.length);

    const pages = Math.max(1, Math.ceil(rows.length / RANK_PAGE));
    if (rankPage > pages) rankPage = pages;

    const start = (rankPage - 1) * RANK_PAGE;

    $("#rank-meta").textContent = rows.length
        ? `Знайдено ${int(rows.length)} товарів`
        : "Нічого не знайдено — послабте фільтри.";

    $("#rank-list").style.counterReset = "rank " + start;

    $("#rank-list").innerHTML = rows.slice(start, start + RANK_PAGE).map(({ x, m }) => `
        <li data-id="${esc(x.p.id)}">
            ${thumb(x.p.image, x.a.emoji)}
            <span class="food-info">
                <strong title="${esc(x.p.name)}">${esc(x.p.name)}</strong>
                <small>${esc(x.p.store)} · ${money(x.p.price || 0)}</small>
                <span class="macro-chips">
                    <i class="mc k">🔥 ${int(x.a.per100.k)}</i>
                    <i class="mc p">Б ${dec(x.a.per100.p)}</i>
                    <i class="mc f">Ж ${dec(x.a.per100.f)}</i>
                    <i class="mc c">В ${dec(x.a.per100.c)}</i>
                </span>
            </span>
            <b>${sort.fmt(m)}</b>
            <button type="button" class="add-food-button">Додати</button>
        </li>`).join("");

    $("#rank-pager").innerHTML = pages > 1 ? `
        <button type="button" class="page-btn" data-page="${rankPage - 1}" ${rankPage === 1 ? "disabled" : ""}>‹ Назад</button>
        <span>Сторінка ${rankPage} із ${pages}</span>
        <button type="button" class="page-btn" data-page="${rankPage + 1}" ${rankPage === pages ? "disabled" : ""}>Далі ›</button>` : "";
}

function fillStores() {
    const stores = [...new Set(catalog.map(x => x.p.store).filter(Boolean))].sort((a, b) => a.localeCompare(b, "uk"));
    $("#nf-store").innerHTML = '<option value="">Усі магазини</option>' +
        stores.map(s => `<option value="${esc(s)}">${esc(s)}</option>`).join("");
}

function resetFilters() {
    document.querySelectorAll(".nf-grid input, .nf-grid select").forEach(el => { el.value = el.tagName === "SELECT" ? el.options[0].value : ""; });
}

$(".rank-panel").addEventListener("input", () => { rankPage = 1; renderRank(); });

$("#nf-reset").addEventListener("click", () => { resetFilters(); rankPage = 1; renderRank(); });

document.querySelector(".preset-row").addEventListener("click", e => {
    const btn = e.target.closest("[data-preset]");
    if (!btn) return;
    const preset = PRESETS[btn.dataset.preset];
    resetFilters();
    $("#rank-sort").value = preset.sort;
    Object.entries(preset.f).forEach(([key, v]) => { $("#nf-" + key).value = v; });
    document.querySelectorAll(".preset-chip").forEach(c => c.classList.toggle("active", c === btn));
    rankPage = 1;
    renderRank();
});

$("#rank-pager").addEventListener("click", e => {
    const btn = e.target.closest("[data-page]");
    if (!btn || btn.disabled) return;
    rankPage = Number(btn.dataset.page);
    renderRank();
    $(".rank-panel").scrollIntoView({ behavior: "smooth", block: "start" });
});

$("#rank-list").addEventListener("click", e => {
    const li = e.target.closest("li[data-id]");
    if (!li || !e.target.closest(".add-food-button")) return;
    const entry = byId.get(li.dataset.id);
    if (entry) addProduct(entry.p, entry.a);
});

/* ---------- каталог ---------- */

const DEMO = [
    { id: "d1", name: "Молоко 2,5% 900 г", category: "Молочні", brand: "Молочні · шт", store: "АТБ", price: 42 },
    { id: "d2", name: "Банан", category: "Фрукти", brand: "кг · Фрукти", store: "Сільпо", price: 52 },
    { id: "d3", name: "Гречка 800 г", category: "Бакалія", brand: "Бакалія · шт", store: "АТБ", price: 64 },
    { id: "d4", name: "Яйця курячі 10 шт.", category: "Яйця", brand: "Яйця · шт", store: "Сільпо", price: 59.9 },
    { id: "d5", name: "Куряче філе 1 кг", category: "М'ясо", brand: "М'ясо · кг", store: "АТБ", price: 159 }
];

async function loadCatalog() {

    let list = DEMO, live = false;

    try {
        const res = await fetch("/api/products", { cache: "no-store" });
        const data = res.ok ? await res.json() : null;
        if (data && Array.isArray(data.products) && data.products.length) { list = data.products; live = true; }
    } catch (e) { /* демо-товари */ }

    catalog = list.map(p => ({ p, a: Nutrition.analyze(p) }));
    byId = new Map(catalog.map(x => [String(x.p.id), x]));

    const known = catalog.filter(x => x.a.known).length;
    $("#catalog-note").textContent = live
        ? `Каталог: ${int(catalog.length)} товарів, для ${int(known)} відома калорійність · значення приблизні`
        : "Каталог недоступний — показано демонстраційні товари · значення приблизні";

    fillStores();
    renderRank();
    renderPopular();
}

$("#top-search").addEventListener("keydown", e => {
    if (e.key === "Enter") window.location.href = "search.html";
});

$("#today-date").textContent = new Date().toLocaleDateString("uk-UA", { day: "numeric", month: "long" });

renderItems();
loadCatalog();
