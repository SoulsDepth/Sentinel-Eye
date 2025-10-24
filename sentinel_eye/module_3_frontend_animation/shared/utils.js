let verdictCycle = 0;

export function getNextVerdict() {
    verdictCycle += 1;
    return verdictCycle % 2 === 1 ? 'spill' : 'clean';
}

export function triggerSpillEffects() {
    const led = document.querySelector('.led');
    if (led) {
        led.classList.remove('led-yellow', 'led-green');
        led.classList.add('led-red');
    }

    const buzzer = document.querySelector('.buzzer');
    if (buzzer) {
        buzzer.classList.add('buzzer-on');
    }

    const marker = document.querySelector('.ship-marker');
    if (marker) {
        marker.classList.add('spill-highlight');
    }
}

export function resetToNormal() {
    const led = document.querySelector('.led');
    if (led) {
        led.classList.remove('led-red');
        led.classList.add('led-green');
    }

    const buzzer = document.querySelector('.buzzer');
    if (buzzer) {
        buzzer.classList.remove('buzzer-on');
    }

    const marker = document.querySelector('.ship-marker');
    if (marker) {
        marker.classList.remove('spill-highlight');
    }
}
