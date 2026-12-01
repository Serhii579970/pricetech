
import { supabase } from "./supabase.js";

document.addEventListener("DOMContentLoaded", async () => {
    const photo = document.getElementById("profile-photo");
    const topAvatar = document.getElementById("top-avatar");
    const uploadInput = document.getElementById("avatar-upload");

    const editButton = document.getElementById("edit-profile");
    const dialog = document.getElementById("edit-dialog");
    const closeButton = document.getElementById("close-dialog");
    const cancelButton = document.getElementById("cancel-edit");
    const form = document.getElementById("profile-form");

    const nameInput = document.getElementById("name-input");
    const emailInput = document.getElementById("email-input");
    const note = document.getElementById("profile-note");
    const logoutButton = document.getElementById("logout-button");

    let currentUser = null;

    function showMessage(message) {
        note.textContent = message;
    }

    // Відображення даних профілю
    function renderProfile() {
        const fullName =
            currentUser.user_metadata?.full_name || "Користувач";

        const firstName = fullName.trim().split(/\s+/)[0];
        const email = currentUser.email || "";
        const avatar = currentUser.user_metadata?.avatar_url || "";

        document.getElementById("welcome-name").textContent = firstName;
        document.getElementById("profile-name").textContent = fullName;
        document.getElementById("profile-email").textContent = email;

        const initial =
            firstName.charAt(0).toLocaleUpperCase("uk-UA") || "К";

        if (avatar) {
            photo.style.backgroundImage = `url("${avatar}")`;
            topAvatar.style.backgroundImage = `url("${avatar}")`;

            photo.textContent = "";
            topAvatar.textContent = "";
        } else {
            photo.style.backgroundImage = "";
            topAvatar.style.backgroundImage = "";

            photo.textContent = initial;
            topAvatar.textContent = initial;
        }
    }

    // Перевірка авторизації
    const { data, error } = await supabase.auth.getUser();

    if (error || !data.user) {
        window.location.href = "login.html";
        return;
    }

   currentUser = data.user;
renderProfile();

showMessage("Профіль підключено до Supabase.");

// Показуємо профіль лише після завантаження справжніх даних
document.getElementById("profile-app").style.visibility = "visible";

    // Вихід з акаунта
    logoutButton.addEventListener("click", async () => {
        logoutButton.disabled = true;
        logoutButton.textContent = "Вихід...";

        try {
         const { error } = await supabase.auth.signOut();

if (error) throw error;

window.location.href = "index.html";

        } catch (error) {
            showMessage("Помилка виходу: " + error.message);
            logoutButton.disabled = false;
            logoutButton.textContent = "↪ Вийти з акаунта";
        }
    });

    // Відкриття редагування профілю
    editButton.addEventListener("click", () => {
        nameInput.value =
            currentUser.user_metadata?.full_name || "";

        emailInput.value = currentUser.email || "";
        emailInput.disabled = true;

        dialog.showModal();
    });

    function closeDialog() {
        dialog.close();
    }

    closeButton.addEventListener("click", closeDialog);
    cancelButton.addEventListener("click", closeDialog);

    // Збереження імені
    form.addEventListener("submit", async (event) => {
        event.preventDefault();

        const name = nameInput.value.trim();

        if (!name) {
            showMessage("Введи своє ім'я.");
            return;
        }

        const saveButton = form.querySelector(".primary-button");

        saveButton.disabled = true;
        saveButton.textContent = "Збереження...";

        try {
            const { data, error } = await supabase.auth.updateUser({
                data: {
                    full_name: name
                }
            });

            if (error) throw error;

            currentUser = data.user;
            renderProfile();

            showMessage("Ім'я успішно збережено!");
            closeDialog();

        } catch (error) {
            showMessage("Помилка збереження: " + error.message);

        } finally {
            saveButton.disabled = false;
            saveButton.textContent = "Зберегти зміни";
        }
    });

    // Завантаження аватара в Supabase Storage
    uploadInput.addEventListener("change", async () => {
        const file = uploadInput.files?.[0];

        if (!file) return;

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        if (!allowedTypes.includes(file.type)) {
            showMessage("Обери фото JPG, PNG або WebP.");
            uploadInput.value = "";
            return;
        }

        if (file.size > 2 * 1024 * 1024) {
            showMessage("Фото має бути не більшим за 2 МБ.");
            uploadInput.value = "";
            return;
        }

        uploadInput.disabled = true;
        showMessage("Завантажуємо фотографію...");

        try {
            const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");

            const filePath =
                `${currentUser.id}/${Date.now()}-${safeName}`;

            // Завантажуємо файл у bucket avatars
            const { error: uploadError } = await supabase.storage
                .from("avatars")
                .upload(filePath, file, {
                    contentType: file.type,
                    cacheControl: "3600",
                    upsert: false
                });

            if (uploadError) throw uploadError;

            // Отримуємо публічне посилання
            const { data: urlData } = supabase.storage
                .from("avatars")
                .getPublicUrl(filePath);

            const avatarUrl = urlData.publicUrl;

            // Зберігаємо посилання в даних користувача
            const { data, error } = await supabase.auth.updateUser({
                data: {
                    avatar_url: avatarUrl
                }
            });

            if (error) throw error;

            currentUser = data.user;
            renderProfile();

            showMessage("Фотографію успішно збережено!");

        } catch (error) {
            showMessage("Не вдалося завантажити фото: " + error.message);

        } finally {
            uploadInput.disabled = false;
            uploadInput.value = "";
        }
    });
});
