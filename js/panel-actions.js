
window.handlePanelAction = function(panel) {
    const bet = (typeof bets !== "undefined" && bets)
        ? bets[panel]
        : null;

    if (bet && bet.placed && !bet.cashedOut) {
        return cashOut(panel);
    }

    return placeBet(panel);
};
