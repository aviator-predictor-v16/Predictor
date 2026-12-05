
async function apiRequest(action, extra = {}) {
    const response = await fetch(API, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            action,
            ...extra
        })
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.error || "Request failed");
    }

    return data;
}

async function getRound() {
    const response = await fetch(API, {
        cache: "no-store"
    });

    if (!response.ok) {
        throw new Error("Could not connect to the server.");
    }

    return await response.json();
}
