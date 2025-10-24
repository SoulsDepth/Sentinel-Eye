import { fetchVerdictFromFile } from '../api/verdictService.js';
import { setOLEDState } from '../ui/oledDisplay.js';
import { triggerSpillEffects, resetToNormal } from '../shared/utils.js';

export function setupTriggerButtons() {
    const imo = sessionStorage.getItem('selectedIMO');
    if (!imo) {
        console.warn("❌ No IMO selected. Trigger setup aborted.");
        return;
    }

    const triggers = {
        stop: 'stop.json',
        flip: 'flip.json',
        drift: 'drift.json'
    };

    Object.entries(triggers).forEach(([key, file]) => {
        const btn = document.getElementById(`${key}-btn`);
        if (!btn) return;

        btn.onclick = async () => {
            setOLEDState('flagged');
            const verdict = await fetchVerdictFromFile(file);

            if (!verdict || verdict.error) {
                console.warn("⚠️ Trigger verdict failed.");
                return;
            }

            setTimeout(() => {
                if (verdict.classification === 'spill') {
                    setOLEDState('spill', verdict.confidence);
                    triggerSpillEffects();
                } else {
                    setOLEDState('normal');
                    resetToNormal();
                }
            }, 2500);
        };
    });
}
