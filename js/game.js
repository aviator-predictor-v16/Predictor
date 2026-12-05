
function scheduleRoundRefresh(reason) {
    clearTimeout(roundRefreshTimer);

    showToast(reason + " Page will refresh in 10 seconds.");

    roundRefreshTimer = setTimeout(() => {
        window.location.reload();
    }, 10000);
}

function bothPanelsCashedOut() {
    return [1, 2].every(panel =>
        bets[panel].placed && bets[panel].cashedOut
    );
}

function startBettingCountdown() {
    if (startPending || round?.status !== "ready") return;

    startPending = true;
    bettingCountdown = 3;

    updateStage(
        null,
        "Betting closes in " + bettingCountdown + " seconds",
        "Betting open"
    );

    document.getElementById("statusDot").style.background = "#00c875";

    updateBetPanels();

    bettingTimer = setInterval(async () => {
        bettingCountdown -= 1;

        if (bettingCountdown > 0) {
            document.getElementById("stageMessage").textContent =
                "Betting closes in " + bettingCountdown + " seconds";

            updateBetPanels();
            return;
        }

        clearInterval(bettingTimer);

        await beginFlight();

    }, 1000);
}

async function beginFlight() {
    if (round?.status !== "ready") return;

    try {
        round = await apiRequest("start");

        flightStartedAt = new Date(round.started_at).getTime();
        currentMultiplier = 1;

        showToast("Betting closed. Flight started!");

        startFlightAnimation();

    } catch (error) {
        showToast(error.message);

        startPending = false;
        updateBetPanels();
    }
}

async function initialize() {
    try {
        round = await getRound();

        syncBetsFromRound();

        if (round.status === "ready") {

            if (bets[1].placed || bets[2].placed) {
                startBettingCountdown();

            } else {
                updateStage(
                    null,
                    "Place your virtual bets to join this round",
                    "Round ready"
                );

                document.getElementById("statusDot").style.background =
                    "#00c875";

                updateBetPanels();
            }

        } else if (round.status === "flying") {

            flightStartedAt = round.started_at
                ? new Date(round.started_at).getTime()
                : Date.now();

            currentMultiplier = Math.max(
                1,
                Math.exp(
                    ((Date.now() - flightStartedAt) / 1000) * 0.18
                )
            );

            updateStage(
                currentMultiplier,
                "Flight already in progress",
                "Flying"
            );

            startFlightAnimation();

        } else if (round.status === "crashed") {

            currentMultiplier = Number(round.multiplier || 1);

            updateStage(
                currentMultiplier,
                "This round has crashed. Generate another round.",
                "Crashed"
            );

            document.getElementById("statusDot").style.background =
                "#ed1c35";

            updatePlane(currentMultiplier);
            updateBetPanels();

        } else {
            updateWaiting();
        }

    } catch (error) {
        updateStage(
            null,
            error.message,
            "Connection error"
        );

        showToast(error.message);
    }
}

function startFlightAnimation() {
    clearInterval(flightTimer);

    startPending = false;

    document.getElementById("statusDot").style.background =
        "#00c875";

    updateBetPanels();

    flightTimer = setInterval(async () => {

        if (round?.status !== "flying") {
            clearInterval(flightTimer);
            return;
        }

        const elapsed =
            (Date.now() - flightStartedAt) / 1000;

        const calculated = Math.exp(
            Math.max(0, elapsed) * 0.18
        );

        currentMultiplier = Math.min(
            calculated,
            Number(round.multiplier)
        );

        updateStage(
            currentMultiplier,

            Object.values(bets).some(bet => bet.cashedOut)
                ? "A virtual payout has been secured."
                : "Flight in progress...",

            "Flying"
        );

        updatePlane(currentMultiplier);
        updateBetPanels();

        if (
            currentMultiplier >= Number(round.multiplier) &&
            !isCrashing
        ) {
            isCrashing = true;
            await crashRound();
        }

    }, 80);
}

async function cashOut(panel) {
    const bet = bets[panel];

    if (
        !bet.placed ||
        bet.cashedOut ||
        round?.status !== "flying"
    ) {
        return;
    }

    const cashoutValue = Number(
        currentMultiplier.toFixed(2)
    );

    if (cashoutValue >= Number(round.multiplier)) {
        showToast("The crash has already occurred.");
        return;
    }

    const button = document.getElementById("action" + panel);
    button.disabled = true;

    try {
        round = await apiRequest("cashout", {
            panel,
            multiplier: cashoutValue
        });

        bet.cashedOut = true;
        bet.payout = bet.amount * cashoutValue;
        bet.credited = true;

        balance += bet.payout;

        updateBalance();
        updateBetPanels();

        showToast(
            "Panel " + panel +
            " cashed out at " + cashoutValue.toFixed(2) +
            "X · " + money(bet.payout) +
            " credited!"
        );

        if (bothPanelsCashedOut()) {
            scheduleRoundRefresh(
                "Both panels have cashed out successfully."
            );
        }

    } catch (error) {
        button.disabled = false;
        showToast(error.message);
    }
}

async function crashRound() {
    clearInterval(flightTimer);

    try {
        round = await apiRequest("crash");

    } catch (error) {
        showToast(
            "Could not update crash status: " + error.message
        );

        isCrashing = false;
        return;
    }

    const crashedAt = Number(
        round?.multiplier || currentMultiplier
    );

    historyItems.push(crashedAt);

    renderHistory();

    currentMultiplier = crashedAt;

    const anyCashedOut = Object.values(bets).some(
        bet => bet.cashedOut
    );

    const anyLost = Object.values(bets).some(
        bet => bet.placed && !bet.cashedOut
    );

    updateStage(
        crashedAt,

        anyLost
            ? "CRASH! Uncashed virtual stake(s) were lost."
            : anyCashedOut
                ? "Round crashed. Successful cash-outs are secured."
                : "Round ended. Generate the next round.",

        "Crashed"
    );

    document.getElementById("statusDot").style.background =
        "#ed1c35";

    updatePlane(crashedAt);

    if (anyLost) {

        const lostTotal = Object.values(bets)
            .filter(bet => bet.placed && !bet.cashedOut)
            .reduce((sum, bet) => sum + bet.amount, 0);

        showToast(
            "CRASH! Virtual stake lost: " + money(lostTotal)
        );

    } else {
        showToast(
            "Round ended at " + crashedAt.toFixed(2) + "X"
        );
    }

    updateBetPanels();

    scheduleRoundRefresh("The flight has crashed.");
}
