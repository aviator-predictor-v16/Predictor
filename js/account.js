
function money(value) {
    const config = CURRENCIES[currency] || CURRENCIES.NGN;

    const formatted = Number(value || 0).toLocaleString(config.locale, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });

    return config.symbol + formatted;
}

function currencySymbol() {
    return (CURRENCIES[currency] || CURRENCIES.NGN).symbol;
}

function compactAmount(amount) {
    amount = Number(amount) || 0;

    if (amount >= 1000 && amount % 1000 === 0) {
        return (amount / 1000) + "K";
    }

    return amount.toLocaleString(
        (CURRENCIES[currency] || CURRENCIES.NGN).locale
    );
}

function saveAccount() {
    try {
        localStorage.setItem(
            "aviatorV16Account",
            JSON.stringify({
                balance: balance,
                currency: currency
            })
        );
    } catch (error) {
        console.warn("Unable to save account:", error);
    }
}

function loadAccount() {
    try {
        const saved = JSON.parse(
            localStorage.getItem("aviatorV16Account") || "null"
        );

        if (
            saved &&
            Number.isFinite(Number(saved.balance)) &&
            Number(saved.balance) >= 0
        ) {
            balance = Number(saved.balance);
        }

        if (saved && CURRENCIES[saved.currency]) {
            currency = saved.currency;
        }
    } catch (error) {
        console.warn("Unable to load account:", error);
    }

    const balanceInput = document.getElementById("balanceInput");
    const currencySelect = document.getElementById("currencySelect");

    if (balanceInput) {
        balanceInput.value = balance;
    }

    if (currencySelect) {
        currencySelect.value = currency;
    }
}

function updateBalance() {
    const balanceInput = document.getElementById("balanceInput");

    if (balanceInput) {
        balanceInput.value = balance;
    }

    saveAccount();
    updateMoneyLabels();
}


function updateMoneyLabels() {
    [1, 2].forEach(panel => {
        const bet = bets[panel];
        const value = document.getElementById("betMetricValue" + panel);
        const input = document.getElementById("stake" + panel);

        if (!bet || !value || !input) return;

        let metricValue = bet.placed
            ? bet.amount
            : Number(input.value || 0);

        if (bet.placed && bet.cashedOut) {
            metricValue = bet.payout;
        } else if (bet.placed && round?.status === "crashed") {
            metricValue = bet.amount;
        } else if (bet.placed && round?.status === "flying") {
            metricValue = bet.amount * currentMultiplier;
        }

        value.textContent = `${Number(metricValue).toLocaleString("en-US", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        })} ${currency} `;
    });

    // Quick amounts: digits only, without currency symbols or codes.
    document.querySelectorAll(".quick-amounts button").forEach(button => {
        const amount = Number(button.dataset.amount || 0);

        if (Number.isFinite(amount)) {
            button.textContent = amount.toLocaleString("en-US", {
                maximumFractionDigits: 0
            });
        }
    });
}



function setStake(panel, amount) {
    const input = document.getElementById("stake" + panel);

    if (!input) return;

    input.value = amount;

    input.dispatchEvent(
        new Event("input", { bubbles: true })
    );
}

function adjustStake(panel, amount) {
    const input = document.getElementById("stake" + panel);

    if (!input) return;

    const current = Number(input.value) || 0;
    const minimum = Number(input.min) || 1;

    input.value = Math.max(minimum, current + amount);

    input.dispatchEvent(
        new Event("input", { bubbles: true })
    );

    input.dispatchEvent(
        new Event("change", { bubbles: true })
    );
}

// Currency selector

function initializeCurrencySelector() {
    const currencySelect = document.getElementById("currencySelect");
    const currencyButton = document.getElementById("currencyMenuButton");
    const currencyMenu = document.getElementById("currencyMenu");

    if (!currencySelect) {
        console.warn("Currency selector was not found.");
        return;
    }

    function syncCurrencyMenu() {
        if (currencyButton) {
            const option = currencySelect.options[currencySelect.selectedIndex];

            currencyButton.textContent = option
                ? option.textContent
                : currency;
        }

        if (currencyMenu) {
            currencyMenu.querySelectorAll("[data-currency]").forEach(item => {
                item.classList.toggle(
                    "active",
                    item.dataset.currency === currency
                );
            });
        }
    }

    currencySelect.value = currency;
    syncCurrencyMenu();

    currencySelect.addEventListener("change", function () {
        if (!CURRENCIES[this.value]) return;

        currency = this.value;

        saveAccount();
        updateMoneyLabels();
        syncCurrencyMenu();
    });

    if (currencyButton && currencyMenu) {
        currencyButton.addEventListener("click", event => {
            event.stopPropagation();

            const isOpen = currencyMenu.classList.toggle("open");

            currencyButton.setAttribute("aria-expanded", String(isOpen));
        });

        currencyMenu.querySelectorAll("[data-currency]").forEach(item => {
            item.addEventListener("click", () => {
                const selected = item.dataset.currency;

                if (!CURRENCIES[selected]) return;

                currencySelect.value = selected;

                currencySelect.dispatchEvent(
                    new Event("change", { bubbles: true })
                );

                currencyMenu.classList.remove("open");
                currencyButton.setAttribute("aria-expanded", "false");
            });
        });

        document.addEventListener("click", event => {
            if (
                !currencyMenu.contains(event.target) &&
                !currencyButton.contains(event.target)
            ) {
                currencyMenu.classList.remove("open");
                currencyButton.setAttribute("aria-expanded", "false");
            }
        });
    }
}


// Initialize when the document is ready
if (document.readyState === "loading") {
    document.addEventListener(
        "DOMContentLoaded",
        initializeCurrencySelector,
        { once: true }
    );
} else {
    initializeCurrencySelector();
}
