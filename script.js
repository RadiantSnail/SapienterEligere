
// ======================================
// SAPIENTER ELIGERE
// SUPABASE + RESEARCH PROTOTYPE
// ======================================

// ======================================
// 1. SUPABASE CONFIGURATION
// ======================================

const SUPABASE_URL = "https://xgaabsqpkxtppylkjcfd.supabase.co";

// GANTI TEKS DI BAWAH INI DENGAN PUBLISHABLE KEY LENGKAP MILIKMU.
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_mv75KxserIWaxEY3fpST9w_CldwCYH1";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
);

// ======================================
// 2. AUTHENTICATION
// ======================================

let currentUser = null;

const authForms = document.getElementById("authForms");
const userArea = document.getElementById("userArea");
const authMessage = document.getElementById("authMessage");
const userEmail = document.getElementById("userEmail");
const progressMessage = document.getElementById("progressMessage");

function showAuthMessage(message) {
    authMessage.textContent = message;
}

function setAuthState(user) {
    currentUser = user || null;

    if (currentUser) {
        authForms.hidden = true;
        userArea.hidden = false;
        userEmail.textContent = currentUser.email || "Pengguna";
        loadProgress();
    } else {
        authForms.hidden = false;
        userArea.hidden = true;
        userEmail.textContent = "";
        progressRows = [];
        renderProgress();
    }
}

// REGISTRASI

document.getElementById("signupForm").addEventListener("submit", async function(event) {
    event.preventDefault();

    const email = document.getElementById("signupEmail").value.trim();
    const password = document.getElementById("signupPassword").value;

    showAuthMessage("Sedang membuat akun...");

    const { data, error } = await supabaseClient.auth.signUp({
        email: email,
        password: password,
        options: {
            emailRedirectTo: window.location.origin + window.location.pathname
        }
    });

    if (error) {
        showAuthMessage("Registrasi gagal: " + error.message);
        return;
    }

    if (data.session) {
        showAuthMessage("Akun berhasil dibuat dan kamu sudah login.");
        setAuthState(data.user);
    } else {
        showAuthMessage(
            "Registrasi berhasil. Silakan periksa email untuk melakukan konfirmasi akun sebelum login."
        );
    }

    document.getElementById("signupForm").reset();
});

// LOGIN

document.getElementById("loginForm").addEventListener("submit", async function(event) {
    event.preventDefault();

    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;

    showAuthMessage("Sedang masuk...");

    const { data, error } = await supabaseClient.auth.signInWithPassword({
        email: email,
        password: password
    });

    if (error) {
        showAuthMessage("Login gagal: " + error.message);
        return;
    }

    showAuthMessage("Login berhasil.");
    setAuthState(data.user);

    document.getElementById("loginForm").reset();
});

// LOGOUT

document.getElementById("logoutButton").addEventListener("click", async function() {
    const { error } = await supabaseClient.auth.signOut();

    if (error) {
        showAuthMessage("Logout gagal: " + error.message);
        return;
    }

    setAuthState(null);
    showAuthMessage("Kamu berhasil logout.");
});

// MEMULIHKAN SESI LOGIN

supabaseClient.auth.onAuthStateChange(function(event, session) {
    setAuthState(session ? session.user : null);
});

async function initializeAuth() {
    const { data, error } = await supabaseClient.auth.getSession();

    if (error) {
        showAuthMessage("Gagal memeriksa sesi akun: " + error.message);
        return;
    }

    setAuthState(data.session ? data.session.user : null);
}

initializeAuth();

// ======================================
// 3. LEARNING PROGRESS
// ======================================

const learningModules = [
    "demokrasi",
    "pemilu",
    "literasi-informasi",
    "kebijakan-publik",
    "hak-warga-negara",
    "akuntabilitas"
];

let progressRows = [];

function renderProgress() {
    let completedCount = 0;

    learningModules.forEach(function(moduleSlug) {
        const row = progressRows.find(
            item => item.module_slug === moduleSlug
        );

        const completed = row ? row.completed_lessons >= 1 : false;
        const button = document.querySelector(
            `.progress-button[data-module="${moduleSlug}"]`
        );
        const status = document.getElementById("status-" + moduleSlug);

        if (completed) {
            completedCount++;
        }

        if (button) {
            button.textContent = completed
                ? "Batalkan Selesai"
                : "Tandai Selesai";

            button.classList.toggle("completed", completed);
            button.disabled = !currentUser;
        }

        if (status) {
            status.textContent = completed
                ? "Selesai"
                : currentUser
                    ? "Belum diselesaikan"
                    : "Login untuk menyimpan progres";
        }
    });

    const completedElement = document.getElementById("completedCount");

    if (completedElement) {
        completedElement.textContent =
            completedCount + " / " + learningModules.length;
    }

    if (!currentUser) {
        progressMessage.textContent =
            "Login untuk menyimpan dan melihat progres pembelajaran dari akunmu.";
    } else {
        progressMessage.textContent =
            "Progres akun tersimpan secara online melalui Supabase.";
    }
}

async function loadProgress() {
    if (!currentUser) {
        progressRows = [];
        renderProgress();
        return;
    }

    progressMessage.textContent = "Memuat progres pembelajaran...";

    const { data, error } = await supabaseClient
        .from("learning_progress")
        .select("module_slug, completed_lessons, total_lessons")
        .eq("user_id", currentUser.id);

    if (error) {
        progressMessage.textContent =
            "Gagal mengambil progres: " + error.message;
        return;
    }

    progressRows = data || [];
    renderProgress();
}

// MENYIMPAN PROGRES KE SUPABASE

document.querySelectorAll(".progress-button").forEach(function(button) {
    button.addEventListener("click", async function() {
        if (!currentUser) {
            progressMessage.textContent =
                "Silakan login terlebih dahulu untuk menyimpan progres.";
            return;
        }

        const moduleSlug = button.dataset.module;

        const existing = progressRows.find(
            item => item.module_slug === moduleSlug
        );

        const currentlyCompleted = existing
            ? existing.completed_lessons >= 1
            : false;

        const nextCompleted = currentlyCompleted ? 0 : 1;

        button.disabled = true;
        progressMessage.textContent = "Menyimpan progres...";

        const { error } = await supabaseClient
            .from("learning_progress")
            .upsert({
                user_id: currentUser.id,
                module_slug: moduleSlug,
                completed_lessons: nextCompleted,
                total_lessons: 1,
                updated_at: new Date().toISOString()
            }, {
                onConflict: "user_id,module_slug"
            });

        button.disabled = false;

        if (error) {
            progressMessage.textContent =
                "Gagal menyimpan progres: " + error.message;
            return;
        }

        await loadProgress();

        progressMessage.textContent =
            "Progres materi berhasil disimpan.";
    });
});

// ======================================
// 4. LOCAL RESEARCH DATA
// ======================================

function getData(key) {
    return JSON.parse(localStorage.getItem(key) || "null");
}

function saveData(key, data) {
    localStorage.setItem(key, JSON.stringify(data));
}

// ======================================
// 5. PRE-TEST AND POST-TEST
// ======================================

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

function collectAnswers(prefix) {
    return likertQuestions.map((question, index) => {
        const selected = document.querySelector(
            `input[name="${prefix}_${index}"]:checked`
        );

        return selected ? Number(selected.value) : 0;
    });
}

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

// ======================================
// 6. POLITICAL COMPASS
// ======================================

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
        const selected = document.querySelector(
            `input[name="compass_${index}"]:checked`
        );

        return selected ? Number(selected.value) : 0;
    });

    const score = average(answers);

    document.getElementById("compassResult").textContent =
        "Rata-rata persetujuan terhadap pernyataan kebijakan: " +
        formatScore(score) + " dari 5.\n\n" +
        "Hasil ini hanya ringkasan refleksi jawaban, bukan " +
        "penentuan ideologi, afiliasi, atau pilihan politik seseorang.";
});

// ======================================
// 7. POLICY EVALUATION
// ======================================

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

// ======================================
// 8. RESEARCH DASHBOARD
// ======================================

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

// ======================================
// 9. EXPORT CSV
// ======================================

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

// ======================================
// 10. CLEAR LOCAL DATA
// ======================================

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
