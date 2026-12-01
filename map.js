// PriceTech — карта магазинів (Google Maps + база storesDB.js / citiesDB.js)

let map;
let markers = [];
let markerCluster = null;
let infoWindow;
let userMarker = null;
let userCoords = null;
let isGeoActive = false;
let currentStores = [];
let renderedCount = 0;
const LIST_STEP = 100;

const cityInput = document.getElementById("citySearch");
const nameInput = document.getElementById("nameSearch");
const clearSearch = document.getElementById("clear-search");
const autocompleteList = document.getElementById("autocompleteList");
const storesListContainer = document.getElementById("storesList");
const geoBtn = document.getElementById("geoBtn");
const geoBtnText = document.getElementById("geoBtnText");
const visibleCount = document.getElementById("visible-count");
const topLocationText = document.getElementById("top-location-text");

const defaultCenter = { lat: 48.3794, lng: 31.1656 };
const defaultZoom = 6;

const DARK_MAP_STYLE = [
    { elementType: "geometry", stylers: [{ color: "#142b43" }] },
    { elementType: "labels.text.fill", stylers: [{ color: "#9db2c8" }] },
    { elementType: "labels.text.stroke", stylers: [{ color: "#0b192d" }] },
    { featureType: "road", elementType: "geometry", stylers: [{ color: "#1d3a57" }] },
    { featureType: "road", elementType: "geometry.stroke", stylers: [{ color: "#0b192d" }] },
    { featureType: "poi", stylers: [{ visibility: "off" }] },
    { featureType: "poi.park", elementType: "geometry", stylers: [{ visibility: "on" }, { color: "#14403a" }] },
    { featureType: "transit", stylers: [{ visibility: "off" }] },
    { featureType: "water", elementType: "geometry", stylers: [{ color: "#0a1a30" }] },
    { featureType: "administrative", elementType: "geometry.stroke", stylers: [{ color: "#2a4663" }] }
];

function esc(value) {
    return String(value ?? "").replace(/[&<>"']/g, c => (
        { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
    ));
}

function chainBadge(name) {
    const n = name.toLowerCase();
    if (n.includes("атб")) return { cls: "logo-atb", text: "АТБ" };
    if (n.includes("сільпо") || n.includes("silpo")) return { cls: "logo-silpo", text: "С" };
    if (n.includes("varus")) return { cls: "logo-varus", text: "V" };
    if (n.includes("ашан")) return { cls: "logo-aushan", text: "А" };
    return { cls: "", text: name.charAt(0).toUpperCase() };
}

function formatKm(km) {
    return km.toFixed(1).replace(".", ",") + " км";
}

/* ---------- Ініціалізація карти (callback для Google Maps) ---------- */

function initMap() {
    const mapElement = document.getElementById("map");
    if (!mapElement) return;

    map = new google.maps.Map(mapElement, {
        center: defaultCenter,
        zoom: defaultZoom,
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: false,
        styles: DARK_MAP_STYLE
    });

    infoWindow = new google.maps.InfoWindow();
    applyFilters(false);
}
window.initMap = initMap;

/* ---------- Фільтри ---------- */

function selectCity(city) {
    cityInput.value = city;
    autocompleteList.style.display = "none";
    applyFilters(false);

    if (!city && !nameInput.value.trim() && map) {
        map.setCenter(defaultCenter);
        map.setZoom(defaultZoom);
    }
}

function applyFilters(onlyNearest = false) {
    if (!map) return;

    const cityFilter = cityInput.value.trim().toLowerCase();
    const nameFilter = nameInput.value.trim().toLowerCase();

    let result = storesDB.map(store => {
        if (userCoords) {
            return { ...store, distance: calculateDistance(userCoords.lat, userCoords.lng, store.lat, store.lng) };
        }
        return { ...store };
    });

    if (cityFilter) result = result.filter(s => s.city.toLowerCase() === cityFilter);
    if (nameFilter) result = result.filter(s => s.name.toLowerCase().includes(nameFilter));

    if (onlyNearest && userCoords) {
        result.sort((a, b) => a.distance - b.distance);
        result = result.slice(0, 10);
    }

    renderStores(result, onlyNearest);
}

/* ---------- Список + маркери ---------- */

function buildStoreCard(store, index, highlightNearest) {
    const badge = chainBadge(store.name);
    const isNearest = highlightNearest && index === 0;
    const card = document.createElement("article");
    card.className = "store-card";
    card.innerHTML = `
        <div class="store-logo ${badge.cls}">${esc(badge.text)}</div>
        <div class="store-details">
            <h3>${esc(store.name)}</h3>
            <p>${esc(store.city)}, ${esc(store.address)}</p>
            ${store.distance !== undefined ? `<span>● ${formatKm(store.distance)} від вас${isNearest ? " · найближчий" : ""}</span>` : ""}
            <a class="route-button" target="_blank" rel="noopener"
               href="https://www.google.com/maps/dir/?api=1&destination=${store.lat},${store.lng}">Прокласти маршрут →</a>
        </div>
    `;
    return card;
}

function appendListChunk() {
    const old = document.getElementById("show-more-stores");
    if (old) old.remove();

    const end = Math.min(renderedCount + LIST_STEP, currentStores.length);
    for (let i = renderedCount; i < end; i++) {
        const { card, marker, infoContent } = currentStores[i].ui;
        storesListContainer.appendChild(card);
    }
    renderedCount = end;

    if (renderedCount < currentStores.length) {
        const more = document.createElement("button");
        more.id = "show-more-stores";
        more.type = "button";
        more.className = "sort-button show-more";
        more.textContent = `Показати ще (${currentStores.length - renderedCount})`;
        more.addEventListener("click", appendListChunk);
        storesListContainer.appendChild(more);
    }
}

function renderStores(storesToRender, highlightNearest = false) {
    storesListContainer.innerHTML = "";
    clearMarkers();
    currentStores = storesToRender;
    renderedCount = 0;
    visibleCount.textContent = storesToRender.length;

    if (storesToRender.length === 0) {
        storesListContainer.innerHTML = '<div class="no-stores">За вашим запитом магазинів не знайдено.</div>';
        return;
    }

    const bounds = new google.maps.LatLngBounds();
    let nearestData = null;

    storesToRender.forEach((store, index) => {
        const card = buildStoreCard(store, index, highlightNearest);

        const marker = new google.maps.Marker({
            position: { lat: store.lat, lng: store.lng },
            map: map,
            title: store.name
        });
        markers.push(marker);
        bounds.extend(marker.getPosition());

        const infoContent = `
            <div style="color:#10243b;font-family:Arial,sans-serif;max-width:220px">
                <h4 style="margin:0 0 4px;font-size:14px">${esc(store.name)}</h4>
                <p style="margin:0 0 6px;font-size:12px">${esc(store.city)}, ${esc(store.address)}</p>
                ${store.distance !== undefined ? `<p style="margin:0 0 6px;font-size:12px">Відстань: ~${formatKm(store.distance)}</p>` : ""}
                <a href="https://www.google.com/maps/dir/?api=1&destination=${store.lat},${store.lng}" target="_blank" rel="noopener"
                   style="color:#0a8f64;font-weight:bold;font-size:12px">Прокласти маршрут →</a>
            </div>`;

        store.ui = { card, marker, infoContent };

        marker.addListener("click", () => openStoreInfo(marker, infoContent, card));
        card.addEventListener("click", event => {
            if (event.target.closest(".route-button")) return;
            map.panTo(marker.getPosition());
            map.setZoom(16);
            openStoreInfo(marker, infoContent, card);
        });

        if (highlightNearest && index === 0) nearestData = { marker, infoContent, card };
    });

    appendListChunk();

    if (typeof markerClusterer !== "undefined" && markerClusterer.MarkerClusterer) {
        markerCluster = new markerClusterer.MarkerClusterer({
            map: map,
            markers: markers,
            renderer: {
                render: ({ count, position }) => new google.maps.Marker({
                    position,
                    icon: {
                        path: google.maps.SymbolPath.CIRCLE,
                        scale: 20,
                        fillColor: "#19e99b",
                        fillOpacity: 0.95,
                        strokeColor: "#06150f",
                        strokeWeight: 3
                    },
                    label: { text: String(count), color: "#06150f", fontSize: "14px", fontWeight: "bold" },
                    title: `Магазинів у цій зоні: ${count}`,
                    zIndex: Number(google.maps.Marker.MAX_ZINDEX) + count
                })
            }
        });
    }

    if (highlightNearest && nearestData && userMarker) {
        const nb = new google.maps.LatLngBounds();
        nb.extend(userMarker.getPosition());
        nb.extend(nearestData.marker.getPosition());
        map.fitBounds(nb);
        openStoreInfo(nearestData.marker, nearestData.infoContent, nearestData.card);
    } else if (storesToRender.length > 1) {
        map.fitBounds(bounds);
    } else {
        map.setCenter(bounds.getCenter());
        map.setZoom(14);
    }
}

function openStoreInfo(marker, content, card) {
    infoWindow.setContent(content);
    infoWindow.open(map, marker);

    document.querySelectorAll(".store-card.selected").forEach(el => el.classList.remove("selected"));
    if (card) {
        card.classList.add("selected");
        card.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
}

function clearMarkers() {
    if (markerCluster) {
        markerCluster.clearMarkers();
        markerCluster = null;
    }
    markers.forEach(m => m.setMap(null));
    markers = [];
}

/* ---------- Відстань (формула гаверсинуса, км) ---------- */

function calculateDistance(lat1, lng1, lat2, lng2) {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) ** 2 +
        Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLng / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/* ---------- Геолокація ---------- */

function setGeoButton(active) {
    geoBtnText.textContent = active ? "Скинути геолокацію" : "Моє місцезнаходження";
    geoBtn.querySelector("span").textContent = active ? "✕" : "◎";
}

geoBtn.addEventListener("click", () => {
    if (isGeoActive) {
        resetLocationAndFilters();
        return;
    }

    if (!navigator.geolocation) {
        handleLocationError(false);
        return;
    }

    geoBtnText.textContent = "Визначаємо локацію...";
    geoBtn.disabled = true;

    navigator.geolocation.getCurrentPosition(
        position => {
            userCoords = { lat: position.coords.latitude, lng: position.coords.longitude };
            isGeoActive = true;

            cityInput.value = "";
            autocompleteList.style.display = "none";

            if (userMarker) userMarker.setMap(null);
            userMarker = new google.maps.Marker({
                position: userCoords,
                map: map,
                icon: {
                    path: google.maps.SymbolPath.CIRCLE,
                    scale: 8,
                    fillColor: "#11baff",
                    fillOpacity: 1,
                    strokeColor: "#ffffff",
                    strokeWeight: 2
                },
                title: "Ви знаходитесь тут"
            });

            if (topLocationText) topLocationText.textContent = "Визначено за геолокацією";

            applyFilters(true);
            setGeoButton(true);
            geoBtn.disabled = false;
        },
        () => handleLocationError(true),
        { enableHighAccuracy: true, timeout: 10000 }
    );
});

function resetLocationAndFilters() {
    isGeoActive = false;
    userCoords = null;
    cityInput.value = "";
    nameInput.value = "";
    autocompleteList.style.display = "none";

    if (userMarker) {
        userMarker.setMap(null);
        userMarker = null;
    }
    if (infoWindow) infoWindow.close();
    if (topLocationText) topLocationText.textContent = "Місцезнаходження не підключено";

    setGeoButton(false);
    applyFilters(false);
    map.setCenter(defaultCenter);
    map.setZoom(defaultZoom);
}

function handleLocationError(browserHasGeolocation) {
    setGeoButton(false);
    geoBtn.disabled = false;
    alert(browserHasGeolocation
        ? "Помилка: доступ до геолокації відхилено. Дозвольте доступ у налаштуваннях браузера."
        : "Помилка: ваш браузер не підтримує геолокацію.");
}

/* ---------- Пошук за назвою та містом ---------- */

nameInput.addEventListener("input", () => applyFilters(false));

clearSearch.addEventListener("click", () => {
    nameInput.value = "";
    applyFilters(false);
    nameInput.focus();
});

function showCityDropdown(filterText = "") {
    const val = filterText.trim().toLowerCase();
    autocompleteList.innerHTML = "";

    const matched = val ? citiesDB.filter(c => c.toLowerCase().startsWith(val)) : citiesDB;

    if (matched.length === 0) {
        autocompleteList.style.display = "none";
        return;
    }

    autocompleteList.style.display = "block";
    matched.forEach(city => {
        const li = document.createElement("li");
        li.textContent = city;
        li.addEventListener("click", () => selectCity(city));
        autocompleteList.appendChild(li);
    });
}

cityInput.addEventListener("focus", function () { showCityDropdown(this.value); });

cityInput.addEventListener("input", function () {
    const val = this.value.trim();
    showCityDropdown(val);
    if (!val) applyFilters(false);
});

document.addEventListener("click", e => {
    if (e.target !== cityInput && e.target !== autocompleteList) {
        autocompleteList.style.display = "none";
    }
});

/* ---------- Верхній пошук -> сторінка пошуку товарів ---------- */

const topSearch = document.getElementById("top-search");
if (topSearch) {
    topSearch.addEventListener("keydown", event => {
        if (event.key === "Enter") window.location.href = "search.html";
    });
}
