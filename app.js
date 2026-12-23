document.addEventListener("DOMContentLoaded", () => {
    const searchInput = document.getElementById("searchInput");
    const themeButton = document.getElementById("themeButton");
    const featuredTools = [...document.querySelectorAll(".featured-tool")];
    const categoryCards = [...document.querySelectorAll(".category-card")];
    const menuLinks = [...document.querySelectorAll(".menu a")];
    const featuredSection = document.querySelector(".featured-section");
    const categorySection = categoryCards[0]?.closest(".section");
    const categoryByPath = {
        "tools/design/": "design",
        "tools/image/": "image",
        "tools/video/": "video",
        "tools/pdf/": "pdf",
        "tools/developer/": "developer",
        "tools/calculator/": "calculator",
        "tools/daily/text-tools": "text",
        "tools/daily/text-to-speech": "text",
        "tools/daily/": "daily"
    };
    const labels = {
        design: "Tasarım", image: "Fotoğraf", video: "Video & Ses", pdf: "PDF & Belgeler",
        developer: "Geliştirici", calculator: "Hesaplayıcılar", text: "Metin Araçları", daily: "Günlük Araçlar"
    };
    const safeRead = key => { try { const value = JSON.parse(localStorage.getItem(key) || "[]"); return Array.isArray(value) ? value : []; } catch { return []; } };
    const safeWrite = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} };
    let currentView = "home";
    let currentCategory = "";
    let currentQuery = "";

    featuredTools.forEach((tool, index) => {
        const path = tool.getAttribute("href") || "";
        const category = Object.keys(categoryByPath).find(prefix => path.includes(prefix));
        tool.dataset.category = category ? categoryByPath[category] : "daily";
        tool.dataset.toolId = path;
        tool.dataset.search = tool.innerText.toLocaleLowerCase("tr");
        tool.style.position = "relative";
        const favorite = document.createElement("button");
        favorite.type = "button";
        favorite.className = "favorite-toggle";
        favorite.setAttribute("aria-label", "Favorilere ekle");
        favorite.title = "Favorilere ekle";
        favorite.textContent = "☆";
        favorite.addEventListener("click", event => {
            event.preventDefault();
            event.stopPropagation();
            const favorites = safeRead("omerDeskFavorites");
            const exists = favorites.includes(path);
            safeWrite("omerDeskFavorites", exists ? favorites.filter(item => item !== path) : [...favorites, path]);
            updateFavoriteButtons();
            render();
        });
        tool.appendChild(favorite);
        tool.addEventListener("click", () => {
            const recent = safeRead("omerDeskRecent").filter(item => item !== path);
            safeWrite("omerDeskRecent", [path, ...recent].slice(0, 12));
        });
    });

    function updateFavoriteButtons() {
        const favorites = safeRead("omerDeskFavorites");
        featuredTools.forEach(tool => {
            const button = tool.querySelector(".favorite-toggle");
            const active = favorites.includes(tool.dataset.toolId);
            button.textContent = active ? "★" : "☆";
            button.classList.toggle("is-favorite", active);
            button.setAttribute("aria-label", active ? "Favorilerden çıkar" : "Favorilere ekle");
            button.title = active ? "Favorilerden çıkar" : "Favorilere ekle";
        });
    }

    function render() {
        const favorites = safeRead("omerDeskFavorites");
        const recent = safeRead("omerDeskRecent");
        let visibleCount = 0;
        featuredTools.forEach(tool => {
            const id = tool.dataset.toolId;
            const matchesView =
                currentView === "favorites" ? favorites.includes(id) :
                currentView === "recent" ? recent.includes(id) :
                currentView === "all-tools" ? true :
                currentCategory ? tool.dataset.category === currentCategory : true;
            const matchesQuery = !currentQuery || tool.dataset.search.includes(currentQuery);
            const visible = matchesView && matchesQuery;
            tool.hidden = !visible;
            if (visible) visibleCount++;
        });
        categoryCards.forEach(card => {
            const text = card.innerText.toLocaleLowerCase("tr");
            card.hidden = Boolean(currentQuery) && !text.includes(currentQuery);
        });
        if (featuredSection) {
            featuredSection.hidden = currentView === "home" && !currentCategory && !currentQuery;
            const heading = featuredSection.querySelector("h2");
            const tag = featuredSection.querySelector(".welcome");
            if (heading) heading.textContent =
                currentView === "favorites" ? "Favori araçların" :
                currentView === "recent" ? "Son kullandığın araçlar" :
                currentCategory ? labels[currentCategory] + " araçları" : "Tüm araçlar";
            if (tag) tag.textContent =
                currentView === "favorites" ? "KAYDETTİKLERİN" :
                currentView === "recent" ? "GEÇMİŞ" :
                currentCategory ? "KATEGORİ" : "ARAÇ KÜTÜPHANESİ";
            const count = featuredSection.querySelector(".tool-count");
            if (count) count.textContent = visibleCount + " ARAÇ";
        }
        const noResults = document.getElementById("noToolsMessage");
        if (noResults) noResults.hidden = visibleCount > 0;
        if (categorySection) categorySection.hidden = currentView !== "home" || Boolean(currentCategory) || Boolean(currentQuery);
    }

    function setView(view, category = "") {
        currentView = view;
        currentCategory = category;
        menuLinks.forEach(link => {
            const active = link.dataset.view === view || (category && link.dataset.category === category);
            link.classList.toggle("active", Boolean(active));
        });
        currentQuery = "";
        if (searchInput) searchInput.value = "";
        render();
        if (featuredSection) featuredSection.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    menuLinks.forEach(link => link.addEventListener("click", event => {
        if (link.dataset.view) {
            event.preventDefault();
            setView(link.dataset.view);
            if (link.dataset.view === "home") window.scrollTo({ top: 0, behavior: "smooth" });
        } else if (link.dataset.category) {
            event.preventDefault();
            setView("category", link.dataset.category);
        }
        // Links without an in-page view/category action keep their normal href navigation.
    }));

    categoryCards.forEach(card => card.addEventListener("click", () => {
        const title = card.querySelector("h3")?.textContent.trim();
        const category = Object.keys(labels).find(key => labels[key] === title);
        if (category) setView("category", category);
    }));

    if (searchInput) searchInput.addEventListener("input", () => {
        currentView = "all-tools";
        currentCategory = "";
        currentQuery = searchInput.value.toLocaleLowerCase("tr").trim();
        menuLinks.forEach(link => link.classList.toggle("active", link.dataset.view === "all-tools"));
        render();
    });

    updateFavoriteButtons();
    render();

    // Keyboard shortcuts: Ctrl/Cmd+K searches; Escape clears; Alt+1/2/3 switches views.
    document.addEventListener("keydown", event => {
        const target = event.target;
        const typing = target && (target.matches("input, textarea, select") || target.isContentEditable);
        if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
            event.preventDefault();
            searchInput?.focus();
            searchInput?.select();
        } else if (event.key === "Escape" && document.activeElement === searchInput) {
            searchInput.value = "";
            currentQuery = "";
            render();
            searchInput.blur();
        } else if (event.altKey && !event.ctrlKey && !event.metaKey && !typing) {
            const view = {"1":"home","2":"favorites","3":"recent"}[event.key];
            if (view) { event.preventDefault(); setView(view); }
        }
    });

    if (themeButton) {
        let savedTheme = null;
        try { savedTheme = localStorage.getItem("omerDeskTheme"); } catch {}
        if (savedTheme === "light") {
            document.body.classList.add("light-theme");
            themeButton.textContent = "☾";
        }
        themeButton.addEventListener("click", () => {
            document.body.classList.toggle("light-theme");
            const isLight = document.body.classList.contains("light-theme");
            try { localStorage.setItem("omerDeskTheme", isLight ? "light" : "dark"); } catch {}
            themeButton.textContent = isLight ? "☾" : "☼";
        });
    }
});