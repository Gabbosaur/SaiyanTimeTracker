// ===== UTILITY FUNCTIONS =====

const FERIE_TOTAL = 160;
const PERMESSI_TOTAL = 112;
const WORK_START_HOUR = 9;   // default inizio giornata lavorativa
const WORK_DAY_HOURS = 9;    // default ore totali (include pausa pranzo)
const MONTHS_IT = ['Gennaio','Febbraio','Marzo','Aprile','Maggio','Giugno','Luglio','Agosto','Settembre','Ottobre','Novembre','Dicembre'];
const DAYS_IT = ['Lu','Ma','Me','Gi','Ve','Sa','Do'];

function getWorkStartHour() {
    try {
        const s = JSON.parse(localStorage.getItem('saiyan_work_schedule') || 'null');
        return s && s.startHour != null ? s.startHour : WORK_START_HOUR;
    } catch { return WORK_START_HOUR; }
}

function getWorkDayHours() {
    try {
        const s = JSON.parse(localStorage.getItem('saiyan_work_schedule') || 'null');
        return s && s.dayHours != null ? s.dayHours : WORK_DAY_HOURS;
    } catch { return WORK_DAY_HOURS; }
}

function saveWorkSchedule(startHour, dayHours) {
    localStorage.setItem('saiyan_work_schedule', JSON.stringify({ startHour, dayHours }));
}

function fmtHour(h) {
    return `${String(h).padStart(2, '0')}:00`;
}

function formatDate(y, m, d) {
    return `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

function formatDateDisplay(dateStr) {
    const [y, m, d] = dateStr.split('-');
    return `${d}/${m}/${y}`;
}

function todayStr() {
    const t = new Date();
    return formatDate(t.getFullYear(), t.getMonth(), t.getDate());
}

// Arrotonda a 2 decimali (evita errori float tipo 39.969999999 con i riporti da cedolino)
function roundH(h) {
    return Math.round(h * 100) / 100;
}

function hToDays(h) {
    h = roundH(h);
    const sign = h < 0 ? '-' : '';
    const abs = Math.abs(h);
    const d = Math.floor(abs / 8);
    const r = roundH(abs - d * 8);
    return sign + (r > 0 ? `${d}g ${r}h` : `${d}g`);
}

function download(filename, content, type) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
}

// Timer condiviso per tutti i toast (semplici e undo)
let toastHideTimer = null;

function showToast(msg, type) {
    const toast = document.getElementById('toast');
    // Non sovrascrivere un toast di undo ancora attivo
    if (undoToastFinalize) return;
    clearTimeout(toastHideTimer);
    toast.textContent = msg;
    toast.className = `toast ${type} show`;
    toastHideTimer = setTimeout(() => toast.classList.remove('show'), 2500);
}

// Toast con pulsante Annulla. onUndo eseguito al click, onCommit se scade il tempo.
let undoToastTimer = null;
let undoToastInterval = null;
let undoToastFinalize = null; // forza il commit del toast precedente ancora attivo

function showUndoToast(msg, onUndo, onCommit, duration = 5000) {
    const toast = document.getElementById('toast');

    // Se c'è un toast di undo ancora attivo, finalizzalo (commit) prima di aprirne uno nuovo
    if (undoToastFinalize) undoToastFinalize();

    // Pulisci timer precedenti (incluso quello del toast semplice)
    clearTimeout(undoToastTimer);
    clearInterval(undoToastInterval);
    clearTimeout(toastHideTimer);

    let committed = false;
    const commit = () => {
        if (committed) return;
        committed = true;
        clearTimeout(undoToastTimer);
        clearInterval(undoToastInterval);
        undoToastFinalize = null;
        toast.classList.remove('show');
        toast.onclick = null;
        if (onCommit) onCommit();
    };
    // Esposto per essere forzato dalla prossima eliminazione
    undoToastFinalize = commit;

    toast.innerHTML = `<span>${msg}</span><button class="toast-undo">↩ Annulla (${Math.round(duration / 1000)}s)</button>`;
    toast.className = 'toast info show';

    const btn = toast.querySelector('.toast-undo');
    btn.onclick = (e) => {
        e.stopPropagation();
        if (committed) return;
        committed = true;
        clearTimeout(undoToastTimer);
        clearInterval(undoToastInterval);
        undoToastFinalize = null;
        toast.classList.remove('show');
        toast.onclick = null;
        if (onUndo) onUndo();
    };

    // Countdown visivo
    let remaining = Math.round(duration / 1000);
    undoToastInterval = setInterval(() => {
        remaining--;
        if (remaining <= 0) { clearInterval(undoToastInterval); return; }
        if (btn && !committed) btn.textContent = `↩ Annulla (${remaining}s)`;
    }, 1000);

    undoToastTimer = setTimeout(commit, duration);
}
