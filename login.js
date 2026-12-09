
import { supabase } from "./supabase.js";

const loginForm = document.getElementById("login-form");
const loginButton = document.getElementById("login-button");
const message = document.getElementById("login-message");

loginForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    message.textContent = "";
    message.style.color = "#ff7777";

    loginButton.disabled = true;
    loginButton.textContent = "Вхід...";

    try {
        const { data, error } = await supabase.auth.signInWithPassword({
            email: email,
            password: password
        });

        if (error) {
            throw error;
        }

        message.style.color = "#20ed9a";
        message.textContent = "Вітаємо! Вхід успішний.";

        // Після успішного входу переходимо на головну сторінку
        setTimeout(() => {
            window.location.href = "search.html";
        }, 1200);

    } catch (error) {
        message.style.color = "#ff7777";

        if (error.message === "Invalid login credentials") {
            message.textContent = "Неправильна електронна пошта або пароль.";
        } else {
            message.textContent = "Помилка входу: " + error.message;
        }

    } finally {
        loginButton.disabled = false;
        loginButton.innerHTML = 'Увійти <span>→</span>';
    }
});
