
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

        const label = document.getElementById("betMetricLabel" + panel);
        const value = document.getElementById("betMetricValue" + panel);
        const input = document.getElementById("stake" + panel);

        if (!bet || !label || !value || !input) return;

        let metricLabel = "STAKE";
        let metricValue = bet.placed
            ? bet.amount
            : Number(input.value || 0);

        if (bet.placed && bet.cashedOut) {
            metricLabel = "AMOUNT WON";
            metricValue = bet.payout;

        } else if (bet.placed && round?.status === "crashed") {
            metricLabel = "AMOUNT LOST";
            metricValue = bet.amount;

        } else if (bet.placed && round?.status === "flying") {
            metricLabel = "CURRENT WIN";
            metricValue = bet.amount * currentMultiplier;
        }

        label.textContent = metricLabel;
        value.textContent = money(metricValue);
    });

    document.querySelectorAll(".quick-amounts button").forEach(button => {
        const amount = Number(button.dataset.amount || 0);

        if (Number.isFinite(amount)) {
            button.textContent =
                currencySymbol() + compactAmount(amount);
        }
    });

    const stakeLabel1 = document.getElementById("stakeLabel1");
    const stakeLabel2 = document.getElementById("stakeLabel2");

    if (stakeLabel1) {
        stakeLabel1.textContent = "BET AMOUNT (" + currency + ")";
    }

    if (stakeLabel2) {
        stakeLabel2.textContent = "BET AMOUNT (" + currency + ")";
    }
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

    if (!currencySelect) {
        console.warn("Currency selector was not found.");
        return;
    }

    currencySelect.value = currency;

    currencySelect.addEventListener("change", function () {
        if (!CURRENCIES[this.value]) return;

        currency = this.value;

        saveAccount();
        updateMoneyLabels();
    });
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
