export async function fetchVerdictFromFile(filename) {
    try {
        const response = await fetch(`../assets/payloads/${filename}`);
        if (!response.ok) throw new Error("Payload file not found");
        const payload = await response.json();

        const verdictResponse = await fetch('http://localhost:8000/detect-anomaly-ais', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (!verdictResponse.ok) throw new Error("Backend verdict failed");
        return await verdictResponse.json();

    } catch (err) {
        console.warn("❌ Verdict fetch error:", err.message);
        return { error: true, message: err.message };
    }
}
