/* ==========================================
 * GLOBAL DATABASES & CONFIGURATIONS
 * ========================================== */
const treatmentDatabase = [
    {
        id: 'TR001',
        name: 'Aromatherapy Signature Massage',
        category: 'Massage',
        duration: '90 mins',
        price: '$180',
        description: 'A deeply relaxing full-body massage utilizing custom-blended organic essential oils.',
        benefits: 'Reduces cortisol levels, improves circulation.',
        recommended_skin: 'All skin types, stressed bodies.',
        contraindications: 'Severe hypertension, first-trimester pregnancy.'
    },
    {
        id: 'TR002',
        name: 'Hydrating Botanical Facial',
        category: 'Facial',
        duration: '60 mins',
        price: '$150',
        description: 'Intensive moisture-infusion facial featuring cold-pressed botanical extracts.',
        benefits: 'Restores skin elasticity, immediate plumping.',
        recommended_skin: 'Dehydrated, dry skin.',
        contraindications: 'Active cystic acne flare-ups.'
    },
    {
        id: 'TR003',
        name: 'Deep Tissue Muscle Relief',
        category: 'Massage',
        duration: '75 mins',
        price: '$195',
        description: 'Targeted therapeutic pressure focusing on deeper layers of muscle tissue.',
        benefits: 'Releases chronic muscle tension.',
        recommended_skin: 'Athletes, stiffness sufferers.',
        contraindications: 'Osteoporosis, recent fractures.'
    },
    {
        id: 'TR004',
        name: 'Volcanic Hot Stone Therapy',
        category: 'Body',
        duration: '90 mins',
        price: '$210',
        description: 'Heated basalt stones placed on key energy centers combined with flowing strokes.',
        benefits: 'Deep thermal relaxation, flushes toxins.',
        recommended_skin: 'Muscle stiffness, cold intolerance.',
        contraindications: 'Neuropathy, diabetes, pregnancy.'
    },
    {
        id: 'TR005',
        name: 'Radiance Vitamin-C Glow Facial',
        category: 'Facial',
        duration: '75 mins',
        price: '$175',
        description: 'Revitalizing antioxidant treatment combining stabilized Vitamin-C enzymes.',
        benefits: 'Brightens skin tone, stimulates collagen.',
        recommended_skin: 'Dull, uneven skin tone.',
        contraindications: 'Extreme skin hypersensitivity.'
    },
    {
        id: 'TR006',
        name: 'Green Tea Detox Body Wrap',
        category: 'Body',
        duration: '60 mins',
        price: '$160',
        description: 'Exfoliating polish followed by an antioxidant-rich green tea and clay wrap.',
        benefits: 'Detoxifies cellular tissue, refines skin.',
        recommended_skin: 'Congested skin, sluggish metabolism.',
        contraindications: 'Severe claustrophobia, active infections.'
    }
];

const therapistDatabase = [
    { id: 'TH001', name: 'Clara Morgan', status: 'Available', shift: '09:00 - 17:00', workingHours: '4 hrs', queueCount: 2 },
    { id: 'TH002', name: 'Julian Sterling', status: 'Available', shift: '10:00 - 18:00', workingHours: '3 hrs', queueCount: 1 },
    { id: 'TH003', name: 'Elena Rostova', status: 'Busy', shift: '08:00 - 16:00', workingHours: '5 hrs', queueCount: 3 },
    { id: 'TH004', name: 'Marcus Vance', status: 'Break', shift: '12:00 - 20:00', workingHours: '2 hrs', queueCount: 1 }
];


/* ==========================================
 * NAVIGATION & VIEW SWITCHING CONTROLLER
 * ========================================== */
document.addEventListener('DOMContentLoaded', () => {
    initNavigationController();
    initTreatmentLibraryModule();
    initBookingModalModule();
    initDailyCalendarModule();
    initFairQueueModule();
    initAiRecommendationPanel();
    initAnalyticsModule();
});

function initNavigationController() {
    const navItems = document.querySelectorAll('.nav-menu li');
    const viewSections = document.querySelectorAll('.view-section');

    navItems.forEach(item => {
        item.addEventListener('click', () => {
            const targetId = item.getAttribute('data-target');

            navItems.forEach(nav => nav.classList.remove('active'));
            item.classList.add('active');

            viewSections.forEach(section => {
                if (section.id === targetId) {
                    section.classList.add('active');
                } else {
                    section.classList.remove('active');
                }
            });
        });
    });
}


/* ==========================================
 * BOOKING ENGINE & TIME CALCULATIONS
 * ========================================== */
function parseTimeToMinutes(timeStr) {
    if (!timeStr) return 0;
    if (timeStr.includes('AM') || timeStr.includes('PM')) {
        const [time, modifier] = timeStr.split(' ');
        let [hours, minutes] = time.split(':').map(Number);
        if (modifier === 'PM' && hours < 12) hours += 12;
        if (modifier === 'AM' && hours === 12) hours = 0;
        return hours * 60 + minutes;
    }
    const [hours, minutes] = timeStr.split(':').map(Number);
    return (hours || 0) * 60 + (minutes || 0);
}

function parseDurationToMinutes(durationStr) {
    if (!durationStr) return 60;
    const matches = durationStr.match(/(\d+)/);
    return matches ? parseInt(matches[1], 10) : 60;
}

function checkTimeOverlap(startA, endA, startB, endB) {
    return Math.max(startA, startB) < Math.min(endA, endB);
}

function isTherapistBooked(therapistId, targetDate, targetStartTime, treatmentDurationStr, existingBookings = []) {
    const targetStartMin = parseTimeToMinutes(targetStartTime);
    const durationMin = parseDurationToMinutes(treatmentDurationStr);
    const targetEndMin = targetStartMin + durationMin;

    const therapistBookings = existingBookings.filter(b => b.therapistId === therapistId && b.date === targetDate);

    for (const booking of therapistBookings) {
        const bookStartMin = parseTimeToMinutes(booking.time);
        const bookEndMin = bookStartMin + parseDurationToMinutes(booking.duration);
        if (checkTimeOverlap(targetStartMin, targetEndMin, bookStartMin, bookEndMin)) {
            return true;
        }
    }
    return false;
}

function automaticallyAssignTherapist(targetDate, targetTime, durationStr, therapists = therapistDatabase, existingBookings = []) {
    const eligibleTherapists = therapists.filter(therapist => {
        if (therapist.status === 'Off Duty' || therapist.status === 'Break') return false;
        return !isTherapistBooked(therapist.id, targetDate, targetTime, durationStr, existingBookings);
    });

    if (eligibleTherapists.length === 0) return null;

    eligibleTherapists.sort((a, b) => {
        const scoreA = a.status === 'Available' ? 0 : 1;
        const scoreB = b.status === 'Available' ? 0 : 1;
        if (scoreA !== scoreB) return scoreA - scoreB;
        if (a.queueCount !== b.queueCount) return a.queueCount - b.queueCount;
        return (parseInt(a.workingHours, 10) || 0) - (parseInt(b.workingHours, 10) || 0);
    });

    return eligibleTherapists[0];
}


/* ==========================================
 * TREATMENT LIBRARY MODULE
 * ========================================== */
function initTreatmentLibraryModule() {
    renderTreatmentCards(treatmentDatabase);
    setupTreatmentFiltersAndSearch();
}

function renderTreatmentCards(treatments) {
    const gridContainer = document.getElementById('treatments-grid');
    if (!gridContainer) return;
    gridContainer.innerHTML = '';

    if (treatments.length === 0) {
        gridContainer.innerHTML = `<div class="placeholder-box" style="grid-column: 1/-1;">No matching luxury treatments found.</div>`;
        return;
    }

    treatments.forEach(treatment => {
        const card = document.createElement('div');
        card.className = 'treatment-card';
        card.innerHTML = `
            <div class="treatment-card-header">
                <span class="treatment-category-tag">${treatment.category}</span>
                <span class="treatment-price">${treatment.price}</span>
            </div>
            <div class="treatment-title-group">
                <h4>${treatment.name}</h4>
                <span class="treatment-meta-info">⏱️ Duration: ${treatment.duration}</span>
            </div>
            <p class="treatment-description">${treatment.description}</p>
            <div class="treatment-details-list">
                <div class="treatment-detail-row"><span>Key Benefits:</span><span>${treatment.benefits}</span></div>
                <div class="treatment-detail-row"><span>Recommended Skin:</span><span>${treatment.recommended_skin}</span></div>
                <div class="treatment-detail-row"><span>Contraindications:</span><span>${treatment.contraindications}</span></div>
            </div>
            <div class="treatment-footer">
                <button class="btn-gold" onclick="alert('Booking workflow initiated for: ${treatment.name}')">Book Treatment</button>
            </div>
        `;
        gridContainer.appendChild(card);
    });
}

function setupTreatmentFiltersAndSearch() {
    const searchInput = document.getElementById('treatment-search');
    const filterButtons = document.querySelectorAll('#category-filters .filter-btn');
    let activeCategory = 'all';
    let currentSearchQuery = '';

    filterButtons.forEach(btn => {
        btn.addEventListener('click', (e) => {
            filterButtons.forEach(b => b.classList.remove('active'));
            e.currentTarget.classList.add('active');
            activeCategory = e.currentTarget.getAttribute('data-category');
            renderTreatmentCards(queryTreatments(currentSearchQuery, activeCategory));
        });
    });

    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            currentSearchQuery = e.target.value;
            renderTreatmentCards(queryTreatments(currentSearchQuery, activeCategory));
        });
    }
}

function queryTreatments(searchKeyword, categoryFilter) {
    const query = searchKeyword.toLowerCase().trim();
    return treatmentDatabase.filter(treatment => {
        const matchesCategory = categoryFilter === 'all' || treatment.category === categoryFilter;
        const matchesSearch = query === '' || treatment.name.toLowerCase().includes(query) || treatment.description.toLowerCase().includes(query);
        return matchesCategory && matchesSearch;
    });
}


/* ==========================================
 * NEW BOOKING MODAL MODULE
 * ========================================== */
function initBookingModalModule() {
    setupBookingModalTriggers();
    populateBookingDropdowns();
    setupBookingFormInteractions();
}

function setupBookingModalTriggers() {
    const modalOverlay = document.getElementById('booking-modal');
    const newBookingBtn = document.getElementById('new-booking-btn');
    const closeBtn = document.getElementById('close-booking-modal');
    const cancelBtn = document.getElementById('cancel-booking-btn');

    const toggleModal = (isOpen) => {
        if (!modalOverlay) return;
        if (isOpen) {
            modalOverlay.classList.add('active');
            setDefaultBookingDateTime();
        } else {
            modalOverlay.classList.remove('active');
        }
    };

    if (newBookingBtn) newBookingBtn.addEventListener('click', () => toggleModal(true));
    if (closeBtn) closeBtn.addEventListener('click', () => toggleModal(false));
    if (cancelBtn) cancelBtn.addEventListener('click', () => toggleModal(false));
    if (modalOverlay) {
        modalOverlay.addEventListener('click', (e) => {
            if (e.target === modalOverlay) toggleModal(false);
        });
    }
}

function populateBookingDropdowns() {
    const treatmentSelect = document.getElementById('booking-treatment-select');
    const therapistSelect = document.getElementById('booking-therapist-select');

    if (treatmentSelect) {
        treatmentDatabase.forEach(treatment => {
            const option = document.createElement('option');
            option.value = treatment.id;
            option.textContent = `${treatment.name} (${treatment.price})`;
            option.setAttribute('data-duration', treatment.duration);
            treatmentSelect.appendChild(option);
        });
    }

    if (therapistSelect) {
        therapistDatabase.forEach(therapist => {
            const option = document.createElement('option');
            option.value = therapist.id;
            option.textContent = `${therapist.name} [${therapist.status}]`;
            therapistSelect.appendChild(option);
        });
    }
}

function setupBookingFormInteractions() {
    const treatmentSelect = document.getElementById('booking-treatment-select');
    const durationInput = document.getElementById('booking-duration-display');
    const autoAssignCheckbox = document.getElementById('booking-auto-assign-checkbox');
    const therapistSelect = document.getElementById('booking-therapist-select');
    const bookingForm = document.getElementById('booking-form');

    if (treatmentSelect && durationInput) {
        treatmentSelect.addEventListener('change', (e) => {
            const selectedOption = e.target.options[e.target.selectedIndex];
            durationInput.value = selectedOption.getAttribute('data-duration') || '';
        });
    }

    if (autoAssignCheckbox && therapistSelect) {
        autoAssignCheckbox.addEventListener('change', (e) => {
            therapistSelect.value = 'auto';
            therapistSelect.disabled = e.target.checked;
        });
    }

    if (bookingForm) {
        bookingForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const bookingPayload = {
                customerName: document.getElementById('booking-customer-name').value,
                phone: document.getElementById('booking-phone').value,
                treatmentId: treatmentSelect.value,
                treatmentName: treatmentSelect.options[treatmentSelect.selectedIndex].text,
                duration: durationInput.value,
                therapist: autoAssignCheckbox.checked ? 'Auto-Assigned' : therapistSelect.value,
                date: document.getElementById('booking-date').value,
                time: document.getElementById('booking-time').value,
                notes: document.getElementById('booking-notes').value
            };
            alert(`Booking successfully confirmed for ${bookingPayload.customerName}!`);
            bookingForm.reset();
            document.getElementById('booking-modal').classList.remove('active');
        });
    }
}

function setDefaultBookingDateTime() {
    const dateInput = document.getElementById('booking-date');
    const timeInput = document.getElementById('booking-time');
    if (dateInput && !dateInput.value) dateInput.value = new Date().toISOString().split('T')[0];
    if (timeInput && !timeInput.value) {
        const now = new Date();
        timeInput.value = `${String(now.getHours()).padStart(2, '0')}:${String(Math.ceil(now.getMinutes() / 15) * 15).padStart(2, '0')}`;
    }
}


/* ==========================================
 * DAILY CALENDAR MODULE
 * ========================================== */
const CALENDAR_START_HOUR = 9;
const CALENDAR_END_HOUR = 21;
const SLOT_DURATION_MINUTES = 30;
const SLOT_HEIGHT_PX = 60;

function initDailyCalendarModule() {
    renderDailyCalendar();
    setupCalendarInteractions();
}

function generateTimeSlots() {
    const slots = [];
    for (let hour = CALENDAR_START_HOUR; hour <= CALENDAR_END_HOUR; hour++) {
        for (let min = 0; min < 60; min += SLOT_DURATION_MINUTES) {
            if (hour === CALENDAR_END_HOUR && min > 0) break;
            slots.push(`${String(hour).padStart(2, '0')}:${String(min).padStart(2, '0')}`);
        }
    }
    return slots;
}

function calculateBookingBlockPosition(startTime, durationStr) {
    const startMin = parseTimeToMinutes(startTime);
    const diffMinutes = Math.max(0, startMin - (CALENDAR_START_HOUR * 60));
    const topPx = (diffMinutes / SLOT_DURATION_MINUTES) * SLOT_HEIGHT_PX;
    const heightPx = (parseDurationToMinutes(durationStr) / SLOT_DURATION_MINUTES) * SLOT_HEIGHT_PX;
    return { topPx, heightPx };
}

function renderDailyCalendar() {
    const calendarWrapper = document.getElementById('daily-calendar-wrapper');
    if (!calendarWrapper) return;
    calendarWrapper.innerHTML = '';

    const timeAxis = document.createElement('div');
    timeAxis.className = 'calendar-time-axis';
    const timeHeader = document.createElement('div');
    timeHeader.className = 'time-axis-header';
    timeHeader.textContent = 'Time';
    timeAxis.appendChild(timeHeader);

    const timeSlots = generateTimeSlots();
    timeSlots.forEach(slot => {
        const label = document.createElement('div');
        label.className = 'time-slot-label';
        label.textContent = formatTimeTo12Hour(slot);
        timeAxis.appendChild(label);
    });
    calendarWrapper.appendChild(timeAxis);

    const gridBody = document.createElement('div');
    gridBody.className = 'calendar-grid-body';

    therapistDatabase.forEach(therapist => {
        const column = document.createElement('div');
        column.className = 'therapist-column';

        const colHeader = document.createElement('div');
        colHeader.className = 'therapist-column-header';
        colHeader.innerHTML = `<h4>${therapist.name}</h4><span>${therapist.status}</span>`;
        column.appendChild(colHeader);

        timeSlots.forEach(() => {
            const slotRow = document.createElement('div');
            slotRow.className = 'column-time-slot';
            column.appendChild(slotRow);
        });

        const assignedBookings = getBookingsForTherapist(therapist.name, therapist.id);
        assignedBookings.forEach(booking => {
            const { topPx, heightPx } = calculateBookingBlockPosition(booking.time, booking.duration || '60 mins');
            const block = document.createElement('div');
            block.className = 'calendar-booking-block';
            block.style.top = `${topPx + 60}px`;
            block.style.height = `${Math.max(heightPx - 4, 30)}px`;
            block.innerHTML = `
                <div class="booking-block-title">${booking.guest || 'Guest'}</div>
                <div class="booking-block-treatment">${booking.treatment || 'Treatment'}</div>
                <div class="booking-block-time">⏱️ ${booking.time}</div>
            `;
            column.appendChild(block);
        });

        gridBody.appendChild(column);
    });

    calendarWrapper.appendChild(gridBody);
}

function getBookingsForTherapist(therapistName, therapistId) {
    const mockBookings = [
        { time: '10:00', duration: '90 mins', guest: 'Eleanor Vance', treatment: 'Aromatherapy Signature', therapist: 'Clara Morgan' },
        { time: '14:30', duration: '90 mins', guest: 'David Kensington', treatment: 'Hot Stone Therapy', therapist: 'Clara Morgan' },
        { time: '11:30', duration: '75 mins', guest: 'Marcus Sterling', treatment: 'Deep Tissue Relief', therapist: 'Julian Sterling' },
        { time: '13:00', duration: '60 mins', guest: 'Sophia Laurent', treatment: 'Hydrating Botanical Facial', therapist: 'Elena Rostova' }
    ];
    return mockBookings.filter(b => b.therapist === therapistName || b.therapistId === therapistId);
}

function formatTimeTo12Hour(time24) {
    const [h, m] = time24.split(':').map(Number);
    return `${String(h % 12 || 12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
}

function setupCalendarInteractions() {
    const datePicker = document.getElementById('calendar-date-picker');
    const refreshBtn = document.getElementById('refresh-calendar-btn');
    if (datePicker && !datePicker.value) datePicker.value = new Date().toISOString().split('T')[0];
    if (refreshBtn) refreshBtn.addEventListener('click', renderDailyCalendar);
    if (datePicker) datePicker.addEventListener('change', renderDailyCalendar);
}


/* ==========================================
 * FAIR QUEUE & WORKLOAD MODULE
 * ========================================== */
function initFairQueueModule() {
    renderFairQueueTable();
    const refreshBtn = document.getElementById('refresh-fair-queue-btn');
    if (refreshBtn) refreshBtn.addEventListener('click', renderFairQueueTable);
}

function calculateTherapistWorkloadMetrics(therapist, bookings = []) {
    const assignedBookings = bookings.filter(b => b.therapistId === therapist.id || b.therapist === therapist.name);
    const customerCount = assignedBookings.length;
    let totalTreatmentMinutes = 0;
    assignedBookings.forEach(b => totalTreatmentMinutes += parseDurationToMinutes(b.duration || '60 mins'));
    
    const workingHoursNum = (totalTreatmentMinutes / 60).toFixed(1);
    const avgDurationMin = customerCount > 0 ? Math.round(totalTreatmentMinutes / customerCount) : 0;
    const idleMinutes = Math.max(0, 480 - totalTreatmentMinutes);
    const workloadScore = Math.min(100, Math.round((totalTreatmentMinutes / 480) * 100));

    return {
        therapistId: therapist.id,
        name: therapist.name,
        status: therapist.status,
        customerCount,
        workingHours: `${workingHoursNum} hrs`,
        avgDuration: `${avgDurationMin} mins`,
        idleTime: `${Math.floor(idleMinutes / 60)}h ${idleMinutes % 60}m`,
        workloadScore,
        rawWorkloadMinutes: totalTreatmentMinutes
    };
}

function generateFairQueueRanking(therapists = therapistDatabase, bookings = []) {
    const metricsList = therapists.map(t => calculateTherapistWorkloadMetrics(t, bookings));
    metricsList.sort((a, b) => a.rawWorkloadMinutes !== b.rawWorkloadMinutes ? a.rawWorkloadMinutes - b.rawWorkloadMinutes : a.customerCount - b.customerCount);
    return metricsList;
}

function renderFairQueueTable() {
    const tbody = document.getElementById('fair-queue-tbody');
    if (!tbody) return;
    tbody.innerHTML = '';

    const activeBookings = getBookingsForTherapist('', '');
    const rankedMetrics = generateFairQueueRanking(therapistDatabase, activeBookings);

    rankedMetrics.forEach((metric, index) => {
        const row = document.createElement('tr');
        const rankClass = index === 0 ? 'fair-rank-1' : index === 1 ? 'fair-rank-2' : index === 2 ? 'fair-rank-3' : '';
        row.innerHTML = `
            <td><span class="fair-rank-badge ${rankClass}">${index + 1}</span></td>
            <td><strong>${metric.name}</strong></td>
            <td><span class="status-badge status-${metric.status.toLowerCase()}">${metric.status}</span></td>
            <td>${metric.workingHours}</td>
            <td>${metric.customerCount} guests</td>
            <td>${metric.avgDuration}</td>
            <td>${metric.idleTime}</td>
            <td><div class="workload-bar-container"><div class="workload-bar-fill" style="width: ${metric.workloadScore}%;"></div></div><span>${metric.workloadScore}%</span></td>
            <td><span class="recommendation-tag">${index === 0 ? '★ Primary Rec' : 'Standard Queue'}</span></td>
        `;
        tbody.appendChild(row);
    });
}


/* ==========================================
 * AI RECOMMENDATION PANEL MODULE
 * ========================================== */
function initAiRecommendationPanel() {
    const panelContainer = document.getElementById('ai-recommendation-panel');
    const toggleHeader = document.getElementById('ai-panel-toggle-btn');
    if (panelContainer && toggleHeader) {
        toggleHeader.addEventListener('click', () => panelContainer.classList.toggle('minimized'));
    }
    attachBookingFormListenersForAi();
}

function analyzeBookingIntelligence(targetDate, targetTime, durationStr, therapists = therapistDatabase, existingBookings = []) {
    const recommended = automaticallyAssignTherapist(targetDate, targetTime, durationStr, therapists, existingBookings);
    const alternatives = generateFairQueueRanking(therapists, existingBookings).filter(t => recommended && t.therapistId !== recommended.therapistId);
    
    let queueWarning = null;
    let overtimeWarning = null;
    if (recommended) {
        const workload = calculateTherapistWorkloadMetrics(recommended, existingBookings);
        if (workload.workloadScore >= 80) queueWarning = `Queue Bottleneck Warning: ${recommended.name} is at ${workload.workloadScore}% capacity.`;
        if (workload.rawWorkloadMinutes + parseDurationToMinutes(durationStr) > 450) overtimeWarning = `Overtime Risk Alert: Exceeds 7.5 hours today.`;
    }

    return {
        recommendedTherapist: recommended ? recommended.name : 'None Available',
        recommendationReason: recommended ? 'Selected via Fair Queue & Availability rules.' : 'No free slots.',
        alternativeTherapist: alternatives.length > 0 ? alternatives[0].name : 'None',
        hasConflict: !recommended,
        queueWarning,
        overtimeWarning,
        bookingSuggestion: recommended ? 'Slot is optimal.' : 'Shift time by +30 minutes.'
    };
}

function attachBookingFormListenersForAi() {
    const treatmentSelect = document.getElementById('booking-treatment-select');
    const dateInput = document.getElementById('booking-date');
    const timeInput = document.getElementById('booking-time');

    const triggerUpdate = () => {
        if (!treatmentSelect || !dateInput || !timeInput) return;
        const selectedOption = treatmentSelect.options[treatmentSelect.selectedIndex];
        const duration = selectedOption ? selectedOption.getAttribute('data-duration') : '60 mins';
        if (dateInput.value && timeInput.value) {
            renderAiRecommendationPanel(analyzeBookingIntelligence(dateInput.value, timeInput.value, duration, therapistDatabase, []));
        }
    };

    if (treatmentSelect) treatmentSelect.addEventListener('change', triggerUpdate);
    if (dateInput) dateInput.addEventListener('change', triggerUpdate);
    if (timeInput) timeInput.addEventListener('input', triggerUpdate);
}

function renderAiRecommendationPanel(report) {
    const panelBody = document.getElementById('ai-panel-content');
    if (!panelBody) return;
    panelBody.innerHTML = `
        <div class="ai-recommendation-card">
            <span class="ai-card-title">Recommended Therapist</span>
            <div class="ai-primary-rec">✨ ${report.recommendedTherapist}</div>
            <p class="ai-reason-text">${report.recommendationReason}</p>
        </div>
        <div class="ai-alert-banner ${report.hasConflict ? 'ai-alert-conflict' : 'ai-alert-success'}">
            <span>${report.hasConflict ? '⚠️' : '✅'}</span>
            <div><strong>${report.hasConflict ? 'Conflict Detected' : 'Schedule Clear'}</strong></div>
        </div>
        ${report.queueWarning ? `<div class="ai-alert-banner ai-alert-warning"><span>📊</span><div>${report.queueWarning}</div></div>` : ''}
        ${report.overtimeWarning ? `<div class="ai-alert-banner ai-alert-warning"><span>⏰</span><div>${report.overtimeWarning}</div></div>` : ''}
        <div class="ai-suggestion-box"><strong>💡 AI Suggestion:</strong> ${report.bookingSuggestion}</div>
    `;
}


/* ==========================================
 * ANALYTICS DASHBOARD & CANVAS CHART MODULE
 * ========================================== */
function initAnalyticsModule() {
    renderAnalyticsDashboard();
    const refreshBtn = document.getElementById('refresh-analytics-btn');
    if (refreshBtn) refreshBtn.addEventListener('click', renderAnalyticsDashboard);
}

function renderAnalyticsDashboard() {
    drawRevenueLineChart();
    drawCategoryDoughnutChart();
}

function drawRevenueLineChart() {
    const canvas = document.getElementById('revenueCanvas');
    if (!canvas || !canvas.getContext) return;
    const ctx = canvas.getContext('2d');
    const width = canvas.width, height = canvas.height;
    ctx.clearRect(0, 0, width, height);

    const labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const data = [950, 1100, 1050, 1250, 1400, 1650, 1520];
    const maxVal = Math.max(...data) * 1.2;
    const padding = 40, chartWidth = width - padding * 2, chartHeight = height - padding * 2;

    ctx.strokeStyle = '#eef2f0';
    for (let i = 0; i <= 4; i++) {
        const y = padding + (chartHeight / 4) * i;
        ctx.beginPath(); ctx.moveTo(padding, y); ctx.lineTo(width - padding, y); ctx.stroke();
    }

    const points = data.map((val, idx) => ({
        x: padding + (chartWidth / (data.length - 1)) * idx,
        y: height - padding - (val / maxVal) * chartHeight,
        label: labels[idx]
    }));

    ctx.beginPath();
    points.forEach((p, idx) => idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
    ctx.strokeStyle = '#0A5C36'; ctx.lineWidth = 3; ctx.stroke();

    points.forEach(p => {
        ctx.beginPath(); ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
        ctx.fillStyle = '#C5A059'; ctx.fill();
        ctx.fillStyle = '#737373'; ctx.font = '11px Poppins, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(p.label, p.x, height - 15);
    });
}

function drawCategoryDoughnutChart() {
    const canvas = document.getElementById('categoryCanvas');
    if (!canvas || !canvas.getContext) return;
    const ctx = canvas.getContext('2d');
    const width = canvas.width, height = canvas.height;
    ctx.clearRect(0, 0, width, height);

    const dataset = [
        { label: 'Massage', value: 45, color: '#0A5C36' },
        { label: 'Facial', value: 30, color: '#C5A059' },
        { label: 'Body', value: 25, color: '#2C3E35' }
    ];

    const total = dataset.reduce((acc, item) => acc + item.value, 0);
    let startAngle = -Math.PI / 2;
    const centerX = width / 2 - 60, centerY = height / 2, radius = Math.min(width, height) / 2.8;

    dataset.forEach(item => {
        const sliceAngle = (item.value / total) * (Math.PI * 2);
        const endAngle = startAngle + sliceAngle;
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, startAngle, endAngle);
        ctx.arc(centerX, centerY, radius * 0.6, endAngle, startAngle, true);
        ctx.closePath();
        ctx.fillStyle = item.color;
        ctx.fill();
        startAngle = endAngle;
    });

    let legendX = width - 150, legendY = centerY - 30;
    dataset.forEach(item => {
        ctx.fillStyle = item.color;
        ctx.fillRect(legendX, legendY, 14, 14);
        ctx.fillStyle = '#2C3E35'; ctx.font = '12px Poppins, sans-serif'; ctx.textAlign = 'left';
        ctx.fillText(`${item.label} (${item.value}%)`, legendX + 22, legendY + 11);
        legendY += 30;
    });
}
