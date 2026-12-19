
/* =========================================================
   AVIATOR PREDICTOR V16 PRO
   GAME CONTROLLER
   ========================================================= */


/* =========================================================
   AUTOMATIC ROUND REFRESH
   ========================================================= */

function scheduleRoundRefresh() {
    clearTimeout(roundRefreshTimer);

    roundRefreshTimer = setTimeout(() => {
        window.location.reload();
    }, 5000);
}

/* =========================================================
   SPONSOR SPLASH COUNTDOWN
   ========================================================= */

function startSponsorCountdown() {
    if (round?.status !== "ready") return;
    clearInterval(sponsorCountdownTimer);

    sponsorCountdownActive = true;

    const progress = document.getElementById("roundProgress");

    if (progress) {
        progress.style.transition = "none";
        progress.style.width = "100%";
    }
	
	const splash = document.querySelector(".partner-splash");

	if (splash) {
		splash.classList.remove("splash-hidden");
	}

    const duration = 5000;
    const startTime = Date.now();

    sponsorCountdownTimer = setInterval(() => {
        const elapsed = Date.now() - startTime;
        const remaining = Math.max(0, 1 - elapsed / duration);

        const percentage = Math.max(1, remaining * 100);

        if (progress) {
            progress.style.width = percentage + "%";
        }

        if (elapsed >= duration) {
            clearInterval(sponsorCountdownTimer);

            if (progress) {
                progress.style.width = "1%";
            }

            sponsorCountdownActive = false;
			
			if (splash) {
				splash.classList.add("splash-hidden");
			}

            updateBetPanels();

			// Start the flight automatically after preflight,
			// regardless of whether either panel has a bet.
			if (round?.status === "ready") {
				beginFlight();
			}
        }
    }, 50);
}


/* =========================================================
   CHECK BOTH BETTING PANELS
   ========================================================= */

function bothPanelsCashedOut() {
    return [1, 2].every(panel =>
        bets[panel].placed && bets[panel].cashedOut
    );
}


/* =========================================================
   BETTING COUNTDOWN
   ========================================================= */

function startBettingCountdown() {
    if (startPending || round?.status !== "ready") return;

    startPending = true;
    bettingCountdown = 3;

    updateStage(
        null,
        "Betting closes in " + bettingCountdown + " seconds",
        "Betting open"
    );

    const statusDot = document.getElementById("statusDot");

    if (statusDot) {
        statusDot.style.background = "#00c875";
    }

    updateBetPanels();

    bettingTimer = setInterval(async () => {
        bettingCountdown -= 1;

        if (bettingCountdown > 0) {
            const stageMessage =
                document.getElementById("stageMessage");

            if (stageMessage) {
                stageMessage.textContent =
                    "Betting closes in " + bettingCountdown + " seconds";
            }

            updateBetPanels();
            return;
        }

        clearInterval(bettingTimer);

        await beginFlight();

    }, 1000);
}


/* =========================================================
   START FLIGHT
   ========================================================= */

async function beginFlight() {
    if (round?.status !== "ready") return;

    try {
        round = await apiRequest("start");

        flightStartedAt = new Date(round.started_at).getTime();
        currentMultiplier = 1;

        startFlightAnimation();

    } catch (error) {
        isCrashing = false;
        startPending = false;

        updateBetPanels();
    }
}




/* =========================================================
   MONITOR FOR NEW GENERATED ROUNDS
   ========================================================= */

function startRoundMonitor() {
    if (
        round?.status === "ready" ||
        round?.status === "flying"
    ) {
        return;
    }

    clearInterval(roundMonitorTimer);

    let checkingRound = false;

    roundMonitorTimer = setInterval(async () => {
        if (checkingRound) return;

        checkingRound = true;

        try {
            const latest = await getRound();

            if (latest?.status !== "ready") {
                return;
            }

            // Stop monitoring once a new round is detected.
            clearInterval(roundMonitorTimer);
            roundMonitorTimer = null;

            // Prevent the pending crash refresh from interrupting
            // the newly detected round.
            clearTimeout(roundRefreshTimer);

            round = latest;

            // Reset both panels for the new round.
            // Do not change the player's balance.
            [1, 2].forEach(panel => {
                bets[panel] = {
                    placed: false,
                    amount: 0,
                    cashedOut: false,
                    payout: 0,
                    credited: false
                };
            });

            waitingForNextFlight = false;
            currentMultiplier = 1;

            syncBetsFromRound();

            updateStage(
                null,
                "Place your virtual bets before takeoff",
                "Round ready"
            );

            const statusDot =
                document.getElementById("statusDot");

            if (statusDot) {
                statusDot.style.background = "#00c875";
            }

            updateBetPanels();

            // Start the existing five-second preflight countdown.
            startSponsorCountdown();

        } catch (error) {
            console.warn("Round monitor:", error);

        } finally {
            checkingRound = false;
        }

    }, 2000);
}

/* =========================================================
   INITIALIZE GAME
   ========================================================= */

async function initialize() {
    try {
        round = await getRound();

		syncBetsFromRound();

		startSponsorCountdown();

        if (round.status === "ready") {
			updateStage(
				null,
				"Place your virtual bets before takeoff",
				"Round ready"
			);

			const statusDot = document.getElementById("statusDot");

			if (statusDot) {
				statusDot.style.background = "#00c875";
			}

			updateBetPanels();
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
                "FLEW AWAY!",
                "FLEW AWAY!"
            );

            const statusDot =
                document.getElementById("statusDot");

            if (statusDot) {
                statusDot.style.background = "#ed1c35";
            }

            updatePlane(currentMultiplier);

            // Animate the plane out of the game stage.
            flyPlaneAway();

            updateBetPanels();

            // Refresh silently after 10 seconds.
            scheduleRoundRefresh();

        } else {
            updateWaiting();
        }

        // Monitor for the next generated round when idle or crashed.
        startRoundMonitor();

    } catch (error) {
        updateStage(
            null,
            error.message,
            "Connection error"
        );
    }
}


/* =========================================================
   LIVE FLIGHT ANIMATION
   ========================================================= */

function startFlightAnimation() {
    clearInterval(flightTimer);

    startPending = false;
	waitingForNextFlight = false;

    const statusDot =
        document.getElementById("statusDot");

    if (statusDot) {
        statusDot.style.background = "#00c875";
    }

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
			waitingForNextFlight
				? "WAIT FOR NEXT FLIGHT"
				: Object.values(bets).some(bet => bet.cashedOut)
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


/* =========================================================
   CASH OUT
   ONLY SUCCESSFUL CASHOUT SHOWS THE WON TOAST
   ========================================================= */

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
        return;
    }

    const button =
        document.getElementById("action" + panel);

    if (button) {
        button.disabled = true;
    }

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

        // The only toast notification in the game.
        showToast(bet.payout, cashoutValue);

        if (bothPanelsCashedOut()) {
            scheduleRoundRefresh();
        }

    } catch (error) {
        if (button) {
            button.disabled = false;
        }
    }
}


/* =========================================================
   CRASH ROUND
   ========================================================= */

async function crashRound() {
    clearInterval(flightTimer);

    try {
        round = await apiRequest("crash");

    } catch (error) {
        console.error(
            "Could not update crash status:",
            error
        );

        isCrashing = false;
        return;
    }

    const crashedAt = Number(
        round?.multiplier || currentMultiplier
    );

    historyItems.push(crashedAt);

    renderRoundHistory();

    currentMultiplier = crashedAt;

    updateStage(
        crashedAt,
        "FLEW AWAY!",
        "FLEW AWAY"
    );

    const statusDot =
        document.getElementById("statusDot");

    if (statusDot) {
        statusDot.style.background = "#ed1c35";
    }

    // Position the plane at the final multiplier.
    updatePlane(crashedAt);

    // Send the plane diagonally out of the game stage.
    flyPlaneAway();

    updateBetPanels();

    // No crash toast or other popup.
    // Refresh the page silently after 10 seconds.
    scheduleRoundRefresh();
}

