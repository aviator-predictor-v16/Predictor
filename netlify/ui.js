
function showToast(message) {
    const toast = document.getElementById("toast");
    const toastMessage = document.getElementById("toastMessage");

    toastMessage.textContent = message;
    toast.classList.add("show");

    clearTimeout(showToast.timer);

    showToast.timer = setTimeout(() => {
        toast.classList.remove("show");
    }, 4000);
}

function closeToast() {
    const toast = document.getElementById("toast");

    toast.classList.remove("show");
    clearTimeout(showToast.timer);
}

document.getElementById("toastClose").addEventListener(
    "click",
    closeToast
);

function updateStage(multiplier, message, status) {
    const display = document.getElementById("multiplier");

    display.textContent =
        multiplier !== null && multiplier !== undefined
            ? Number(multiplier).toFixed(2) + "X"
            : "WAITING FOR ROUND";

    display.className =
        "multiplier" +
        (status === "crashed" ? " crashed" : "") +
        (multiplier === null || multiplier === undefined
            ? " waiting"
            : "");

    document.getElementById("stageMessage").textContent = message;
    document.getElementById("roundStatus").textContent = status;
}

function updatePlane(value) {
    const progress = Math.min(
        Math.max((value - 1) / 14, 0),
        1
    );

    const plane = document.getElementById("plane");
    const stage = document.querySelector(".game-stage");

    plane.style.left = (12 + progress * 65) + "%";
    plane.style.bottom = (15 + progress * 48) + "%";

    const stageRect = stage.getBoundingClientRect();
    const planeRect = plane.getBoundingClientRect();

    const endX =
        (
            (planeRect.left + planeRect.width / 2 - stageRect.left)
            / stageRect.width
        ) * 1000;

    const endY =
        500 -
        (
            (planeRect.top + planeRect.height / 2 - stageRect.top)
            / stageRect.height
        ) * 500;

    const startX = 0;
    const startY = 480;

    const peakX = endX * 0.55;
    const peakY = Math.max(startY - (endX * 0.48), endY);

    const curve = `
        M ${startX} ${startY}
        L ${peakX} ${peakY}
        L ${endX} ${endY}
    `;

    document.getElementById("flightLine")
        .setAttribute("d", curve);

    const area = `
        M ${startX} ${startY}
        L ${peakX} ${peakY}
        L ${endX} ${endY}
        L ${endX} 500
        L 0 500
        Z
    `;

    document.getElementById("flightArea")
        .setAttribute("d", area);
}

function renderHistory() {
    const container = document.getElementById("history");

    container.innerHTML = "";

    if (!historyItems.length) {
        const item = document.createElement("span");

        item.className = "history-chip";
        item.textContent = "NO PREVIOUS ROUNDS";

        container.appendChild(item);
        return;
    }

    historyItems.slice(-12).reverse().forEach(value => {
        const chip = document.createElement("span");

        chip.className =
            "history-chip " + (value >= 2 ? "high" : "low");

        chip.textContent = value.toFixed(2) + "x";

        container.appendChild(chip);
    });
}

function updateBetPanels() {
    [1, 2].forEach(panel => {
        const bet = bets[panel];

        const button = document.getElementById("action" + panel);
        const buttonLabel = document.getElementById("actionLabel" + panel);
        const input = document.getElementById("stake" + panel);

        const quickButtons = document.querySelectorAll(
            "#quickAmounts" + panel + " button"
        );

        button.classList.remove("cashout", "cancel");

        if (bet.placed) {

            if (bet.cashedOut) {
                buttonLabel.textContent = "CASHED OUT";
                button.disabled = true;
                button.onclick = null;

            } else if (round?.status === "ready") {
                buttonLabel.textContent = "CANCEL";
                button.classList.add("cancel");
                button.disabled = false;
                button.onclick = () => cancelBet(panel);

            } else if (round?.status === "flying") {
                buttonLabel.textContent = "CASH OUT";
                button.classList.add("cashout");
                button.disabled = false;
                button.onclick = () => cashOut(panel);

            } else if (round?.status === "crashed") {
                buttonLabel.textContent = "LOST";
                button.classList.add("cancel");
                button.disabled = true;
                button.onclick = null;

            } else {
                buttonLabel.textContent = "BET PLACED";
                button.disabled = true;
                button.onclick = null;
            }

            input.disabled = true;
            quickButtons.forEach(item => item.disabled = true);

        } else {

            buttonLabel.textContent =
                round?.status === "ready" && startPending
                    ? "BET · " + bettingCountdown + "s"
                    : "BET";

            button.disabled =
                !round ||
                round.status !== "ready" ||
                (startPending && bettingCountdown <= 0);

            button.onclick = () => placeBet(panel);

            input.disabled = !round || round.status !== "ready";

            quickButtons.forEach(item => {
                item.disabled = input.disabled;
            });
        }
    });

    updateMoneyLabels();
}

function updateWaiting() {
    updateStage(
        null,
        "Generate a round on the predictor page",
        "Waiting for round"
    );

    document.getElementById("statusDot").style.background = "#e5a32b";

    updateBetPanels();
}
