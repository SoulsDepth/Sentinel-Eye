window.addEventListener('DOMContentLoaded', () => {
    console.log("Page 2 DOM ready");

    if (typeof L === 'undefined') {
        console.error("Leaflet not loaded.");
        return;
    }

    // Config
    const API_BASE = "http://127.0.0.1:8000"; 
    // Global state
    let alertLocked = false;      
    let isTriggerRunning = false; // guard to prevent overlapping triggers

    const shipData = {
        "9232917": {
            icon: "../assets/icons/ship-prem.png",
            position: [15.5, 82.5],
            path: [
                [15.5, 82.5], [15.6, 82.7], [15.7, 83.0], [15.8, 83.3], [15.9, 83.6],
                [16.0, 83.9], [16.1, 84.2], [16.2, 84.5], [16.3, 84.8], [16.4, 85.1],
                [16.5, 85.4], [16.6, 85.7], [16.7, 86.0], [16.8, 86.3], [16.9, 86.6],
                [17.0, 86.9], [17.1, 87.2], [17.2, 87.5]
            ]
        },
        "9263734": {
            icon: "../assets/icons/ship-shakti.png",
            position: [18.87, 72.55],
            path: [
                [18.87, 72.55], [18.88, 72.35], [18.89, 72.15], [18.90, 71.95],
                [18.91, 71.75], [18.92, 71.55], [18.93, 71.35], [18.94, 71.15], [18.95, 70.95]
            ]
        },
        "9297498": {
            icon: "../assets/icons/ship-vaibhav.png",
            position: [10.11, 75.40],
            path: [
                [10.11, 75.40], [10.10, 75.20], [10.09, 75.00], [10.08, 74.80],
                [10.07, 74.60], [10.06, 74.40], [10.05, 74.20], [10.04, 74.00],
                [10.03, 73.80], [10.02, 73.60], [10.01, 73.40]
            ]
        }
    };

    // Active ship
    const imoFromSession = sessionStorage.getItem('selectedIMO');
    const imo = shipData[imoFromSession] ? imoFromSession : "9232917";
    if (!imoFromSession) {
        console.warn("⚠️ No selectedIMO in sessionStorage. Using default 9232917.");
    }
    const ship = shipData[imo];
    console.log("Active ship:", imo);

    // Map + marker
    const map = L.map('map').setView(ship.position, 6);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors'
    }).addTo(map);

    const shipIcon = L.divIcon({
        className: 'ship-marker',
        html: `<img class="ship-sprite" src="${ship.icon}" alt="ship">`,
        iconSize: [60, 60],
        iconAnchor: [30, 30]
    });
    const shipMarker = L.marker(ship.position, { icon: shipIcon }).addTo(map);

    // Movement loop
    const path = Array.isArray(ship.path) ? ship.path : [];
    if (path.length < 2) console.warn("⚠️ Invalid path for ship");
    let segment = 0;
    let progress = 0;
    let rafId = null;
    let running = true; // controls ship movement
    const speed = 0.005;

    function interpolate([ax, ay], [bx, by], t) {
        return [ax + (bx - ax) * t, ay + (by - ay) * t];
    }

    function loop() {
        if (!running || path.length < 2 || segment >= path.length - 1) return;
        progress += speed;
        if (progress >= 1) {
            progress = 0;
            segment++;
            if (segment >= path.length - 1) return;
        }
        const pos = interpolate(path[segment], path[segment + 1], progress);
        shipMarker.setLatLng(pos);
        rafId = requestAnimationFrame(loop);
    }

    function resumeMovement() {
        if (segment >= path.length - 1) return; // path ended
        running = true;
        rafId = requestAnimationFrame(loop);
    }

    rafId = requestAnimationFrame(loop);

    // OLED + buzzer elements
    const oledLed = document.getElementById('oled-led');
    const oledMsg = document.getElementById('oled-message');
    const oledBuzz = document.getElementById('oled-buzzer');

    // Buzzer audio
    let audioCtx, buzzerBuffer, buzzerSource;
    fetch('../assets/sounds/buzzer-sound.mp3')
        .then(r => r.ok ? r.arrayBuffer() : Promise.reject(new Error("buzzer mp3 not found")))
        .then(data => {
            audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            audioCtx.decodeAudioData(
                data,
                buf => buzzerBuffer = buf,
                err => console.warn("Decode error:", err)
            );
        })
        .catch(err => console.warn("Buzzer load skipped:", err.message));

    function playBuzzer() {
        try {
            if (!audioCtx || !buzzerBuffer) return;
            if (audioCtx.state === 'suspended') audioCtx.resume();
            stopBuzzer();
            buzzerSource = audioCtx.createBufferSource();
            buzzerSource.buffer = buzzerBuffer;
            buzzerSource.loop = true;
            buzzerSource.connect(audioCtx.destination);
            buzzerSource.start();
        } catch (e) {
            console.warn("Buzzer play blocked until user interaction:", e.message);
        }
    }

    function stopBuzzer() {
        try {
            if (buzzerSource) {
                buzzerSource.stop();
                buzzerSource.disconnect();
                buzzerSource = null;
            }
        } catch { /* noop */ }
    }

    // Ensure audio can start on first user interaction (any click in sidebar or body)
    document.addEventListener('click', () => {
        if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
    }, { once: true });

    document.querySelectorAll('#sidebar button').forEach(btn => {
        btn.addEventListener('click', () => {
            if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
        });
    });

    // Spill ring helpers
    let spillCircle = null;
    function getSpriteEl() {
        const el = shipMarker.getElement();
        return el && el.querySelector('.ship-sprite');
    }
    function withSprite(cb) {
        // Execute cb when the marker element exists
        const tryRun = () => {
            const sprite = getSpriteEl();
            if (sprite) cb(sprite);
            else requestAnimationFrame(tryRun);
        };
        tryRun();
    }
    function clearSpillCircle() {
        if (spillCircle) {
            map.removeLayer(spillCircle);
            spillCircle = null;
        }
    }
    function createSpillCircle() {
        clearSpillCircle();
        const center = shipMarker.getLatLng();
        spillCircle = L.circle(center, {
            radius: 80000,
            color: '#000',
            fillColor: '#000',
            fillOpacity: 0.5,
            weight: 0
        }).addTo(map);
    }

    function setOLEDState(state, confidence = null) {
        // If alert is locked, block any attempt to change state away from 'spill'
        if (alertLocked && state !== 'spill') return;

        // Lock on spill
        if (state === 'spill') alertLocked = true;

        // Clear spill ring when not in spill
        if (state !== 'spill') clearSpillCircle();

        // Reset LED and buzzer visuals
        if (oledLed) oledLed.className = 'led';
        if (oledBuzz) oledBuzz.classList.remove('buzzer-on');
        stopBuzzer();

        if (state === 'normal') {
            if (oledLed) oledLed.classList.add('led-green');
            if (oledMsg) oledMsg.textContent = 'Normal Movements!!!';
        } else if (state === 'flagged') {
            if (oledLed) oledLed.classList.add('led-yellow');
            if (oledMsg) oledMsg.textContent = 'Anomaly Flagged. Awaiting Confirmation!!!';
        } else if (state === 'spill') {
            if (oledLed) oledLed.classList.add('led-red', 'led-blink');
            if (oledBuzz) oledBuzz.classList.add('buzzer-on');
            const confText = (confidence !== null && confidence !== undefined)
                ? ` (Confidence: ${Math.round(confidence * 100)}%)`
                : '';
            if (oledMsg) oledMsg.textContent = `Oil Spill Detected!!!${confText}`;
            playBuzzer();
            createSpillCircle();
        }
    }

    const sequenceCache = new Map();

    async function loadSequenceFromFile(filename) {
        if (sequenceCache.has(filename)) return sequenceCache.get(filename);
        const res = await fetch(`../assets/payloads/${filename}`);
        if (!res.ok) throw new Error(`Failed to load ${filename}`);
        const data = await res.json();
        const cleanSeq = (data.sequence || []).map(f => ({
            sog: f.sog,
            cog: f.cog,
            heading: f.heading
        }));
        sequenceCache.set(filename, cleanSeq);
        return cleanSeq;
    }

    async function fetchVerdictFromBackend(eventType, shipId) {
        const fileMap = {
            normal: 'normal.json',
            stop: 'stop.json',
            flip: 'flip.json',
            drift: 'drift.json'
        };
        const filename = fileMap[eventType] || 'normal.json';

        const sequence = await loadSequenceFromFile(filename);

        const payload = {
            ship_id: shipId,
            event: eventType,
            sequence
        };

        console.log("Posting to backend:", payload);

        const res = await fetch(`${API_BASE}/detect-anomaly-ais`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });

        const body = await res.json().catch(() => ({}));
        console.log(`Backend response ${res.status}:`, body);
        return { status: res.status, body };
    }

    
    let heartbeatId = null;
    let heartbeatPaused = false;

    function startHeartbeat() {
        stopHeartbeat(); // ensure single interval
        heartbeatId = setInterval(async () => {
            if (heartbeatPaused || alertLocked) return;
            try {
                const { status, body: verdict } = await fetchVerdictFromBackend('normal', imo);
                if (status !== 200) {
                    console.warn("Heartbeat request failed:", status);
                    return;
                }

                if (verdict.is_anomaly) {
                    setOLEDState('spill', verdict.confidence);
                    running = false; // pause movement if anomaly during heartbeat
                    if (rafId) cancelAnimationFrame(rafId);
                } else {
                    setOLEDState('normal');
                    if (!running) resumeMovement();
                }
            } catch (e) {
                console.warn("Heartbeat error:", e.message);
            }
        }, 5000);
    }

    function stopHeartbeat() {
        if (heartbeatId) {
            clearInterval(heartbeatId);
            heartbeatId = null;
        }
    }

    
    async function handleTrigger(mode) {
        if (isTriggerRunning) {
            console.log("Trigger ignored: previous action still processing");
            return;
        }
        isTriggerRunning = true;

        try {
            // User intervention: allow state to change from locked spill
            alertLocked = false;

            // Pause movement and heartbeat during the cycle
            running = false;
            if (rafId) cancelAnimationFrame(rafId);
            heartbeatPaused = true;

            // Sprite micro-animations (visual flair per mode)
            withSprite((sprite) => {
                sprite.classList.remove('sprite-flip', 'sprite-drift');
                requestAnimationFrame(() => {
                    requestAnimationFrame(() => {
                        if (mode === 'flip') sprite.classList.add('sprite-flip');
                        if (mode === 'drift') sprite.classList.add('sprite-drift');
                    });
                });
            });

            // OLED suspense
            setOLEDState('flagged');

            // Fetch backend verdict for the triggered event
            const { status, body: verdict } = await fetchVerdictFromBackend(mode, imo);
            if (status !== 200 || !verdict) {
                console.warn("Trigger verdict failed.");
                // Resume nominal state if backend fails
                setOLEDState('normal');
                heartbeatPaused = false;
                resumeMovement();
                return;
            }

            // Suspense delay to mirror backend CNN invocation
            setTimeout(() => {
                if (verdict.classification === 'spill') {
                    setOLEDState('spill', verdict.confidence); // lock and persist
                    // Keep movement paused; heartbeat will skip while locked
                } else {
                    setOLEDState('normal');
                    withSprite(sp => sp.classList.remove('sprite-flip', 'sprite-drift'));
                    resumeMovement();
                }
                heartbeatPaused = false;
            }, 2500);
        } finally {
            // Let the next trigger in after the suspense window
            setTimeout(() => { isTriggerRunning = false; }, 2600);
        }
    }

    // Bind buttons
    const stopBtn = document.getElementById('stop-btn');
    const flipBtn = document.getElementById('flip-btn');
    const driftBtn = document.getElementById('drift-btn');

    if (stopBtn) stopBtn.onclick = () => handleTrigger('stop');
    if (flipBtn) flipBtn.onclick = () => handleTrigger('flip');
    if (driftBtn) driftBtn.onclick = () => handleTrigger('drift');

    // Init OLED + heartbeat
    setOLEDState('normal');
    startHeartbeat();
    console.log("Page 2 initialized");
});