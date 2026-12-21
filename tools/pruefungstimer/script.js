/**
 * Prüfungs-Uhr
 *
 * Zeigt die aktuelle Uhrzeit und das Datum sowie Klasse oder Name, Anfang, Dauer,
 * verbleibende Zeit und geplantes Ende einer Prüfung. Prüfung und Name werden im
 * localStorage gesichert, damit sie ein versehentliches Neuladen der Seite überstehen.
 */
(() => {
    'use strict';

    // ---------- Einstellungen ----------

    /** Schlüssel im localStorage. Mit Präfix, weil sich alle Seiten unter
     *  derselben github.io-Adresse einen gemeinsamen Speicher teilen. */
    const STORAGE_KEY = 'pruefungsuhr.exam';
    /** Klasse oder Name; gilt nur für den Tag, an dem er eingetragen wurde. */
    const NAME_STORAGE_KEY = 'pruefungsuhr.name';
    /** Schlüssel der früheren Fassung (nur Uhrzeit ohne Datum) – wird entfernt. */
    const LEGACY_STORAGE_KEY = 'examData';

    const EXTEND_MINUTES = 5;
    const DEFAULT_DURATION = 60;
    /** Größte zulässige Dauer in Minuten; muss zum max-Attribut im HTML passen. */
    const MAX_DURATION = 720;
    /** So lange nach dem Ende wird eine gespeicherte Prüfung beim Laden noch übernommen. */
    const KEEP_AFTER_END_MS = 60 * 60 * 1000;
    const MS_PER_MINUTE = 60 * 1000;

    /** Datum wie „Freitag, 18. Dezember 2026“. */
    const DATE_FORMAT = new Intl.DateTimeFormat('de-DE', {
        weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
    });

    /* QR-Code zur Seite auf GitHub Pages, wie in den Animationen. Erzeugt mit Python qrcode,
       Fehlerkorrektur M (Skill animation-erstellen, scripts/qr_buehne.py) – keine Bibliothek in der Seite.
       Adresse ändern: QR neu erzeugen, nicht von Hand. */
    const QR = {"url": "https://kh-wss.github.io/unterrichtsunterlagen/tools/pruefungstimer/", "n": 37, "d": "M0 0h7v1h-7zM10 0h2v1h-2zM16 0h2v1h-2zM23 0h2v1h-2zM26 0h1v1h-1zM28 0h1v1h-1zM30 0h7v1h-7zM0 1h1v1h-1zM6 1h1v1h-1zM10 1h1v1h-1zM15 1h1v1h-1zM18 1h1v1h-1zM20 1h1v1h-1zM22 1h1v1h-1zM24 1h4v1h-4zM30 1h1v1h-1zM36 1h1v1h-1zM0 2h1v1h-1zM2 2h3v1h-3zM6 2h1v1h-1zM8 2h1v1h-1zM10 2h2v1h-2zM13 2h2v1h-2zM16 2h1v1h-1zM18 2h1v1h-1zM21 2h4v1h-4zM26 2h1v1h-1zM28 2h1v1h-1zM30 2h1v1h-1zM32 2h3v1h-3zM36 2h1v1h-1zM0 3h1v1h-1zM2 3h3v1h-3zM6 3h1v1h-1zM8 3h1v1h-1zM10 3h1v1h-1zM12 3h1v1h-1zM14 3h4v1h-4zM22 3h1v1h-1zM24 3h4v1h-4zM30 3h1v1h-1zM32 3h3v1h-3zM36 3h1v1h-1zM0 4h1v1h-1zM2 4h3v1h-3zM6 4h1v1h-1zM8 4h6v1h-6zM15 4h3v1h-3zM19 4h2v1h-2zM22 4h3v1h-3zM28 4h1v1h-1zM30 4h1v1h-1zM32 4h3v1h-3zM36 4h1v1h-1zM0 5h1v1h-1zM6 5h1v1h-1zM8 5h1v1h-1zM10 5h2v1h-2zM13 5h1v1h-1zM17 5h1v1h-1zM20 5h1v1h-1zM22 5h1v1h-1zM26 5h2v1h-2zM30 5h1v1h-1zM36 5h1v1h-1zM0 6h7v1h-7zM8 6h1v1h-1zM10 6h1v1h-1zM12 6h1v1h-1zM14 6h1v1h-1zM16 6h1v1h-1zM18 6h1v1h-1zM20 6h1v1h-1zM22 6h1v1h-1zM24 6h1v1h-1zM26 6h1v1h-1zM28 6h1v1h-1zM30 6h7v1h-7zM8 7h1v1h-1zM11 7h1v1h-1zM14 7h2v1h-2zM17 7h3v1h-3zM21 7h3v1h-3zM26 7h1v1h-1zM28 7h1v1h-1zM0 8h1v1h-1zM2 8h5v1h-5zM10 8h1v1h-1zM12 8h1v1h-1zM16 8h1v1h-1zM21 8h1v1h-1zM23 8h1v1h-1zM25 8h2v1h-2zM30 8h5v1h-5zM0 9h1v1h-1zM3 9h1v1h-1zM5 9h1v1h-1zM8 9h2v1h-2zM11 9h1v1h-1zM13 9h3v1h-3zM18 9h1v1h-1zM20 9h2v1h-2zM23 9h1v1h-1zM25 9h1v1h-1zM28 9h2v1h-2zM31 9h1v1h-1zM35 9h1v1h-1zM0 10h5v1h-5zM6 10h1v1h-1zM11 10h6v1h-6zM19 10h1v1h-1zM21 10h2v1h-2zM27 10h2v1h-2zM35 10h2v1h-2zM0 11h1v1h-1zM2 11h2v1h-2zM5 11h1v1h-1zM7 11h3v1h-3zM11 11h1v1h-1zM13 11h3v1h-3zM18 11h5v1h-5zM26 11h4v1h-4zM31 11h2v1h-2zM36 11h1v1h-1zM0 12h1v1h-1zM6 12h1v1h-1zM9 12h1v1h-1zM12 12h2v1h-2zM15 12h1v1h-1zM17 12h1v1h-1zM19 12h1v1h-1zM22 12h1v1h-1zM24 12h4v1h-4zM29 12h2v1h-2zM32 12h5v1h-5zM1 13h1v1h-1zM5 13h1v1h-1zM13 13h2v1h-2zM16 13h1v1h-1zM19 13h2v1h-2zM23 13h1v1h-1zM25 13h2v1h-2zM31 13h1v1h-1zM1 14h1v1h-1zM3 14h1v1h-1zM6 14h1v1h-1zM13 14h3v1h-3zM18 14h1v1h-1zM20 14h1v1h-1zM22 14h1v1h-1zM25 14h4v1h-4zM30 14h4v1h-4zM35 14h2v1h-2zM2 15h1v1h-1zM4 15h1v1h-1zM8 15h1v1h-1zM13 15h1v1h-1zM24 15h1v1h-1zM29 15h1v1h-1zM31 15h2v1h-2zM35 15h1v1h-1zM3 16h1v1h-1zM5 16h2v1h-2zM8 16h1v1h-1zM10 16h3v1h-3zM15 16h1v1h-1zM18 16h10v1h-10zM30 16h1v1h-1zM32 16h1v1h-1zM34 16h3v1h-3zM1 17h1v1h-1zM3 17h3v1h-3zM8 17h1v1h-1zM12 17h1v1h-1zM14 17h3v1h-3zM23 17h1v1h-1zM28 17h1v1h-1zM31 17h1v1h-1zM34 17h2v1h-2zM3 18h2v1h-2zM6 18h5v1h-5zM17 18h2v1h-2zM20 18h1v1h-1zM22 18h1v1h-1zM26 18h3v1h-3zM31 18h6v1h-6zM0 19h2v1h-2zM4 19h1v1h-1zM7 19h2v1h-2zM10 19h5v1h-5zM16 19h1v1h-1zM21 19h1v1h-1zM27 19h2v1h-2zM30 19h4v1h-4zM36 19h1v1h-1zM0 20h5v1h-5zM6 20h2v1h-2zM9 20h1v1h-1zM12 20h2v1h-2zM16 20h2v1h-2zM22 20h7v1h-7zM30 20h1v1h-1zM32 20h3v1h-3zM5 21h1v1h-1zM11 21h3v1h-3zM16 21h2v1h-2zM19 21h5v1h-5zM28 21h1v1h-1zM33 21h1v1h-1zM2 22h1v1h-1zM4 22h3v1h-3zM10 22h1v1h-1zM14 22h4v1h-4zM21 22h1v1h-1zM24 22h6v1h-6zM31 22h3v1h-3zM35 22h2v1h-2zM0 23h4v1h-4zM8 23h4v1h-4zM13 23h1v1h-1zM15 23h5v1h-5zM21 23h3v1h-3zM26 23h1v1h-1zM29 23h1v1h-1zM31 23h2v1h-2zM35 23h2v1h-2zM0 24h7v1h-7zM8 24h2v1h-2zM11 24h2v1h-2zM14 24h3v1h-3zM21 24h1v1h-1zM23 24h8v1h-8zM32 24h1v1h-1zM34 24h1v1h-1zM36 24h1v1h-1zM0 25h5v1h-5zM9 25h1v1h-1zM13 25h3v1h-3zM18 25h1v1h-1zM20 25h4v1h-4zM25 25h2v1h-2zM28 25h2v1h-2zM31 25h1v1h-1zM34 25h1v1h-1zM0 26h1v1h-1zM2 26h2v1h-2zM6 26h1v1h-1zM8 26h4v1h-4zM13 26h1v1h-1zM15 26h2v1h-2zM19 26h1v1h-1zM21 26h2v1h-2zM27 26h1v1h-1zM29 26h1v1h-1zM31 26h2v1h-2zM34 26h3v1h-3zM0 27h1v1h-1zM4 27h1v1h-1zM8 27h1v1h-1zM10 27h1v1h-1zM15 27h1v1h-1zM19 27h3v1h-3zM24 27h1v1h-1zM29 27h4v1h-4zM36 27h1v1h-1zM0 28h1v1h-1zM2 28h1v1h-1zM4 28h1v1h-1zM6 28h1v1h-1zM10 28h2v1h-2zM14 28h2v1h-2zM17 28h1v1h-1zM19 28h2v1h-2zM22 28h11v1h-11zM34 28h3v1h-3zM8 29h1v1h-1zM10 29h1v1h-1zM12 29h3v1h-3zM16 29h1v1h-1zM18 29h3v1h-3zM23 29h2v1h-2zM26 29h1v1h-1zM28 29h1v1h-1zM32 29h2v1h-2zM0 30h7v1h-7zM11 30h2v1h-2zM14 30h2v1h-2zM18 30h1v1h-1zM22 30h1v1h-1zM24 30h2v1h-2zM28 30h1v1h-1zM30 30h1v1h-1zM32 30h1v1h-1zM34 30h3v1h-3zM0 31h1v1h-1zM6 31h1v1h-1zM8 31h2v1h-2zM11 31h1v1h-1zM15 31h2v1h-2zM19 31h1v1h-1zM23 31h2v1h-2zM26 31h1v1h-1zM28 31h1v1h-1zM32 31h2v1h-2zM36 31h1v1h-1zM0 32h1v1h-1zM2 32h3v1h-3zM6 32h1v1h-1zM8 32h4v1h-4zM14 32h2v1h-2zM18 32h1v1h-1zM20 32h3v1h-3zM24 32h9v1h-9zM34 32h2v1h-2zM0 33h1v1h-1zM2 33h3v1h-3zM6 33h1v1h-1zM8 33h1v1h-1zM13 33h1v1h-1zM15 33h3v1h-3zM21 33h1v1h-1zM23 33h1v1h-1zM26 33h1v1h-1zM28 33h3v1h-3zM32 33h1v1h-1zM36 33h1v1h-1zM0 34h1v1h-1zM2 34h3v1h-3zM6 34h1v1h-1zM8 34h1v1h-1zM10 34h2v1h-2zM14 34h1v1h-1zM17 34h1v1h-1zM20 34h3v1h-3zM24 34h1v1h-1zM26 34h1v1h-1zM29 34h1v1h-1zM33 34h1v1h-1zM35 34h2v1h-2zM0 35h1v1h-1zM6 35h1v1h-1zM10 35h1v1h-1zM12 35h2v1h-2zM16 35h1v1h-1zM18 35h1v1h-1zM21 35h2v1h-2zM26 35h1v1h-1zM28 35h1v1h-1zM30 35h1v1h-1zM32 35h1v1h-1zM36 35h1v1h-1zM0 36h7v1h-7zM8 36h2v1h-2zM12 36h1v1h-1zM14 36h1v1h-1zM16 36h2v1h-2zM20 36h1v1h-1zM22 36h1v1h-1zM24 36h3v1h-3zM30 36h1v1h-1zM32 36h5v1h-5z"};
    /** Ruhezone um den Code in Modulen (Norm: 4). */
    const QR_QUIET_ZONE = 4;

    /* Signal bei Ablauf der Prüfungszeit: drei weiche Pieptöne (Sinus, sanft ein- und ausgeblendet). */
    const BEEP_FREQUENCY = 880;   // Hz (Ton a'')
    const BEEP_COUNT = 3;
    const BEEP_LENGTH = 0.25;     // s je Ton
    const BEEP_PAUSE = 0.2;       // s zwischen den Tönen
    const BEEP_VOLUME = 0.3;      // 0 … 1
    const AudioContextClass = window.AudioContext || window.webkitAudioContext || null;

    /** In einem Rahmen (Seitenansicht der Übersicht, Moodle) den Bildschirm nicht wach halten. */
    const IN_FRAME = window.self !== window.top;

    // ---------- Elemente ----------

    const el = {
        clock: document.getElementById('currentTime'),
        date: document.getElementById('currentDate'),
        inputName: document.getElementById('inputName'),
        qrPlaceholder: document.getElementById('qrPlaceholder'),
        qrCode: document.getElementById('qrCode'),
        qrImage: document.getElementById('qrImage'),
        form: document.getElementById('controls'),
        inputStart: document.getElementById('inputStart'),
        inputDuration: document.getElementById('inputDuration'),
        btnExtend: document.getElementById('btnExtend'),
        btnReset: document.getElementById('btnReset'),
        btnSound: document.getElementById('btnSound'),
        soundHint: document.getElementById('soundHint'),
        wakeHint: document.getElementById('wakeHint'),
        displayStart: document.getElementById('displayStart'),
        durationValue: document.getElementById('durationValue'),
        displayEnd: document.getElementById('displayEnd'),
        displayRemaining: document.getElementById('displayRemaining'),
    };

    // ---------- Zustand ----------

    /**
     * Eingestellte Prüfung oder null.
     * start: Zeitpunkt in ms seit 1970 (mit Datum, damit eine Prüfung von
     * gestern nicht als heutige erscheint), duration: Dauer in Minuten.
     * @type {{start: number, duration: number} | null}
     */
    let exam = null;

    /** true, sobald das Feld „Anfang“ von Hand geändert wurde (bis zum Übernehmen oder Zurücksetzen). */
    let startEdited = false;

    /** Phase beim letzten Takt – zum Erkennen des Übergangs „läuft“ → „abgelaufen“. */
    let previousPhase = 'none';

    /** Für den Ton; erst nach einer Bedienung erlaubt der Browser ihn (siehe unlockAudio). */
    let audioContext = null;

    /** Bildschirm wach halten: 'off' (nicht angefordert), 'requesting', 'held', 'failed'. */
    let wakeLockState = 'off';

    // ---------- Zeit-Hilfen ----------

    const pad = (n) => String(n).padStart(2, '0');
    const formatHM = (date) => `${pad(date.getHours())}:${pad(date.getMinutes())}`;
    const formatHMS = (date) => `${formatHM(date)}:${pad(date.getSeconds())}`;
    /** Kalendertag in Ortszeit, z. B. „2026-12-18“. */
    const dayKey = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

    const examEnd = () => exam.start + exam.duration * MS_PER_MINUTE;

    /** @returns {'none' | 'pending' | 'running' | 'ended'} */
    function phaseAt(now) {
        if (!exam) return 'none';
        if (now < exam.start) return 'pending';
        if (now < examEnd()) return 'running';
        return 'ended';
    }

    /**
     * Solange keine Prüfung ansteht oder läuft und das Feld nicht von Hand
     * geändert wurde, zeigt „Anfang“ die aktuelle Uhrzeit. So gilt beim
     * Übernehmen der Zeitpunkt des Klicks und nicht der des Seitenaufrufs.
     */
    function startFollowsClock(now) {
        const phase = phaseAt(now);
        return !startEdited && (phase === 'none' || phase === 'ended');
    }

    /** Startzeitpunkt für „Übernehmen“ in ms – oder null bei ungültiger Eingabe. */
    function resolveStart(now) {
        if (startFollowsClock(now)) {
            return new Date(now).setSeconds(0, 0);
        }
        if (!startEdited) {
            return exam.start; // Prüfung steht an oder läuft: nur die Dauer ändert sich
        }
        const match = /^(\d{2}):(\d{2})/.exec(el.inputStart.value);
        if (!match) return null;
        return new Date(now).setHours(Number(match[1]), Number(match[2]), 0, 0);
    }

    function isValidDuration(value) {
        return Number.isInteger(value) && value >= 1 && value <= MAX_DURATION;
    }

    // ---------- Speicher ----------
    // Der Zugriff kann scheitern (z. B. privater Modus, gesperrte Websitedaten);
    // die Uhr läuft dann ohne Sicherung weiter.

    function readStoredExam(now) {
        try {
            localStorage.removeItem(LEGACY_STORAGE_KEY);
            const data = JSON.parse(localStorage.getItem(STORAGE_KEY));
            const valid = data !== null && typeof data === 'object'
                && Number.isFinite(data.start) && isValidDuration(data.duration);
            const end = valid ? data.start + data.duration * MS_PER_MINUTE : 0;
            if (!valid || now > end + KEEP_AFTER_END_MS) {
                localStorage.removeItem(STORAGE_KEY);
                return null;
            }
            return { start: data.start, duration: data.duration };
        } catch {
            return null;
        }
    }

    function storeExam() {
        try {
            if (exam) {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(exam));
            } else {
                localStorage.removeItem(STORAGE_KEY);
            }
        } catch {
            // ohne Speicher weiterarbeiten
        }
    }

    /** Gespeicherter Name vom selben Tag – ältere Einträge werden entfernt. */
    function readStoredName(today) {
        try {
            const data = JSON.parse(localStorage.getItem(NAME_STORAGE_KEY));
            if (data !== null && typeof data === 'object'
                && typeof data.text === 'string' && data.day === today) {
                return data.text;
            }
            localStorage.removeItem(NAME_STORAGE_KEY);
        } catch {
            // ohne Speicher weiterarbeiten
        }
        return '';
    }

    function storeName() {
        try {
            const text = el.inputName.value;
            if (text.trim()) {
                localStorage.setItem(NAME_STORAGE_KEY, JSON.stringify({ text, day: dayKey(new Date()) }));
            } else {
                localStorage.removeItem(NAME_STORAGE_KEY);
            }
        } catch {
            // ohne Speicher weiterarbeiten
        }
    }

    // ---------- Anzeige ----------

    /** Schreibt nur bei Änderung, damit der Browser nicht jede Sekunde alles neu setzt. */
    function setText(node, text) {
        if (node.textContent !== text) node.textContent = text;
    }

    function remainingText(phase, now) {
        if (phase === 'ended') {
            // Überziehung läuft (rot) ins Minus weiter: volle Minuten seit dem Ende, in der ersten Minute „00:00“.
            // Stunden ohne führende Null: „−0:05“ ist so breit wie „00:44“, die Zeile verrutscht nicht.
            const over = Math.floor((now - examEnd()) / MS_PER_MINUTE);
            return over === 0 ? '00:00' : `\u2212${Math.floor(over / 60)}:${pad(over % 60)}`;
        }
        if (phase !== 'running') return '--:--';
        // Aufgerundet: „00:00“ erscheint erst, wenn die Zeit wirklich abgelaufen ist.
        const minutes = Math.ceil((examEnd() - now) / MS_PER_MINUTE);
        return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
    }

    function render() {
        const nowDate = new Date();
        const now = nowDate.getTime();
        const phase = phaseAt(now);

        setText(el.clock, formatHMS(nowDate));
        setText(el.date, DATE_FORMAT.format(nowDate));

        setText(el.displayStart, exam ? formatHM(new Date(exam.start)) : '--:--');
        setText(el.durationValue, exam ? String(exam.duration) : '--');
        setText(el.displayEnd, exam ? formatHM(new Date(examEnd())) : '--:--');

        setText(el.displayRemaining, remainingText(phase, now));
        el.displayRemaining.dataset.phase = phase;

        el.btnExtend.disabled = !exam || exam.duration + EXTEND_MINUTES > MAX_DURATION;

        // Hinweis, solange das Signal am Ende nicht ertönen könnte
        const soundReady = audioContext !== null && audioContext.state === 'running';
        el.soundHint.hidden = !AudioContextClass || soundReady || (phase !== 'pending' && phase !== 'running');
        // Hinweis, wenn der Browser den Bildschirm nicht wach halten kann
        el.wakeHint.hidden = wakeLockState !== 'failed' || (phase !== 'pending' && phase !== 'running');

        // Feld „Anfang“ mitführen – nicht, während es den Fokus hat.
        if (startFollowsClock(now) && document.activeElement !== el.inputStart) {
            const current = formatHM(nowDate);
            if (el.inputStart.value !== current) el.inputStart.value = current;
        }
    }

    /** Eingabefelder auf die eingestellte Prüfung setzen. */
    function syncInputs() {
        el.inputStart.value = formatHM(new Date(exam.start));
        el.inputDuration.value = String(exam.duration);
    }

    // ---------- Aktionen ----------

    function applySettings(event) {
        event.preventDefault();
        const now = Date.now();
        const start = resolveStart(now);
        const duration = Number(el.inputDuration.value);
        if (start === null || !isValidDuration(duration)) return;

        exam = { start, duration };
        startEdited = false;
        storeExam();
        syncInputs();
        render();
    }

    function extendExam() {
        if (!exam || exam.duration + EXTEND_MINUTES > MAX_DURATION) return;
        exam = { start: exam.start, duration: exam.duration + EXTEND_MINUTES };
        storeExam();
        el.inputDuration.value = String(exam.duration);
        render();
    }

    function resetExam() {
        exam = null;
        startEdited = false;
        storeExam();
        el.inputName.value = '';
        storeName();
        el.inputDuration.value = String(DEFAULT_DURATION);
        render(); // setzt „Anfang“ wieder auf die aktuelle Uhrzeit
    }

    // ---------- QR-Code ----------

    /** Zeichnet den Code einmal als SVG (weißes Feld mit Ruhezone, Module schwarz). */
    function buildQrImage() {
        const size = QR.n + 2 * QR_QUIET_ZONE;
        el.qrImage.innerHTML =
            `<svg viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges" aria-hidden="true">`
            + `<rect width="${size}" height="${size}" fill="#fff"/>`
            + `<path d="${QR.d}" fill="#000" transform="translate(${QR_QUIET_ZONE} ${QR_QUIET_ZONE})"/></svg>`;
        el.qrCode.dataset.url = QR.url;
    }

    /** Code oder Platzhalter zeigen; der Fokus wandert mit, damit Enter erneut umschaltet. */
    function showQr(visible, moveFocus) {
        el.qrCode.hidden = !visible;
        el.qrPlaceholder.hidden = visible;
        if (moveFocus) (visible ? el.qrCode : el.qrPlaceholder).focus({ preventScroll: true });
    }

    // ---------- Takt ----------

    /** Aktualisiert die Anzeige jeweils zum Sekundenwechsel (kein Auslassen oder Stottern). */
    function tick() {
        render();
        const phase = phaseAt(Date.now());
        if (previousPhase === 'running' && phase === 'ended') playEndSignal();
        previousPhase = phase;
        setTimeout(tick, 1000 - (Date.now() % 1000));
    }

    // ---------- Bildschirm wach halten ----------

    /** Screen Wake Lock: Bildschirm geht nicht aus und der Rechner nicht in den Ruhezustand,
     *  solange die Seite sichtbar ist (Tab im Vordergrund, Fenster nicht minimiert).
     *  Firefox ab 126, Chrome und Edge ab 84, Safari ab 16.4. */
    async function requestWakeLock() {
        if (IN_FRAME || document.hidden || wakeLockState === 'held' || wakeLockState === 'requesting') return;
        if (!('wakeLock' in navigator)) {
            wakeLockState = 'failed';
            render();
            return;
        }
        wakeLockState = 'requesting';
        try {
            const sentinel = await navigator.wakeLock.request('screen');
            wakeLockState = 'held';
            sentinel.addEventListener('release', () => {
                wakeLockState = 'off';
                requestWakeLock(); // noch sichtbar (z. B. vom System freigegeben): gleich wieder anfordern
            });
        } catch {
            wakeLockState = 'failed';
        }
        render();
    }

    // ---------- Ton ----------

    /** Browser spielen Ton erst nach einem Klick oder Tastendruck auf der Seite ab.
     *  Nach dem Neuladen also einmal in die Seite klicken; bis dahin steht unten ein Hinweis.
     *  @returns {Promise<void>} erfüllt, sobald der Ton freigegeben ist */
    function unlockAudio() {
        if (!AudioContextClass) return Promise.reject(new Error('Kein Web Audio'));
        if (!audioContext) {
            audioContext = new AudioContextClass();
            audioContext.addEventListener('statechange', () => render()); // Hinweis aktualisieren
        }
        return audioContext.state === 'running' ? Promise.resolve() : audioContext.resume();
    }

    /** Für die Seitenereignisse: Fehler (Ton weiter gesperrt) zeigt der Hinweis an. */
    function unlockAudioQuietly() {
        unlockAudio().catch(() => {});
    }

    function testSound() {
        unlockAudio().then(playEndSignal).catch(() => {});
    }

    function playEndSignal() {
        if (!audioContext || audioContext.state !== 'running') return;
        const t0 = audioContext.currentTime + 0.05;
        for (let i = 0; i < BEEP_COUNT; i++) {
            const start = t0 + i * (BEEP_LENGTH + BEEP_PAUSE);
            const end = start + BEEP_LENGTH;
            const osc = audioContext.createOscillator();
            const gain = audioContext.createGain();
            osc.type = 'sine';
            osc.frequency.value = BEEP_FREQUENCY;
            // Weich ein- und ausblenden, sonst knackt es
            gain.gain.setValueAtTime(0, start);
            gain.gain.linearRampToValueAtTime(BEEP_VOLUME, start + 0.02);
            gain.gain.setValueAtTime(BEEP_VOLUME, end - 0.06);
            gain.gain.linearRampToValueAtTime(0, end);
            osc.connect(gain).connect(audioContext.destination);
            osc.start(start);
            osc.stop(end + 0.01);
        }
    }

    // ---------- Start ----------

    el.form.addEventListener('submit', applySettings);
    el.btnExtend.addEventListener('click', extendExam);
    el.btnReset.addEventListener('click', resetExam);
    el.btnSound.addEventListener('click', testSound);
    el.inputStart.addEventListener('input', () => { startEdited = true; });
    el.inputName.addEventListener('input', storeName);
    el.inputName.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') el.inputName.blur(); // Eingabe fertig: keine Schreibmarke am Beamer
    });
    el.qrPlaceholder.addEventListener('click', () => showQr(true, true));
    el.qrCode.addEventListener('click', () => showQr(false, true));
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) return;
        render();            // nach Tab-Wechsel sofort aktuell
        requestWakeLock();   // der Browser gibt die Sperre beim Verbergen frei
    });
    // Mehrere Ereignisse, weil Browser unterschiedlich festlegen, welches als Bedienung zählt
    for (const type of ['pointerdown', 'click', 'touchend', 'keydown']) {
        document.addEventListener(type, unlockAudioQuietly);
    }

    buildQrImage();
    const params = new URLSearchParams(location.search);
    showQr(params.has('qr') && params.get('qr') !== '0', false); // ?qr=1: Code gleich zeigen

    el.inputName.value = readStoredName(dayKey(new Date()));
    exam = readStoredExam(Date.now());
    if (exam) {
        syncInputs();
    } else {
        el.inputDuration.value = String(DEFAULT_DURATION);
    }
    tick();
    requestWakeLock();
})();
