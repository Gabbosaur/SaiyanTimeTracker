// ===== STATS =====

function updateStats() {
    const ferieUsed = entries.filter(e => e.type === 'ferie').reduce((s, e) => s + e.hours, 0);
    const permessiUsed = entries.filter(e => e.type === 'permessi').reduce((s, e) => s + e.hours, 0);

    // Ferie (usa budget effettivo + debito da anno precedente)
    const ferieBase = getEffectiveFerieTotal(currentYear);
    const ferieCarryover = getFerieCarryover(currentYear);
    const ferieTotal = roundH(ferieBase + ferieCarryover);
    const ferieRemaining = roundH(ferieTotal - ferieUsed);
    const cedolinoTag = (type) => getCarryoverOverride(currentYear, type) !== null ? ' (cedolino)' : '';
    // Il valore grande è quanto resta da allocare (l'obiettivo è portarlo a zero); usate/totale va sotto
    renderRemaining(document.getElementById('ferieUsed'), ferieRemaining);
    document.getElementById('ferieBar').style.width = Math.min((ferieUsed / ferieTotal) * 100, 100) + '%';
    document.getElementById('ferieDetail').textContent = `${ferieUsed} / ${ferieTotal}h usate`;

    const ferieWarningEl = document.getElementById('ferieWarning');
    if (ferieCarryover < 0) {
        ferieWarningEl.textContent = `⚠ ${ferieCarryover}h debito da ${currentYear - 1}${cedolinoTag('ferie')}`;
    } else if (currentYear === new Date().getFullYear() && ferieRemaining > 0) {
        ferieWarningEl.textContent = `⚠ Da usare entro il 31/12/${currentYear}`;
    } else if (ferieRemaining < 0) {
        ferieWarningEl.textContent = `⚠ Superato il limite di ${Math.abs(ferieRemaining)}h`;
    } else {
        ferieWarningEl.textContent = '';
    }

    // Permessi (usa budget effettivo)
    const permessiBase = getEffectivePermessiTotal(currentYear);
    const carryover = getPermessiCarryover(currentYear);
    const permessiTotal = roundH(permessiBase + carryover);
    const permessiRemaining = roundH(permessiTotal - permessiUsed);

    renderRemaining(document.getElementById('permessiUsed'), permessiRemaining);
    document.getElementById('permessiBar').style.width = Math.min((permessiUsed / permessiTotal) * 100, 100) + '%';
    document.getElementById('permessiDetail').textContent = `${permessiUsed} / ${permessiTotal}h usate`;

    const carryoverEl = document.getElementById('permessiCarryover');
    if (carryover > 0) {
        carryoverEl.style.color = '#E040FB';
        carryoverEl.textContent = `↪ +${carryover}h riportate da ${currentYear - 1}${cedolinoTag('permessi')}`;
    } else if (carryover < 0) {
        carryoverEl.style.color = '#FF5555';
        carryoverEl.textContent = `⚠ ${carryover}h debito da ${currentYear - 1}${cedolinoTag('permessi')}`;
    } else {
        carryoverEl.textContent = '';
    }

    // Mostra spiegazione budget se pro-rata o manuale
    const budgetExpl = getBudgetExplanation(currentYear);
    const budgetExplEl = document.getElementById('budgetExplanation');
    if (budgetExplEl) {
        budgetExplEl.textContent = budgetExpl || '';
        budgetExplEl.style.display = budgetExpl ? 'block' : 'none';
    }
}

// Valore principale della card: "57h da allocare · 7g 1h", "✓ Tutto allocato" o "Sforato di Xh".
// Sotto 1h di scarto (es. -0.03h di arrotondamento cedolino) si considera tutto allocato.
function renderRemaining(el, h) {
    el.classList.remove('done', 'over');
    if (h > 0) {
        const days = h >= 8 ? ` · ${hToDays(h)}` : '';
        el.innerHTML = `${h}h <span class="stat-sub">da allocare${days}</span>`;
    } else if (h > -1) {
        el.classList.add('done');
        el.textContent = '✓ Tutto allocato';
    } else {
        el.classList.add('over');
        el.innerHTML = `${Math.abs(h)}h <span class="stat-sub">oltre il budget</span>`;
    }
}

// ===== FLOATING STATS =====

function initFloatingStats() {
    const statsObserver = new IntersectionObserver(([entry]) => {
        const el = document.getElementById('floatingStats');
        el.classList.toggle('visible', !entry.isIntersecting);
    }, { threshold: 0 });
    statsObserver.observe(document.getElementById('statsSection'));
}

function updateFloatingStats() {
    const ferieUsed = entries.filter(e => e.type === 'ferie').reduce((s, e) => s + e.hours, 0);
    const permessiUsed = entries.filter(e => e.type === 'permessi').reduce((s, e) => s + e.hours, 0);
    const carryover = getPermessiCarryover(currentYear);
    const ferieCarryover = getFerieCarryover(currentYear);
    const ferieLeft = roundH((getEffectiveFerieTotal(currentYear) + ferieCarryover) - ferieUsed);
    const permessiLeft = roundH((getEffectivePermessiTotal(currentYear) + carryover) - permessiUsed);

    const floatFerieEl = document.getElementById('floatFerie');
    const floatPermessiEl = document.getElementById('floatPermessi');

    if (ferieLeft <= 0) {
        floatFerieEl.textContent = '✓ Tutto allocato';
        floatFerieEl.classList.add('done');
    } else {
        floatFerieEl.textContent = `${ferieLeft}h da allocare`;
        floatFerieEl.classList.remove('done');
    }

    if (permessiLeft <= 0) {
        floatPermessiEl.textContent = '✓ Tutto allocato';
        floatPermessiEl.classList.add('done');
    } else {
        floatPermessiEl.textContent = `${permessiLeft}h da allocare`;
        floatPermessiEl.classList.remove('done');
    }
}
