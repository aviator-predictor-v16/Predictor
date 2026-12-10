
function syncBetsFromRound() {
    const serverBets = round?.bets || {};

    [1, 2].forEach(panel => {
        const serverBet = serverBets[String(panel)];

        if (!serverBet?.placed) return;

        bets[panel] = {
            placed: true,
            amount: Number(serverBet.stake || 0),
            cashedOut: Boolean(serverBet.cashed_out),
            payout: serverBet.cashed_out
                ? Number(serverBet.stake || 0) *
                  Number(serverBet.cashout_multiplier || 0)
                : 0,
            credited: Boolean(serverBet.cashed_out)
        };
    });
}


async function placeBet(panel) {
    if (!round || round.status !== "ready") {
        if (round?.status === "flying") {
            waitingForNextFlight = true;

            const stageMessage =
                document.getElementById("stageMessage");

            if (stageMessage) {
                stageMessage.textContent = "WAIT FOR NEXT FLIGHT";
            }

            updateBetPanels();
            showToast("WAIT FOR NEXT FLIGHT");
            return;
        }

        showToast(
            "Please generate a round on the predictor page first."
        );
        return;
    }

    if (bets[panel].placed) {
        showToast("This panel already has a bet in this round.");
        return;
    }

    const input = document.getElementById("stake" + panel);
    const amount = Number(input.value);

    if (!Number.isFinite(amount) || amount < 50) {
        showToast("Minimum virtual bet is 50.");
        input.focus();
        return;
    }

    if (amount > balance) {
        showToast("Insufficient virtual balance.");
        return;
    }

    try {
        const result = await apiRequest("place_bet", {
            panel,
            amount
        });

        round = result;

        bets[panel] = {
            placed: true,
            amount,
            cashedOut: false,
            payout: 0,
            credited: false
        };

        balance -= amount;

        updateBalance();
        updateBetPanels();

        showToast(
            "Panel " + panel +
            " virtual bet placed: " + money(amount)
        );

    } catch (error) {
        showToast(error.message);
    }
}


async function cancelBet(panel) {
    const bet = bets[panel];

    if (
        !bet.placed ||
        bet.cashedOut ||
        round?.status !== "ready"
    ) {
        return;
    }

    const button = document.getElementById("action" + panel);
    button.disabled = true;

    try {
        const result = await apiRequest("cancel_bet", {
            panel
        });

        round = result;

        balance += bet.amount;

        bets[panel] = {
            placed: false,
            amount: 0,
            cashedOut: false,
            payout: 0,
            credited: false
        };

        updateBalance();
        updateBetPanels();

        showToast(
            "Panel " + panel + " cancelled. " +
            money(bet.amount) +
            " returned to your balance."
        );

        const remainingBets = Object.values(bets).some(
            item => item.placed
        );

        if (!remainingBets && startPending) {
            clearInterval(bettingTimer);

            startPending = false;
            bettingCountdown = 5;

            updateStage(
                null,
                "Place your virtual bets to join this round",
                "Round ready"
            );

            updateBetPanels();
        }

    } catch (error) {
        updateBetPanels();

        showToast(
            "Could not cancel bet: " + error.message
        );
    }
}
