
(() => {
    const themes = {
        "1win": {
            brand: "1win",
            shell: "#062733",
            deep: "#041d27",
            accent: "#24b900",
            hover: "#31d20a",
            plane: "#f0184b",
            glow: "rgba(0,91,255,.24)"
        },

        "Betway": {
            brand: "betway",
            shell: "#081015",
            deep: "#05090d",
            accent: "#00d96f",
            hover: "#26ed89",
            plane: "#f12d48",
            glow: "rgba(0,83,255,.28)"
        },

        "Bet9ja": {
            brand: "Bet9ja",
            shell: "#07351e",
            deep: "#052817",
            accent: "#00b84a",
            hover: "#20d968",
            plane: "#f4d52c",
            glow: "rgba(0,185,74,.22)"
        },

        "SportyBet": {
            brand: "SportyBet",
            shell: "#071b2b",
            deep: "#051421",
            accent: "#00a9ff",
            hover: "#2bc0ff",
            plane: "#ffce27",
            glow: "rgba(0,133,255,.28)"
        },

        "1xBet": {
            brand: "1xBet",
            shell: "#082f63",
            deep: "#05234b",
            accent: "#1689ff",
            hover: "#42a2ff",
            plane: "#f5f7ff",
            glow: "rgba(0,109,255,.28)"
        }
    };

    const picker = document.getElementById("platformTheme");
    const brand = document.getElementById("platformBrand");

    if (!picker || !brand) return;

    function apply(key) {
        const theme = themes[key] || themes["1win"];
        const root = document.documentElement.style;

        root.setProperty("--shell", theme.shell);
        root.setProperty("--shell-deep", theme.deep);
        root.setProperty("--accent", theme.accent);
        root.setProperty("--accent-hover", theme.hover);
        root.setProperty("--plane-color", theme.plane);
        root.setProperty("--game-glow", theme.glow);

        brand.textContent = theme.brand;
        document.title = theme.brand + " | Aviator";
    }

    picker.addEventListener("change", event => {
        apply(event.target.value);
    });

    apply(picker.value);
})();
