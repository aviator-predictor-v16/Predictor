
let balance = 200000;
let currency = "NGN";
let round = null;

let bets = {
    1: {
        placed: false,
        amount: 0,
        cashedOut: false,
        payout: 0,
        credited: false
    },
    2: {
        placed: false,
        amount: 0,
        cashedOut: false,
        payout: 0,
        credited: false
    }
};

let currentMultiplier = 1;

let flightTimer = null;
let flightStartedAt = null;
let bettingTimer = null;
let bettingCountdown = 5;

let startPending = false;
let isCrashing = false;

let historyItems = [];
let roundRefreshTimer = null;
let sponsorCountdownActive = false;
let sponsorCountdownTimer = null;
let waitingForNextFlight = false;
let roundMonitorTimer = null;