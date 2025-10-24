import { fetchVerdictFromFile } from '../api/verdictService.js';
import { setOLEDState } from '../ui/oledDisplay.js';
import { triggerSpillEffects, resetToNormal } from '../shared/utils.js';

let heartbeatInterval = null;

export function startHeartbeatLoop() {
    const imo = sessionStorage.getItem('selectedIMO');
    if (!imo) {
        console.warn("❌ No IMO selected. Heartbeat loop aborted.");
        return;
    }

    heartbeatInterval = setInterval(async () => {
        const verdict = await fetchVerdictFromFile('normal.json');

        if (!verdict || verdict.error) {
            console.warn("⚠️ Verdict fetch failed or malformed.");
            return;
        }

        if (verdict.is_anomaly) {
            setOLEDState('spill', verdict.confidence);
            triggerSpillEffects();
        } else {
            setOLEDState('normal');
            resetToNormal();
        }
    }, 5000);
}

export function stopHeartbeatLoop() {
    if (heartbeatInterval) {
        clearInterval(heartbeatInterval);
        heartbeatInterval = null;
    }
}
