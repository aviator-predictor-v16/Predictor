
/* =========================================================
   AVIATOR PREDICTOR V16 PRO
   UI CONTROLLER
   ========================================================= */


/* =========================================================
   TOAST — SUCCESSFUL CASH-OUT AMOUNTS ONLY
   ========================================================= */


function showToast(amount, multiplier) {
    if (
        typeof amount !== "number" ||
        !Number.isFinite(amount) ||
        amount <= 0
    ) {
        return;
    }

    const toast = document.getElementById("toast");
    const amountDisplay = document.getElementById("betMetricValue");
    const flightOdd = document.getElementById("flight-odd");

    if (!toast || !amountDisplay || !flightOdd) return;

    amountDisplay.textContent = money(amount);

    flightOdd.textContent =
        Number(multiplier).toFixed(2) + "X";

    toast.classList.add("show");

    clearTimeout(showToast.timer);

    showToast.timer = setTimeout(() => {
        toast.classList.remove("show");
    }, 3000);
}



function closeToast() {
    const toast = document.getElementById("toast");

    if (toast) {
        toast.classList.remove("show");
    }

    clearTimeout(showToast.timer);
}


document.getElementById("toastClose")?.addEventListener(
    "click",
    closeToast
);


/* =========================================================
   GAME STAGE
   ========================================================= */

function updateStage(multiplier, message, status) {
    const display = document.getElementById("multiplier");
    const stageMessage = document.getElementById("stageMessage");
    const roundStatus = document.getElementById("roundStatus");

    if (display) {
        display.textContent =
            multiplier !== null && multiplier !== undefined
                ? Number(multiplier).toFixed(2) + "X"
                : "WAITING FOR ROUND";

        const isCrashed =
            String(status || "").toLowerCase() === "crashed";

        display.className =
            "multiplier" +
            (isCrashed ? " crashed" : "") +
            (multiplier === null || multiplier === undefined
                ? " waiting"
                : "");
    }

    if (stageMessage) {
        stageMessage.textContent = message || "";
    }

    if (roundStatus) {
        roundStatus.textContent = status || "";
    }
}


/* =========================================================
   PLANE POSITION AND FLIGHT PATH
   ========================================================= */


function drawFlightPath() {
    const plane = document.getElementById("plane");
    const svg = document.querySelector(".flight-path");
    const flightLine = document.getElementById("flightLine");
    const flightArea = document.getElementById("flightArea");

    if (!plane || !svg || !flightLine || !flightArea) return;

    const planeRect = plane.getBoundingClientRect();
    const svgRect = svg.getBoundingClientRect();
    const viewBox = svg.viewBox.baseVal;

    if (!svgRect.width || !svgRect.height) return;

    // Convert the plane's screen position into SVG coordinates.
    const endX =
        ((planeRect.left + planeRect.width / 2 - svgRect.left)
        / svgRect.width) * viewBox.width;

    const endY =
        ((planeRect.top + planeRect.height / 2 - svgRect.top)
        / svgRect.height) * viewBox.height;

    // Starting point: bottom-left of the chart.
    const startX = 0;
    const startY = viewBox.height * 0.96;

    // Smooth rising bar-chart curve.
    const control1X = endX * 0.28;
    const control1Y = startY;

    const control2X = endX * 0.72;
    const control2Y =
        endY + Math.max(0, (startY - endY) * 0.30);

    const curve = `
        M ${startX} ${startY}
        C ${control1X} ${control1Y},
          ${control2X} ${control2Y},
          ${endX} ${endY}
    `;

    flightLine.setAttribute("d", curve);

    flightArea.setAttribute(
        "d",
        curve + `
            L ${endX} ${viewBox.height}
            L ${startX} ${viewBox.height}
            Z
        `
    );
}


function updatePlane(value) {
    const plane = document.getElementById("plane");

    if (!plane) return;

    if (plane.__departureAnimation) {
        plane.__departureAnimation.cancel();
        plane.__departureAnimation = null;
    }

    if (plane.__laserFrame) {
        cancelAnimationFrame(plane.__laserFrame);
        plane.__laserFrame = null;
    }

    const svg = document.querySelector(".flight-path");
    const flightLine = document.getElementById("flightLine");
    const flightArea = document.getElementById("flightArea");

    [flightLine, flightArea].forEach(element => {
        if (element) {
            element.getAnimations().forEach(animation => animation.cancel());
            element.style.opacity = "1";
        }
    });

    plane.style.transition = "none";
    plane.style.visibility = "visible";
    plane.style.opacity = "1";
    plane.style.removeProperty("translate");

    const multiplier = Number(value);

    const progress = Math.min(
        Math.max((multiplier - 1) / 14, 0),
        1
    );

    plane.style.left = (12 + progress * 65) + "%";
    plane.style.bottom = (15 + progress * 48) + "%";

    drawFlightPath();
}


/* =========================================================
   PLANE DEPARTURE AFTER CRASH
   ========================================================= */



function flyPlaneAway() {
    const plane = document.getElementById("plane");
    const stage = document.querySelector(".game-stage");
    const flightLine = document.getElementById("flightLine");
    const flightArea = document.getElementById("flightArea");

    if (!plane || !stage) return;

    if (plane.__departureAnimation) {
        plane.__departureAnimation.cancel();
    }

    if (plane.__laserFrame) {
        cancelAnimationFrame(plane.__laserFrame);
    }

    plane.style.transition = "none";
    plane.style.visibility = "visible";
    plane.style.opacity = "1";

    const current = getComputedStyle(plane);

    const endLeft = stage.clientWidth + plane.offsetWidth + 60;
    const endBottom = stage.clientHeight + plane.offsetHeight + 60;

    const animation = plane.animate(
        [
            {
                left: current.left,
                bottom: current.bottom,
                opacity: 1
            },
            {
                left: `${endLeft * 0.45}px`,
                bottom: `${endBottom * 0.45}px`,
                opacity: 1,
                offset: 0.4
            },
            {
                left: `${endLeft}px`,
                bottom: `${endBottom}px`,
                opacity: 0
            }
        ],
        {
            duration: 1500,
            easing: "cubic-bezier(0.3, 0, 1, 1)",
            fill: "forwards"
        }
    );

    plane.__departureAnimation = animation;

    // Fade the laser during the same departure.
    [flightLine, flightArea].forEach(element => {
        if (!element) return;

        element.getAnimations().forEach(item => item.cancel());

        element.animate(
            [{ opacity: 1 }, { opacity: 0 }],
            {
                duration: 1500,
                easing: "linear",
                fill: "forwards"
            }
        );
    });

    // Keep updating the SVG endpoint to follow the moving plane.
    function followPlane() {
        if (plane.__departureAnimation !== animation) return;

        drawFlightPath();

        if (animation.playState === "running") {
            plane.__laserFrame = requestAnimationFrame(followPlane);
        } else {
            plane.__laserFrame = null;
        }
    }

    plane.__laserFrame = requestAnimationFrame(followPlane);

    animation.onfinish = () => {
        if (plane.__laserFrame) {
            cancelAnimationFrame(plane.__laserFrame);
            plane.__laserFrame = null;
        }

        plane.style.visibility = "hidden";
        plane.__departureAnimation = null;
    };

    animation.oncancel = () => {
        if (plane.__laserFrame) {
            cancelAnimationFrame(plane.__laserFrame);
            plane.__laserFrame = null;
        }

        plane.__departureAnimation = null;
    };
}



/* =========================================================
   ROUND HISTORY
   ========================================================= */

function renderHistory() {
    const container = document.getElementById("history");

    if (!container) return;

    container.innerHTML = "";

    if (!Array.isArray(historyItems) || !historyItems.length) {
        const item = document.createElement("span");

        item.className = "history-chip";
        item.textContent = "NO PREVIOUS ROUNDS";

        container.appendChild(item);
        return;
    }

    historyItems.slice(-12).reverse().forEach(value => {
        const chip = document.createElement("span");

        chip.className =
            "history-chip " +
            (Number(value) >= 2 ? "high" : "low");

        chip.textContent =
            Number(value).toFixed(2) + "x";

        container.appendChild(chip);
    });
}


/* =========================================================
   BETTING PANELS
   ========================================================= */

function updateBetPanels() {
    [1, 2].forEach(panel => {
        const bet = bets[panel];

        if (!bet) return;

        const button = document.getElementById("action" + panel);
        const buttonLabel = document.getElementById(
            "actionLabel" + panel
        );

        const input = document.getElementById("stake" + panel);

        const quickButtons = document.querySelectorAll(
            "#quickAmounts" + panel + " button"
        );

        if (!button || !buttonLabel || !input) return;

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

            quickButtons.forEach(item => {
                item.disabled = true;
            });

        } else {

            buttonLabel.textContent =
                round?.status === "ready" && startPending
                    ? "BET - " + bettingCountdown + "s"
                    : "BET";

            button.disabled =
                !round ||
                round.status !== "ready" ||
                (startPending && bettingCountdown <= 0);

            button.onclick = () => placeBet(panel);

            input.disabled =
                !round || round.status !== "ready";

            quickButtons.forEach(item => {
                item.disabled = input.disabled;
            });
        }
    });

    if (typeof updateMoneyLabels === "function") {
        updateMoneyLabels();
    }
}


/* =========================================================
   WAITING FOR ROUND
   ========================================================= */

function updateWaiting() {
    updateStage(
        null,
        "Generate a round on the predictor page",
        "Waiting for round"
    );

    const statusDot = document.getElementById("statusDot");

    if (statusDot) {
        statusDot.style.background = "#e5a32b";
    }

    updateBetPanels();
}
