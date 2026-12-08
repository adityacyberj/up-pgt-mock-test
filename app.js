let currentSet = null;
let currentSetIndex = 0;
let currentQIndex = 0;
let userAnswers = [];
let visitedStatus = [];
let timerInterval = null;
let timeRemaining = 120 * 60; // 120 minutes

function getExamCategory() {
    if (typeof EXAM_CATEGORY !== "undefined" && EXAM_CATEGORY) {
        return EXAM_CATEGORY;
    }
    const file = (window.location.pathname.split("/").pop() || "").toLowerCase();
    if (file.includes("tgt")) return "TGT";
    if (file.includes("pgt")) return "PGT";
    return "DEFAULT";
}

function getSetStorageKey(setIndex) {
    return `mock_set_result_${getExamCategory()}_${setIndex}`;
}

function getSavedSetData(setIndex) {
    try {
        const raw = localStorage.getItem(getSetStorageKey(setIndex));
        return raw ? JSON.parse(raw) : null;
    } catch (e) {
        return null;
    }
}

// Load Home Screen Sets
window.onload = function() {
    renderSetsHome();
};

function renderSetsHome() {
    const grid = document.getElementById("sets-grid");
    if (!grid || typeof practiceSets === "undefined") return;
    grid.innerHTML = "";

    practiceSets.forEach((set, index) => {
        const saved = getSavedSetData(index);
        const card = document.createElement("div");
        card.className = "set-card";

        const badgeHtml = saved
            ? `<span class="completed-badge" style="display:inline-block; background:#dcfce7; color:#166534; padding:3px 8px; border-radius:6px; font-size:0.82rem; font-weight:600; margin-bottom:8px;">✓ हल किया गया (${saved.accuracy}%)</span>`
            : "";

        const btnLabel = saved ? "परिणाम देखें (Result) 📊" : "टेस्ट शुरू करें ▶";

        card.innerHTML = `
            <div>
                ${badgeHtml}
                <h3>${set.title}</h3>
                <p>${set.description}</p>
                <p><strong>कुल प्रश्न:</strong> ${set.questions.length} | <strong>समय:</strong> ${set.durationMinutes} मिनट</p>
            </div>
            <button class="start-btn" onclick="startTest(${index})">${btnLabel}</button>
        `;
        grid.appendChild(card);
    });
}

function startTest(setIndex) {
    currentSetIndex = setIndex;
    currentSet = practiceSets[setIndex];
    if (!currentSet) return;

    // यदि यह सेट पहले ही इस डिवाइस पर पूरा हो चुका है, तो सीधे रिजल्ट दिखाएँ
    const savedResult = getSavedSetData(setIndex);
    if (savedResult) {
        showSavedResult(savedResult);
        return;
    }

    launchFreshExam(setIndex);
}

function launchFreshExam(setIndex) {
    currentSetIndex = setIndex;
    currentSet = practiceSets[setIndex];
    currentQIndex = 0;
    userAnswers = new Array(currentSet.questions.length).fill(null);
    visitedStatus = new Array(currentSet.questions.length).fill(false);
    timeRemaining = currentSet.durationMinutes * 60;

    document.getElementById("home-screen").classList.add("hidden");
    document.getElementById("result-screen").classList.add("hidden");
    document.getElementById("exam-screen").classList.remove("hidden");
    document.getElementById("timer-box").classList.remove("hidden");
    document.getElementById("current-set-title").innerText = currentSet.title;

    buildPalette();
    renderQuestion();
    startTimer();
}

function resetCurrentSet() {
    const ok = confirm("क्या आप इस सेट का परिणाम हटाकर इसे शुरू से दोबारा हल करना चाहते हैं? (बाकी सभी सेट सुरक्षित रहेंगे)");
    if (!ok) return;

    // केवल वर्तमान सेट की स्टोरेज की हटाएँ, बाकी सभी सेट्स सुरक्षित रहेंगे
    localStorage.removeItem(getSetStorageKey(currentSetIndex));
    renderSetsHome();
    launchFreshExam(currentSetIndex);
}

function startTimer() {
    clearInterval(timerInterval);
    timerInterval = setInterval(() => {
        timeRemaining--;
        let mins = Math.floor(timeRemaining / 60);
        let secs = timeRemaining % 60;
        document.getElementById("timer").innerText =
            `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

        if (timeRemaining <= 0) {
            clearInterval(timerInterval);
            alert("समय समाप्त हो गया है! आपका टेस्ट स्वतः सबमिट हो रहा है।");
            submitTest();
        }
    }, 1000);
}

function buildPalette() {
    const palette = document.getElementById("palette-grid");
    palette.innerHTML = "";
    currentSet.questions.forEach((_, idx) => {
        const btn = document.createElement("button");
        btn.className = "pal-btn";
        btn.id = `pal-${idx}`;
        btn.innerText = idx + 1;
        btn.onclick = () => {
            currentQIndex = idx;
            renderQuestion();
        };
        palette.appendChild(btn);
    });
}

function updatePalette() {
    currentSet.questions.forEach((_, idx) => {
        const btn = document.getElementById(`pal-${idx}`);
        btn.className = "pal-btn";
        if (userAnswers[idx] !== null) {
            btn.classList.add("answered");
        } else if (visitedStatus[idx]) {
            btn.classList.add("visited");
        }
        if (idx === currentQIndex) {
            btn.classList.add("current");
        }
    });

    // Update section tab highlight
    const tabs = document.querySelectorAll(".tab-btn");
    tabs.forEach(t => t.classList.remove("active"));
    if (currentQIndex < 30) {
        if (tabs[0]) tabs[0].classList.add("active");
    } else {
        if (tabs[1]) tabs[1].classList.add("active");
    }
}

function renderQuestion() {
    visitedStatus[currentQIndex] = true;
    const qObj = currentSet.questions[currentQIndex];
    const total = currentSet.questions.length;

    document.getElementById("q-number-badge").innerText = `प्रश्न ${currentQIndex + 1} / ${total}`;
    document.getElementById("question-text").innerText = qObj.q;

    const optContainer = document.getElementById("options-container");
    optContainer.innerHTML = "";
    const labels = ["A", "B", "C", "D"];

    qObj.options.forEach((optText, optIdx) => {
        const isSelected = userAnswers[currentQIndex] === optIdx;
        const label = document.createElement("label");
        label.className = `option-label ${isSelected ? "selected" : ""}`;
        label.innerHTML = `
            <input type="radio" name="option" ${isSelected ? "checked" : ""} onchange="selectOption(${optIdx})">
            <span><strong>(${labels[optIdx]})</strong> ${optText}</span>
        `;
        optContainer.appendChild(label);
    });

    updatePalette();
}

function selectOption(optIdx) {
    userAnswers[currentQIndex] = optIdx;
    renderQuestion();
}

function clearResponse() {
    userAnswers[currentQIndex] = null;
    renderQuestion();
}

function nextQuestion() {
    if (currentQIndex < currentSet.questions.length - 1) {
        currentQIndex++;
        renderQuestion();
    }
}

function prevQuestion() {
    if (currentQIndex > 0) {
        currentQIndex--;
        renderQuestion();
    }
}

function jumpToSection(index) {
    if (index < currentSet.questions.length) {
        currentQIndex = index;
        renderQuestion();
    }
}

function confirmSubmit() {
    const answeredCount = userAnswers.filter(a => a !== null).length;
    const total = currentSet.questions.length;
    if (confirm(`आपने ${total} में से ${answeredCount} प्रश्नों के उत्तर दिए हैं। क्या आप टेस्ट सबमिट करना चाहते हैं?`)) {
        submitTest();
    }
}

function saveResultForReviewPages(setObj, answers) {
    const currentFile = window.location.pathname.split("/").pop() || "pgt.html";
    const backPage = currentFile.includes("tgt") ? "tgt.html" : "pgt.html";

    const reviewPayload = {
        setTitle: setObj.title,
        backPage: backPage,
        savedAt: Date.now(),
        items: setObj.questions.map((item, idx) => ({
            qNumber: idx + 1,
            q: item.q,
            options: item.options,
            ans: item.ans,
            userAnswer: answers[idx] !== undefined ? answers[idx] : null
        }))
    };

    localStorage.setItem("lastExamResult", JSON.stringify(reviewPayload));
    return reviewPayload;
}

function renderResultView(setObj, answers) {
    document.getElementById("home-screen")?.classList.add("hidden");
    document.getElementById("exam-screen")?.classList.add("hidden");
    document.getElementById("timer-box")?.classList.add("hidden");
    document.getElementById("result-screen").classList.remove("hidden");

    saveResultForReviewPages(setObj, answers);

    let correct = 0, wrong = 0, unattempted = 0;
    const total = setObj.questions.length;
    const reviewContainer = document.getElementById("review-container");
    reviewContainer.innerHTML = "";
    const labels = ["A", "B", "C", "D"];

    setObj.questions.forEach((qObj, idx) => {
        const userAns = answers[idx] !== undefined ? answers[idx] : null;
        const rightAns = qObj.ans;
        let statusClass = "";
        let statusText = "";

        if (userAns === null) {
            unattempted++;
            statusText = "⚪ छोड़ा गया (Unattempted)";
        } else if (userAns === rightAns) {
            correct++;
            statusClass = "is-correct";
            statusText = "✅ सही उत्तर";
        } else {
            wrong++;
            statusClass = "is-wrong";
            statusText = "❌ गलत उत्तर";
        }

        const revCard = document.createElement("div");
        revCard.className = `review-card ${statusClass}`;
        revCard.innerHTML = `
            <p><strong>प्र.${idx + 1}:</strong> ${qObj.q}</p>
            <p style="margin-top:6px; font-size:0.92rem;">
                <strong>आपका उत्तर:</strong> ${userAns !== null ? `(${labels[userAns]}) ${qObj.options[userAns]}` : "कोई नहीं"} &nbsp;|&nbsp;
                <strong style="color:#047857;">सही उत्तर:</strong> (${labels[rightAns]}) ${qObj.options[rightAns]} &nbsp;|&nbsp;
                <span>${statusText}</span>
            </p>
        `;
        reviewContainer.appendChild(revCard);
    });

    const accuracy = total > 0 ? ((correct / total) * 100).toFixed(1) : 0;
    document.getElementById("result-set-name").innerText = setObj.title;
    document.getElementById("stat-total").innerText = total;
    document.getElementById("stat-correct").innerText = correct;
    document.getElementById("stat-wrong").innerText = wrong;
    document.getElementById("stat-unattempted").innerText = unattempted;
    document.getElementById("stat-percent").innerText = `${accuracy}%`;

    return {
        setIndex: currentSetIndex,
        category: getExamCategory(),
        setTitle: setObj.title,
        userAnswers: answers,
        total,
        correct,
        wrong,
        unattempted,
        accuracy,
        savedAt: Date.now()
    };
}

function showSavedResult(savedData) {
    clearInterval(timerInterval);
    currentSet = practiceSets[savedData.setIndex] || currentSet;
    userAnswers = savedData.userAnswers || [];
    renderResultView(currentSet, userAnswers);
}

function submitTest() {
    clearInterval(timerInterval);
    const summary = renderResultView(currentSet, userAnswers);

    // केवल वर्तमान सेट और श्रेणी का परिणाम localStorage में सेव करें
    localStorage.setItem(getSetStorageKey(currentSetIndex), JSON.stringify(summary));
    renderSetsHome();
}

function goHome() {
    document.getElementById("result-screen").classList.add("hidden");
    document.getElementById("home-screen").classList.remove("hidden");
    renderSetsHome();
        }
                                    
