export function setOLEDState(state, confidence = null) {
    const oledLed = document.getElementById('oled-led');
    const oledMsg = document.getElementById('oled-message');
    const oledBuzz = document.getElementById('oled-buzzer');

    if (oledLed) oledLed.className = 'led';
    if (oledBuzz) oledBuzz.classList.remove('buzzer-on');

    if (state === 'normal') {
        oledLed.classList.add('led-green');
        oledMsg.textContent = 'Normal Movements!!!';
    } else if (state === 'flagged') {
        oledLed.classList.add('led-yellow');
        oledMsg.textContent = 'Anomaly Flagged. Awaiting Confirmation!!!';
    } else if (state === 'spill') {
        oledLed.classList.add('led-red', 'led-blink');
        oledBuzz.classList.add('buzzer-on');
        const confidenceText = confidence !== null ? `Confidence: ${Math.round(confidence * 100)}%` : '';
        oledMsg.textContent = `Oil Spill Detected!!!\n${confidenceText}`;
    }
}
