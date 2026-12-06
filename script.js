
// ======================================
// SAPIENTER ELIGERE
// RESEARCH PROTOTYPE
// ======================================

// Pertanyaan pre-test dan post-test.
// Instrumen ini masih perlu diuji validitas
// dan reliabilitas sebelum penelitian formal.

const likertQuestions = [
    "Saya memahami konsep dasar demokrasi.",
    "Saya memahami fungsi pemilihan umum.",
    "Saya mampu membedakan fakta dan opini politik.",
    "Saya memeriksa sumber sebelum mempercayai informasi politik.",
    "Saya memahami hak dan kewajiban warga negara.",
    "Saya mampu menilai kebijakan berdasarkan bukti.",
    "Saya memahami pentingnya transparansi pemerintah.",
    "Saya mampu mengenali informasi politik yang menyesatkan.",
    "Saya memahami pentingnya partisipasi masyarakat.",
    "Saya mampu mempertimbangkan beberapa sudut pandang sebelum mengambil keputusan politik."
];

const scaleLabels = [
    "1 - Sangat tidak setuju",
    "2 - Tidak setuju",
    "3 - Netral",
    "4 - Setuju",
    "5 - Sangat setuju"
];

// Penyimpanan lokal prototipe.
// Belum merupakan penyimpanan server/database.

function getData(key) {
    return JSON.parse(localStorage.getItem(key) || "null");
}

function saveData(key, data) {
    localStorage.setItem(key, JSON.stringify(data));
}

// Membuat pertanyaan Likert secara otomatis.

function renderLikert(containerId, prefix) {
    const container = document.getElementById(containerId);

    container.innerHTML = likertQuestions.map((question, index) => {
        const options = scaleLabels.map((label, value) => `
            <label>
                <input type="radio"
                    name="${prefix}_${index}"
                    value="${value + 1}"
                    required>
                ${value + 1}
            </label>
        `).join("");

        return `
            <div class="question">
                <p>${index + 1}. ${question}</p>
                <div class="scale">${options}</div>
                <small>${scaleLabels.join(" | ")}</small>
            </div>
        `;
    }).join("");
}

renderLikert("preQuestions", "pre");
renderLikert("postQuestions", "post");

// Mengambil jawaban.

function collectAnswers(prefix) {
    return likertQuestions.map((question, index) => {
        const selected = document.querySelector(
            `input[name="${prefix}_${index}"]:checked`
        );

        return Number(selected.value);
    });
}

// Menghitung rata-rata.

function average(values) {
    return values.reduce((total, value) => total + value, 0)
        / values.length;
}

function formatScore(value) {
    return value.toFixed(2);
}

// PRE-TEST

document.getElementById("preForm").addEventListener("submit", function(event) {
    event.preventDefault();

    const answers = collectAnswers("pre");
    const score = average(answers);

    const data = {
        answers: answers,
        score: score,
        date: new Date().toISOString()
    };

    saveData("se_pretest", data);

    document.getElementById("preResult").textContent =
        "Pre-test berhasil disimpan di browser ini. Skor rata-rata: " +
        formatScore(score) + " dari 5.";

    updateDashboard();
});

// POST-TEST

document.getElementById("postForm").addEventListener("submit", function(event) {
    event.preventDefault();

    const answers = collectAnswers("post");
    const score = average(answers);

    const data = {
        answers: answers,
        score: score,
        date: new Date().toISOString()
    };

    saveData("se_posttest", data);

    document.getElementById("postResult").textContent =
        "Post-test berhasil disimpan di browser ini. Skor rata-rata: " +
        formatScore(score) + " dari 5.";

    updateDashboard();
});

// POLITICAL COMPASS
// Refleksi nilai kebijakan, bukan klasifikasi partai.

const compassQuestions = [
    "Pemerintah perlu memastikan akses pendidikan yang merata.",
    "Kebijakan ekonomi perlu mempertimbangkan kelompok masyarakat berpenghasilan rendah.",
    "Kebijakan publik sebaiknya didasarkan pada bukti dan evaluasi.",
    "Kebebasan menyampaikan kritik terhadap pemerintah perlu dilindungi.",
    "Pemerintah perlu membuka informasi penggunaan anggaran publik.",
    "Kebijakan perlu mempertimbangkan dampak jangka panjang terhadap lingkungan.",
    "Masyarakat perlu dilibatkan dalam proses pengambilan keputusan publik.",
    "Pelayanan publik harus dapat diawasi dan dievaluasi masyarakat."
];

const compassContainer = document.getElementById("compassQuestions");

compassContainer.innerHTML = compassQuestions.map((question, index) => {
    const options = scaleLabels.map((label, value) => `
        <label>
            <input type="radio"
                name="compass_${index}"
                value="${value + 1}"
                required>
            ${value + 1}
        </label>
    `).join("");

    return `
        <div class="question">
            <p>${index + 1}. ${question}</p>
            <div class="scale">${options}</div>
        </div>
    `;
}).join("");

document.getElementById("compassForm").addEventListener("submit", function(event) {
    event.preventDefault();

    const answers = compassQuestions.map((question, index) => {
        return Number(document.querySelector(
            `input[name="compass_${index}"]:checked`
        ).value);
    });

    const score = average(answers);

    document.getElementById("compassResult").textContent =
        "Rata-rata persetujuan terhadap pernyataan kebijakan: " +
        formatScore(score) + " dari 5.\n\n" +
        "Hasil ini hanya ringkasan refleksi jawaban, bukan " +
        "penentuan ideologi, afiliasi, atau pilihan politik seseorang.";

    // Tidak menyimpan hasil compass pada prototipe ini.
});

// EVALUASI KEBIJAKAN

document.getElementById("evaluationForm").addEventListener("submit", function(event) {
    event.preventDefault();

    const evaluation = {
        field: document.getElementById("field").value,
        rating: Number(document.getElementById("rating").value),
        reason: document.getElementById("reason").value,
        date: new Date().toISOString()
    };

    const existing = getData("se_evaluations") || [];

    existing.push(evaluation);
    saveData("se_evaluations", existing);

    document.getElementById("evaluationResult").textContent =
        "Evaluasi tersimpan secara lokal pada browser ini. " +
        "Data belum dikirim ke server dan belum menjadi data penelitian terpusat.";

    document.getElementById("evaluationForm").reset();
});

// DASHBOARD PENELITIAN

function updateDashboard() {
    const pre = getData("se_pretest");
    const post = getData("se_posttest");

    document.getElementById("preAverage").textContent =
        pre ? formatScore(pre.score) + " / 5" : "Belum ada data";

    document.getElementById("postAverage").textContent =
        post ? formatScore(post.score) + " / 5" : "Belum ada data";

    if (pre && post) {
        const difference = post.score - pre.score;

        document.getElementById("difference").textContent =
            (difference > 0 ? "+" : "") + formatScore(difference);
    } else {
        document.getElementById("difference").textContent =
            "Menunggu dua tes";
    }
}

updateDashboard();

// EKSPOR CSV

function exportCSV() {
    const pre = getData("se_pretest");
    const post = getData("se_posttest");
    const evaluations = getData("se_evaluations") || [];

    let rows = [
        ["Jenis Data", "Nomor Pertanyaan", "Jawaban", "Tanggal"]
    ];

    if (pre) {
        pre.answers.forEach((answer, index) => {
            rows.push([
                "Pre-test",
                index + 1,
                answer,
                pre.date
            ]);
        });
    }

    if (post) {
        post.answers.forEach((answer, index) => {
            rows.push([
                "Post-test",
                index + 1,
                answer,
                post.date
            ]);
        });
    }

    evaluations.forEach((item, index) => {
        rows.push([
            "Evaluasi",
            index + 1,
            item.field + " | " + item.rating + " | " + item.reason,
            item.date
        ]);
    });

    if (rows.length === 1) {
        alert("Belum ada data untuk diekspor.");
        return;
    }

    const csv = rows.map(row =>
        row.map(value =>
            '"' + String(value).replace(/"/g, '""') + '"'
        ).join(",")
    ).join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
        type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "sapienter-eligere-research.csv";
    link.click();

    URL.revokeObjectURL(url);
}

// HAPUS DATA LOKAL

function clearLocalData() {
    const confirmation = confirm(
        "Apakah kamu yakin ingin menghapus seluruh data penelitian lokal?"
    );

    if (!confirmation) return;

    localStorage.removeItem("se_pretest");
    localStorage.removeItem("se_posttest");
    localStorage.removeItem("se_evaluations");

    document.getElementById("preForm").reset();
    document.getElementById("postForm").reset();
    document.getElementById("evaluationForm").reset();

    document.getElementById("preResult").textContent = "";
    document.getElementById("postResult").textContent = "";
    document.getElementById("evaluationResult").textContent = "";

    updateDashboard();

    document.getElementById("dashboardMessage").textContent =
        "Data lokal berhasil dihapus dari browser ini.";
}
