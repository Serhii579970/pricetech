
import { supabase } from "./supabase.js";

// Сторінки, доступні лише авторизованим користувачам
const { data, error } = await supabase.auth.getUser();

if (error || !data.user) {
    const currentPage =
        window.location.pathname.split("/").pop();

    const allowedPages = [
        "shopping-list.html",
        "analytics.html",
        "notifications.html",
        "calories.html"
    ];

    const nextPage = allowedPages.includes(currentPage)
        ? currentPage
        : "search.html";

    window.location.replace(
        "login.html?next=" + encodeURIComponent(nextPage)
    );
} else {
    document.body.style.visibility = "visible";
}
