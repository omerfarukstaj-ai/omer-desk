document.addEventListener("DOMContentLoaded", () => {
    const searchInput = document.getElementById("searchInput");
    const themeButton = document.getElementById("themeButton");
    const categoryCards = document.querySelectorAll(".category-card");
    const featuredTools = document.querySelectorAll(".featured-tool");
    const menuLinks = document.querySelectorAll(".menu a");

    // ARAMA: KATEGORİLER VE EKLENMİŞ ARAÇLAR
    if (searchInput) {
        searchInput.addEventListener("input", () => {
            const searchText = searchInput.value.toLocaleLowerCase("tr").trim();

            categoryCards.forEach(card => {
                const text = card.innerText.toLocaleLowerCase("tr");
                card.style.display = text.includes(searchText) ? "" : "none";
            });

            featuredTools.forEach(tool => {
                const text = tool.innerText.toLocaleLowerCase("tr");
                tool.style.display = text.includes(searchText) ? "flex" : "none";
            });
        });
    }

    // KATEGORİ SEÇİMİ
    categoryCards.forEach(card => {
        card.addEventListener("click", () => {
            const categoryName = card.querySelector("h3").innerText;
            if (searchInput) {
                searchInput.value = categoryName;
                searchInput.dispatchEvent(new Event("input"));
                searchInput.focus();
            }
        });
    });

    // SOL MENÜ
    menuLinks.forEach(link => {
        link.addEventListener("click", event => {
            event.preventDefault();
            menuLinks.forEach(item => item.classList.remove("active"));
            link.classList.add("active");

            const menuName = link.innerText.trim();
            if (menuName === "Ana Sayfa" && searchInput) {
                searchInput.value = "";
                searchInput.dispatchEvent(new Event("input"));
                window.scrollTo({ top: 0, behavior: "smooth" });
            } else if (menuName === "Tasarım" && searchInput) {
                searchInput.value = "HEX";
                searchInput.dispatchEvent(new Event("input"));
            } else if (menuName === "Fotoğraf" && searchInput) {
                searchInput.value = "Fotoğraf";
                searchInput.dispatchEvent(new Event("input"));
            }
        });
    });

    // TEMA DEĞİŞTİRME
    if (themeButton) {
        const savedTheme = localStorage.getItem("omerDeskTheme");
        if (savedTheme === "light") {
            document.body.classList.add("light-theme");
            themeButton.textContent = "☾";
        }

        themeButton.addEventListener("click", () => {
            document.body.classList.toggle("light-theme");
            const isLight = document.body.classList.contains("light-theme");
            localStorage.setItem("omerDeskTheme", isLight ? "light" : "dark");
            themeButton.textContent = isLight ? "☾" : "☼";
        });
    }
});
