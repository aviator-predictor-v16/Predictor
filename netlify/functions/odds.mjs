
import { getStore } from "@netlify/blobs";

const store = getStore("aviator-showcase");
const KEY = "current-round";

function createEmptyRound() {
  return {
    multiplier: null,
    status: "idle",
    generated_at: null,
    started_at: null,
    crashed_at: null,

    // Legacy fields retained for predictor compatibility
    cashed_out: false,
    cashout_multiplier: null,

    // Independent virtual betting panels
    bets: {
      "1": {
        placed: false,
        stake: 0,
        cashed_out: false,
        cashout_multiplier: null
      },
      "2": {
        placed: false,
        stake: 0,
        cashed_out: false,
        cashout_multiplier: null
      }
    }
  };
}

function response(data, status = 200) {
  return Response.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store"
    }
  });
}

async function readRound() {
  const saved = await store.get(KEY, {
    type: "json",
    consistency: "strong"
  });

  if (!saved) return createEmptyRound();

  // Ensure older saved rounds remain compatible
  const round = {
    ...createEmptyRound(),
    ...saved
  };

  round.bets = {
    ...createEmptyRound().bets,
    ...(saved.bets || {})
  };

  return round;
}

export default async (request) => {
  try {
    if (request.method === "GET") {
      return response(await readRound());
    }

    if (request.method !== "POST") {
      return response({ error: "Method not allowed." }, 405);
    }

    const body = await request.json();
    const round = await readRound();

    switch (body.action) {

      case "generate": {
        if (
          round.status === "ready" ||
          round.status === "flying"
        ) {
          return response({
            error: "The current round has not finished."
          }, 409);
        }

        const random = Math.random();

		const multiplier = Number(
			(1.10 + Math.pow(random, 2.5) * (120 - 1.10)).toFixed(2)
		);

        const newRound = {
          ...createEmptyRound(),
          multiplier,
          status: "ready",
          generated_at: new Date().toISOString()
        };

        await store.setJSON(KEY, newRound);
        return response(newRound);
      }

      case "place_bet": {
        if (round.status !== "ready") {
          return response({
            error: "Betting is closed for this round."
          }, 409);
        }

        const panel = String(body.panel);
        const amount = Number(body.amount);

        if (!["1", "2"].includes(panel)) {
          return response({
            error: "Invalid betting panel."
          }, 400);
        }

        if (!Number.isFinite(amount) || amount < 50) {
			return response({
				error: "Minimum bet amount is 50."
			}, 400);
		}

        if (round.bets[panel].placed) {
          return response({
            error: `Panel ${panel} already has a bet in this round.`
          }, 409);
        }

        round.bets[panel] = {
          placed: true,
          stake: amount,
          cashed_out: false,
          cashout_multiplier: null
        };

        await store.setJSON(KEY, round);
        return response(round);
      }

      case "start": {
        if (round.status !== "ready") {
          return response({
            error: "No ready round."
          }, 409);
        }

        round.status = "flying";
        round.started_at = new Date().toISOString();

        await store.setJSON(KEY, round);
        return response(round);
      }

      case "cashout": {
        if (round.status !== "flying") {
          return response({
            error: "No active flight."
          }, 409);
        }

        // Defaults to panel 1 for older clients
        const panel = String(body.panel ?? "1");

        if (!["1", "2"].includes(panel)) {
          return response({
            error: "Invalid betting panel."
          }, 400);
        }

        const bet = round.bets[panel];
        const value = Number(body.multiplier);

        if (!bet.placed) {
          return response({
            error: `Panel ${panel} has no active bet.`
          }, 409);
        }

        if (bet.cashed_out) {
          return response({
            error: `Panel ${panel} has already cashed out.`
          }, 409);
        }

        if (
          !Number.isFinite(value) ||
          value < 1 ||
          value >= round.multiplier
        ) {
          return response({
            error: "Invalid cash-out multiplier."
          }, 400);
        }

        bet.cashed_out = true;
        bet.cashout_multiplier = Number(value.toFixed(2));

        // Maintain legacy fields for older predictor clients
        round.cashed_out = Object.values(round.bets)
          .some(item => item.cashed_out);

        round.cashout_multiplier =
          round.bets["1"].cashout_multiplier;

        await store.setJSON(KEY, round);
        return response(round);
      }

      case "crash": {
        if (round.status !== "flying") {
          return response({
            error: "No active flight."
          }, 409);
        }

        round.status = "crashed";
        round.crashed_at = new Date().toISOString();

        await store.setJSON(KEY, round);
        return response(round);
      }

      case "reset": {
        const freshRound = createEmptyRound();

        await store.setJSON(KEY, freshRound);
        return response(freshRound);
      }

      default:
        return response({
          error: "Unknown action."
        }, 400);
    }

  } catch (error) {
    console.error("Odds function error:", error);

    return response({
      error: "Server error."
    }, 500);
  }
};
