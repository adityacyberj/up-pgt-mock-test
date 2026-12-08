let currentSet = null;
let currentQIndex = 0;
let userAnswers = [];
let visitedStatus = [];
let timerInterval = null;
let timeRemaining = 120 * 60; // 120 minutes

// Load Home Screen Sets
window.onload = function() {
    const grid = document.getElementById("sets-grid");
    grid.innerHTML = "";
    practiceSets.forEach((set, index) => {
        const card = document.createElement("div");
        card.className = "set-card";
        card.innerHTML = `
            <div>
                <h3>${set.title}</h3>
                <p>${set.description}</p>
                <p><strong>कुल प्रश्न:</strong> ${set.questions.length} | <strong>समय:</strong> ${set.durationMinutes} मिनट</p>
            </div>
            <button class="start-btn" onclick="startTest(${index})">टेस्ट शुरू करें ▶</button>
        `;
        grid.appendChild(card);
    });
};

function startTest(setIndex) {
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
}

function submitTest() {
    clearInterval(timerInterval);
    document.getElementById("exam-screen").classList.add("hidden");
    document.getElementById("timer-box").classList.add("hidden");
    document.getElementById("result-screen").classList.remove("hidden");

    // wrong.html और unattempted.html पेजों के लिए परिणाम सुरक्षित करें
    saveResultForReviewPages(currentSet, userAnswers);

    let correct = 0, wrong = 0, unattempted = 0;
    const total = currentSet.questions.length;
    const reviewContainer = document.getElementById("review-container");
    reviewContainer.innerHTML = "";
    const labels = ["A", "B", "C", "D"];

    currentSet.questions.forEach((qObj, idx) => {
        const userAns = userAnswers[idx];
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
    document.getElementById("result-set-name").innerText = currentSet.title;
    document.getElementById("stat-total").innerText = total;
    document.getElementById("stat-correct").innerText = correct;
    document.getElementById("stat-wrong").innerText = wrong;
    document.getElementById("stat-unattempted").innerText = unattempted;
    document.getElementById("stat-percent").innerText = `${accuracy}%`;
}

function goHome() {
    document.getElementById("result-screen").classList.add("hidden");
    document.getElementById("home-screen").classList.remove("hidden");
            }
