/* PriceTech: індикатор «Останнє оновлення», таймер до наступного оновлення і кнопка «Оновити».
   Додатковий файл для search.html — сам вставляє блок у заголовок сторінки поруч із лічильником товарів.
   Працює з /api/status та /api/refresh (див. autorefresh.py). Стилі — refresh-widget.css. */
(function () {
    "use strict";

    const counter = document.querySelector(".result-counter");
    if (!counter || !counter.parentNode) return;

    /* ---------- розмітка ---------- */
    const side = document.createElement("div");
    side.className = "heading-side";
    counter.parentNode.insertBefore(side, counter);
    side.appendChild(counter);

    const box = document.createElement("div");
    box.className = "update-box";
    box.innerHTML =
        '<span class="update-dot" aria-hidden="true"></span>' +
        '<div class="update-text" aria-live="polite">' +
        '  <small>Останнє оновлення</small>' +
        '  <strong class="update-time">—</strong>' +
        '</div>' +
        '<div class="update-text">' +
        '  <small>Наступне через</small>' +
        '  <strong class="update-countdown">—:—</strong>' +
        '</div>' +
        '<button type="button" class="update-button" title="Оновити ціни зараз">' +
        '  <span class="update-icon" aria-hidden="true">↻</span>' +
        '  <span class="update-label">Оновити</span>' +
        '</button>';
    side.appendChild(box);

    const note = document.createElement("div");
    note.className = "update-note";
    note.hidden = true;
    side.appendChild(note);

    const elTime = box.querySelector(".update-time");
    const elCount = box.querySelector(".update-countdown");
    const elLabel = box.querySelector(".update-label");
    const btn = box.querySelector(".update-button");

    /* ---------- стан ---------- */
    let st = null;          // остання відповідь /api/status
    let fetchedAt = 0;      // коли вона прийшла (мс)
    let seenUpdated = null; // яке «updated» ми вже підвантажили в каталог
    let lastPoll = 0;
    let polling = false;
    let offline = false;

    const pad = n => String(n).padStart(2, "0");

    function ago(sec) {
        if (sec < 60) return "щойно";
        const m = Math.floor(sec / 60);
        if (m < 60) return m + " хв тому";
        const h = Math.floor(m / 60);
        return h + " год " + (m % 60) + " хв тому";
    }

    function clock(iso) {
        const d = new Date(iso);
        if (isNaN(d)) return "—";
        let s = pad(d.getHours()) + ":" + pad(d.getMinutes());
        if (d.toDateString() !== new Date().toDateString()) {
            s = pad(d.getDate()) + "." + pad(d.getMonth() + 1) + " " + s;
        }
        return s;
    }

    function setNote(text) {
        note.hidden = !text;
        note.textContent = text || "";
    }

    /* ---------- відмальовування (щосекунди) ---------- */
    function render() {
        if (offline) {
            box.className = "update-box is-error";
            elTime.textContent = "немає зв’язку";
            elCount.textContent = "—:—";
            elLabel.textContent = "Оновити";
            btn.disabled = false;
            return;
        }
        if (!st) return;

        const elapsed = Math.floor((Date.now() - fetchedAt) / 1000);
        const running = st.running;

        box.className = "update-box" + (running ? " is-running" : "") + (st.error && !running ? " is-error" : "");

        if (st.updated) {
            const age = (st.age || 0) + elapsed;
            elTime.textContent = clock(st.updated) + " · " + ago(age);
        } else {
            elTime.textContent = "ще не оновлено";
        }

        if (running) {
            elCount.textContent = "оновлюється…";
        } else if (st.next_in == null) {
            elCount.textContent = "зараз";
        } else {
            const left = Math.max(0, st.next_in - elapsed);
            elCount.textContent = left === 0 ? "зараз" : pad(Math.floor(left / 60)) + ":" + pad(left % 60);
        }

        const cd = Math.max(0, (st.cooldown || 0) - elapsed);
        btn.disabled = running || cd > 0;
        elLabel.textContent = running ? "Оновлюється" : (cd > 0 ? "Оновити · " + cd + " с" : "Оновити");

        setNote(!running && st.error ? st.error : "");
    }

    /* ---------- запити до сервера ---------- */
    function apply(data) {
        st = data;
        fetchedAt = Date.now();
        offline = false;
        lastPoll = fetchedAt;

        /* дані на сервері змінились — підтягуємо їх у каталог без перезавантаження сторінки */
        if (data.updated && seenUpdated && data.updated !== seenUpdated && typeof window.loadProducts === "function") {
            window.loadProducts();
        }
        if (data.updated) seenUpdated = data.updated;
        render();
    }

    async function poll() {
        if (polling) return;
        polling = true;
        try {
            const res = await fetch("/api/status", { cache: "no-store" });
            if (!res.ok) throw new Error(res.status);
            apply(await res.json());
        } catch (e) {
            offline = true;
            render();
        } finally {
            polling = false;
            lastPoll = Date.now();
        }
    }

    async function refreshNow() {
        if (btn.disabled) return;
        btn.disabled = true;
        try {
            const res = await fetch("/api/refresh", { method: "POST", cache: "no-store" });
            const data = await res.json();
            if (data && typeof data === "object" && "running" in data) {
                /* 202 — запущено/вже йде, 429 — рано; у відповіді є свіжий статус */
                if (res.status === 202) data.running = true;
                apply(data);
            } else {
                throw new Error(res.status);
            }
        } catch (e) {
            offline = true;
            render();
        }
    }

    btn.addEventListener("click", refreshNow);

    /* ---------- таймер ---------- */
    setInterval(function () {
        render();
        if (!st && !offline) return;
        const since = Date.now() - lastPoll;
        const elapsed = st ? Math.floor((Date.now() - fetchedAt) / 1000) : 0;
        const due = st && !st.running && st.next_in != null && st.next_in - elapsed <= 0;
        /* під час оновлення питаємо кожні 2 с, коли час вийшов — кожні 10 с, інакше раз на хвилину */
        const every = (st && st.running) ? 2000 : (due ? 10000 : 60000);
        if (since >= every) poll();
    }, 1000);

    poll();
})();
