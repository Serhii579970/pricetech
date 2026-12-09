
// =================================
// 1. ЗНАХОДИМО ЕЛЕМЕНТИ
// =================================

const startButton = document.querySelector("#start-button");
const moreButton = document.querySelector("#more-button");

const registerButton = document.querySelector(".register-button");
const loginButton = document.querySelector(".login-button");

const accessModal = document.querySelector("#access-modal");
const modalClose = document.querySelector("#modal-close");


// =================================
// 2. КНОПКА "ПОЧАТИ ЗАРАЗ"
// =================================

if (startButton && accessModal) {
    startButton.addEventListener("click", function () {
        accessModal.classList.add("active");
    });
}


// =================================
// 3. ЗАКРИТТЯ МОДАЛЬНОГО ВІКНА
// =================================

if (modalClose && accessModal) {

    modalClose.addEventListener("click", function () {
        accessModal.classList.remove("active");
    });

    accessModal.addEventListener("click", function (event) {
        if (event.target === accessModal) {
            accessModal.classList.remove("active");
        }
    });

    document.addEventListener("keydown", function (event) {
        if (event.key === "Escape") {
            accessModal.classList.remove("active");
        }
    });
}


// =================================
// 4. КНОПКА "ДІЗНАТИСЯ БІЛЬШЕ"
// =================================

if (moreButton) {
    moreButton.addEventListener("click", function () {
        document.querySelector("#how-it-works").scrollIntoView({
            behavior: "smooth"
        });
    });
}


// =================================
// 5. КНОПКА РЕЄСТРАЦІЇ
// =================================

if (registerButton) {
    registerButton.addEventListener("click", function () {
        window.location.href = "register.html";
    });
}


// =================================
// 6. КНОПКА ВХОДУ
// =================================

if (loginButton) {
    loginButton.addEventListener("click", function () {
        window.location.href = "login.html";
    });
}


// =================================
// 7. АКТИВНЕ МЕНЮ
// =================================

const navigationLinks = document.querySelectorAll(".nav-link");

navigationLinks.forEach(function (link) {
    link.addEventListener("click", function () {

        navigationLinks.forEach(function (item) {
            item.classList.remove("active");
        });

        link.classList.add("active");

    });
});


console.log("PriceTech успішно завантажено!");
