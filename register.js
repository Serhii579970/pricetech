
import { supabase } from "./supabase.js";

const registerForm = document.getElementById("register-form");
const registerButton = document.getElementById("register-button");
const message = document.getElementById("register-message");

registerForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const fullName = document.getElementById("full-name").value.trim();
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;
    const confirmPassword = document.getElementById("confirm-password").value;

    message.textContent = "";
    message.style.color = "#ff7777";

    if (password !== confirmPassword) {
        message.textContent = "Паролі не збігаються!";
        return;
    }

    if (password.length < 8) {
        message.textContent = "Пароль має містити щонайменше 8 символів.";
        return;
    }

    registerButton.disabled = true;
    registerButton.textContent = "Реєстрація...";

    try {
        const { data, error } = await supabase.auth.signUp({
            email,
            password,
            options: {
                data: {
                    full_name: fullName
                },
                emailRedirectTo: "http://127.0.0.1:5500/search.html"
            }
        });

        if (error) throw error;

        if (data.session) {
            message.style.color = "#20ed9a";
            message.textContent = "Реєстрація успішна! Переходимо до PriceTech...";

            setTimeout(() => {
                window.location.href = "search.html";
            }, 1200);

        } else {
            message.style.color = "#20ed9a";
            message.textContent =
                "Акаунт створено! Підтверди електронну пошту, а потім увійди до свого акаунту.";

            registerForm.reset();
        }

    } catch (error) {
        message.style.color = "#ff7777";
        message.textContent = "Помилка реєстрації: " + error.message;

    } finally {
        registerButton.disabled = false;
        registerButton.innerHTML = 'Зареєструватися <span>→</span>';
    }
});
