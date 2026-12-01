import { supabase } from "./supabase.js";

// Єдине відображення аватара PriceTech на всіх сторінках.
function getInitial(user) {
    const fullName = user?.user_metadata?.full_name?.trim();
    const source = fullName || user?.email || "";
    return source.charAt(0).toLocaleUpperCase("uk-UA") || "К";
}

function renderAvatars(user) {
    const avatarUrl = user?.user_metadata?.avatar_url || "";
    const initial = getInitial(user);

    document.querySelectorAll(".avatar, #account-link").forEach((element) => {
        if (user) {
            if (element.id === "account-link") {
                element.href = "profile.html";
                element.className = "avatar";
                element.setAttribute("aria-label", "Відкрити профіль");
                element.title = "Мій профіль";
            } else if (element instanceof HTMLAnchorElement) {
                element.href = "profile.html";
                element.setAttribute("aria-label", "Відкрити профіль");
                element.title = "Мій профіль";
            }

            element.textContent = avatarUrl ? "" : initial;
            element.style.backgroundImage = avatarUrl ? `url("${avatarUrl.replaceAll('"', '%22')}")` : "";
            element.classList.toggle("has-avatar", Boolean(avatarUrl));
            element.classList.remove("guest-avatar");
        } else {
            if (element.id === "account-link") {
                element.href = "login.html";
                element.className = "account-link";
                element.textContent = "Увійти";
                element.setAttribute("aria-label", "Увійти до акаунта");
                element.removeAttribute("title");
                element.style.backgroundImage = "";
                return;
            }

            if (element instanceof HTMLAnchorElement) {
                element.href = "login.html";
                element.setAttribute("aria-label", "Увійти або зареєструватися");
                element.title = "Увійти або зареєструватися";
            }
            element.textContent = "♙";
            element.style.backgroundImage = "";
            element.classList.remove("has-avatar");
            element.classList.add("guest-avatar");
        }
    });
}

async function initAvatars() {
    const { data, error } = await supabase.auth.getUser();
    renderAvatars(error ? null : data.user);
}

initAvatars();
supabase.auth.onAuthStateChange((_event, session) => {
    renderAvatars(session?.user || null);
});
