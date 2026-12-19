
/* =========================================================
   AVIATOR PREDICTOR V16 PRO
   UI CONTROLLER
   ========================================================= */


/* =========================================================
   TOAST â€” SUCCESSFUL CASH-OUT AMOUNTS ONLY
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

    // Recognize both backend crash status and displayed crash message.
    const normalizedStatus = String(status || "").trim().toLowerCase();
    const normalizedMessage = String(message || "").trim().toLowerCase();

    const isCrashed =
        normalizedStatus === "crashed" ||
        normalizedStatus === "flew away" ||
        normalizedMessage.includes("flew away");

    if (display) {
        display.textContent =
            multiplier !== null && multiplier !== undefined
                ? Number(multiplier).toFixed(2) + "X"
                : "WAITING FOR ROUND";

        display.className =
            "multiplier" +
            (isCrashed ? " crashed" : "") +
            (multiplier === null || multiplier === undefined
                ? " waiting"
                : "");
    }

    if (stageMessage) {
        stageMessage.textContent = message || "";
        stageMessage.classList.remove("crashed");
		stageMessage.style.color = "#fff";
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

    plane.style.left = (progress * 77) + "%";
	plane.style.bottom = (progress * 63) + "%";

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

function renderRoundHistory() {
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

        chip.textContent = Number(value).toFixed(2) + "x";
        container.appendChild(chip);
    });
}


/* =========================================================
   SIMULATED LIVE PLAYER HISTORY
   FRONTEND DISPLAY ONLY
   ========================================================= */

const demoHistoryNames = [
    "1***2", "5***3", "2***4", "8***1",
    "3***7", "9***5", "4***8", "6***2",
    "7***9", "2***6", "5***8", "1***4",
    "3***9", "8***6", "4***1", "6***7"
];

const demoHistoryAvatars = [
    "men/32", "women/44", "men/75",
    "women/68", "men/46", "women/21",
    "men/85", "women/12", "men/91",
    "women/32", "men/59", "women/76",
    "men/14", "women/53", "men/22",
    "women/90", "men/11", "women/29"
];

window.aviatorDemoHistory = window.aviatorDemoHistory || [];
window.aviatorHistoryTab = window.aviatorHistoryTab || "all";


function generateDemoHistory() {
    const players = [];

    for (let i = 0; i < 18; i++) {
        const name = demoHistoryNames[
            Math.floor(Math.random() * demoHistoryNames.length)
        ];

        const avatar = demoHistoryAvatars[
            Math.floor(Math.random() * demoHistoryAvatars.length)
        ];

        const stake = Math.floor(Math.random() * 29000 + 500);
        const multiplier = Number(
            (Math.random() * 8 + 1.05).toFixed(2)
        );

        const won = Math.random() > 0.32;

        players.push({
            name,
            avatar,
            stake,
            multiplier,
            win: won ? stake * multiplier : 0,
            won
        });
    }

    window.aviatorDemoHistory = players;
}


function renderPlayerHistory() {
    const container = document.getElementById("historyRows");
    if (!container) return;

    container.innerHTML = "";

    const players = window.aviatorDemoHistory || [];
    const tab = window.aviatorHistoryTab;

    let visiblePlayers = [...players];

    if (tab === "previous") {
        visiblePlayers = visiblePlayers.slice(6);
    } else if (tab === "top") {
        visiblePlayers.sort((a, b) => b.win - a.win);
    }

    const totalWin = players.reduce(
        (total, player) => total + player.win, 0
    );

    const count = document.getElementById("historyBetCount");
    const total = document.getElementById("historyTotalWin");
    const currencyLabel = document.getElementById("historyCurrency");

    if (count) {
        count.textContent = `${players.length}/${players.length}`;
    }

    if (total) {
        total.textContent = money(totalWin);
    }

    if (currencyLabel) {
        currencyLabel.textContent =
            typeof currency !== "undefined" ? currency : "NGN";
    }

    document.querySelectorAll(".historyCurrencyLabel").forEach(label => {
        label.textContent =
            typeof currency !== "undefined" ? currency : "NGN";
    });

    visiblePlayers.forEach(player => {
        const row = document.createElement("div");
        row.className = "column-item";

        const playerCell = document.createElement("div");
        playerCell.className = "column-player";

        const avatar = document.createElement("img");
        avatar.src =
            `https://randomuser.me/api/portraits/${player.avatar}.jpg`;
        avatar.alt = "Player";
        avatar.loading = "lazy";

        const name = document.createElement("span");
        name.className = "column-item-random-text1";
        name.textContent = player.name;

        playerCell.append(avatar, name);

        const bet = document.createElement("span");
        bet.className = "column-item-random-amount1";
        bet.textContent = money(player.stake);

        const multiplier = document.createElement("span");
        multiplier.className = "column-multiplier";
        multiplier.textContent = player.multiplier.toFixed(2) + "x";

        const win = document.createElement("span");
        win.className = "column-win";
        win.textContent = money(player.win);

        row.append(playerCell, bet, multiplier, win);
        container.appendChild(row);
    });

    if (!visiblePlayers.length) {
        const empty = document.createElement("div");
        empty.className = "history-loading";
        empty.textContent = "NO PLAYER RECORDS";
        container.appendChild(empty);
    }
}


/* HISTORY TAB CONTROLS */

document.querySelectorAll("[data-history-tab]").forEach(button => {
    button.addEventListener("click", () => {
        document.querySelectorAll("[data-history-tab]").forEach(tab => {
            tab.classList.remove("selected");
        });

        button.classList.add("selected");
        window.aviatorHistoryTab = button.dataset.historyTab;

        renderPlayerHistory();
    });
});


/* INITIAL PLAYER HISTORY */

generateDemoHistory();
renderPlayerHistory();


/* REFRESH SIMULATED PLAYERS */

setInterval(() => {
    generateDemoHistory();
    renderPlayerHistory();
}, 5000);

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
                buttonLabel.textContent = "Cashed Out";

                button.disabled = true;
                button.onclick = null;

            } else if (round?.status === "ready") {
                buttonLabel.textContent = "Cancel";

                button.classList.add("cancel");

                button.disabled = false;
                button.onclick = () => cancelBet(panel);

            } else if (round?.status === "flying") {
                buttonLabel.textContent = "Cash Out";

                button.classList.add("cashout");

                button.disabled = false;
                button.onclick = () => cashOut(panel);

            } else if (round?.status === "crashed") {
                buttonLabel.textContent = "Lost";

                button.classList.add("cancel");

                button.disabled = true;
                button.onclick = null;

            } else {
                buttonLabel.textContent = "Bet Placed";

                button.disabled = true;
                button.onclick = null;
            }

            input.disabled = true;

            quickButtons.forEach(item => {
                item.disabled = true;
            });

        
		} else {

			const isReady = round?.status === "ready";
			const isFlying = round?.status === "flying";

			buttonLabel.textContent = "Bet";

			button.disabled = !isReady && !isFlying;

			button.onclick = () => placeBet(panel);

			input.disabled = !isReady;

			quickButtons.forEach(item => {
				item.disabled = !isReady;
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



/* =========================================================
   RANDOM STAGE PLAYERS
   ========================================================= */

function updateRandomPlayers() {
		const playerCount = document.querySelector(".game-stage .random-player-digits");

		const avatarContainer = document.querySelector(".game-stage .player-avatars");
		
    // Random player count between 29 and 5,434.
    if (playerCount) {
        const count = Math.floor(Math.random() * (5434 - 29 + 1)) + 29;

        playerCount.textContent = count.toLocaleString("en-US");
    }

    // Randomly rotate the three player avatars.
    if (avatarContainer) {
        const avatarPool = [
            "men/32", "women/44", "men/75",
            "women/68", "men/46", "women/21",
            "men/85", "women/12", "men/91",
            "women/32", "men/59", "women/76",
            "men/14", "women/53", "men/22",
            "women/90", "men/11", "women/29"
        ];

        const selected = [];

        while (selected.length < 3) {
            const candidate = avatarPool[
                Math.floor(Math.random() * avatarPool.length)
            ];

            if (!selected.includes(candidate)) {
                selected.push(candidate);
            }
        }

        const avatars = avatarContainer.querySelectorAll(".player-avatar");

        avatars.forEach((avatar, index) => {
            if (!selected[index]) return;

            avatar.style.opacity = "0";

            setTimeout(() => {
                avatar.src =
                    `https://randomuser.me/api/portraits/${selected[index]}.jpg`;

                avatar.onload = () => {
                    avatar.style.opacity = "1";
                };

                avatar.onerror = () => {
                    avatar.style.opacity = "1";
                };
            }, 250);
        });
    }
}

// Initial update.
updateRandomPlayers();

// Refresh the displayed players periodically.
setInterval(updateRandomPlayers, 6000);

