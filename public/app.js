// =========================================================
// SECURESCAN - FRONTEND
// =========================================================

// Get elements from the webpage

const codeEl = document.getElementById("code");

const languageEl = document.getElementById("language");

const analyzeBtn = document.getElementById("analyzeBtn");

const btnText = document.getElementById("btnText");

const lineCount = document.getElementById("lineCount");

const errorEl = document.getElementById("error");

const emptyState = document.getElementById("emptyState");

const loadingState = document.getElementById("loadingState");

const resultsEl = document.getElementById("results");

const themeBtn = document.getElementById("themeBtn");


// =========================================================
// SAMPLE CODE
// =========================================================

const samples = {

    sql: {

        language: "Python",

        code: `import sqlite3

username = input("Username: ")

db = sqlite3.connect("users.db")

query = "SELECT * FROM users WHERE username = '" + username + "'"

result = db.execute(query)

print(result.fetchall())`

    },


    secret: {

        language: "JavaScript / TypeScript",

        code: `const API_KEY = "demo-secret-12345";

const adminPassword = "Admin@123";

function getData() {
    return fetch("https://example.com/api", {
        headers: {
            Authorization: API_KEY
        }
    });
}`

    },


    safe: {

        language: "Python",

        code: `import sqlite3

def find_user(username):

    db = sqlite3.connect("users.db")

    query = "SELECT * FROM users WHERE username = ?"

    result = db.execute(query, (username,))

    return result.fetchall()`

    }

};


// =========================================================
// UPDATE LINE COUNT
// =========================================================

function updateLineCount() {

    const value = codeEl.value;

    const lines = value
        ? value.split("\n").length
        : 0;

    lineCount.textContent = `${lines} lines`;

}


// =========================================================
// SHOW ERROR
// =========================================================

function showError(message) {

    errorEl.textContent = message;

    errorEl.classList.remove("hidden");

}


// =========================================================
// CLEAR ERROR
// =========================================================

function clearError() {

    errorEl.textContent = "";

    errorEl.classList.add("hidden");

}


// =========================================================
// ESCAPE HTML
// Prevents AI output from being interpreted as HTML
// =========================================================

function escapeHtml(value) {

    return String(value ?? "")

        .replaceAll("&", "&amp;")

        .replaceAll("<", "&lt;")

        .replaceAll(">", "&gt;")

        .replaceAll('"', "&quot;")

        .replaceAll("'", "&#039;");

}


// =========================================================
// CALCULATE SECURITY GRADE
// =========================================================

function calculateGrade(vulnerabilities) {

    const weights = {

        Critical: 10,

        High: 6,

        Medium: 3,

        Low: 1

    };


    const score = vulnerabilities.reduce(

        (total, vulnerability) => {

            return total +
                (
                    weights[
                        vulnerability.severity
                    ] || 0
                );

        },

        0

    );


    let grade = "A";


    if (score >= 16) {

        grade = "F";

    }

    else if (score >= 11) {

        grade = "D";

    }

    else if (score >= 6) {

        grade = "C";

    }

    else if (score >= 3) {

        grade = "B";

    }


    return {

        score,

        grade

    };

}


// =========================================================
// RENDER ANALYSIS RESULTS
// =========================================================

function renderResults(data) {

    const vulnerabilities = [

        ...(data.vulnerabilities || [])

    ];


    // Sort by severity

    const severityOrder = {

        Critical: 4,

        High: 3,

        Medium: 2,

        Low: 1

    };


    vulnerabilities.sort(

        (a, b) => {

            return (

                (
                    severityOrder[
                        b.severity
                    ] || 0
                )

                -

                (
                    severityOrder[
                        a.severity
                    ] || 0
                )

            );

        }

    );


    // Calculate our local grade

    const {

        score,

        grade

    } = calculateGrade(

        vulnerabilities

    );


    // =====================================================
    // FINDINGS
    // =====================================================

    let findingsHtml = "";


    if (vulnerabilities.length === 0) {

        findingsHtml = `

            <div class="summary">

                <strong>
                    No immediate vulnerabilities were found.
                </strong>

                <p>
                    This does not prove that the entire
                    application is secure. Review the
                    "What I probably missed" section too.
                </p>

            </div>

        `;

    }

    else {

        findingsHtml = vulnerabilities.map(

            (vulnerability) => {

                const severity = String(

                    vulnerability.severity || "Low"

                );


                const severityClass =
                    severity.toLowerCase();


                return `

                    <article
                        class="finding ${severityClass}"
                    >

                        <div
                            class="finding-head"
                        >

                            <div>

                                <h3
                                    class="finding-title"
                                >

                                    ${escapeHtml(
                                        vulnerability.title
                                    )}

                                </h3>


                                <div class="muted">

                                    Lines
                                    ${escapeHtml(
                                        vulnerability.lineStart
                                    )}
                                    -
                                    ${escapeHtml(
                                        vulnerability.lineEnd
                                    )}

                                </div>

                            </div>


                            <div class="badges">

                                <span
                                    class="badge sev-${severityClass}"
                                >

                                    ${escapeHtml(
                                        severity
                                    )}

                                </span>


                                <span class="badge">

                                    ${escapeHtml(
                                        vulnerability.category
                                    )}

                                </span>


                                <span class="badge">

                                    ${escapeHtml(
                                        vulnerability.confidence
                                    )}% confidence

                                </span>

                            </div>

                        </div>


                        <div class="detail">

                            <strong>
                                What it is
                            </strong>

                            <p>

                                ${escapeHtml(
                                    vulnerability.whatItIs
                                )}

                            </p>

                        </div>


                        <div class="detail">

                            <strong>
                                How an attacker could abuse this code
                            </strong>

                            <p>

                                ${escapeHtml(
                                    vulnerability.exploit
                                )}

                            </p>

                        </div>


                        <div class="detail">

                            <strong>
                                Exact fix
                            </strong>

                            <p>

                                ${escapeHtml(
                                    vulnerability.fix
                                )}

                            </p>

                        </div>

                    </article>

                `;

            }

        ).join("");

    }


    // =====================================================
    // WHAT I PROBABLY MISSED
    // =====================================================

    const missedHtml =

        (data.missed || [])

            .map(

                (item) => {

                    return `

                        <div class="missed-item">

                            <strong>

                                ${escapeHtml(
                                    item.title
                                )}

                            </strong>

                            <span>

                                ${escapeHtml(
                                    item.reason
                                )}

                            </span>

                        </div>

                    `;

                }

            )

            .join("");


    // =====================================================
    // FIX BUTTON
    // =====================================================

    const fixButtonHtml =

        vulnerabilities.length > 0

            ? `

                <button
                    id="fixBtn"
                    class="primary-btn fix-button"
                >

                    Fix Detected Issues

                </button>

            `

            : "";


    // =====================================================
    // CREATE RESULTS PAGE
    // =====================================================

    resultsEl.innerHTML = `

        <div class="summary">

            <div class="summary-top">

                <div>

                    <div class="grade">

                        ${escapeHtml(
                            grade
                        )}

                    </div>


                    <div class="muted">

                        Risk score: ${score}

                    </div>

                </div>


                <div class="grade-meta">

                    ${escapeHtml(
                        data.analyzedLanguage ||
                        "Auto-detect"
                    )}

                    <br />

                    Model:

                    ${escapeHtml(
                        data.model ||
                        "Gemini"
                    )}

                </div>

            </div>


            <p>

                ${escapeHtml(
                    data.summary
                )}

            </p>

        </div>


        ${fixButtonHtml}


        <div class="section-title">

            Vulnerabilities found
            (${vulnerabilities.length})

        </div>


        ${findingsHtml}


        <div class="section-title">

            What I probably missed

        </div>


        <div class="missed">

            ${
                missedHtml

                ||

                `

                    <div class="missed-item">

                        <span>

                            No limitation notes were returned.

                        </span>

                    </div>

                `
            }

        </div>

    `;


    // Show results

    emptyState.classList.add("hidden");

    loadingState.classList.add("hidden");

    resultsEl.classList.remove("hidden");


    // =====================================================
    // CONNECT FIX BUTTON
    // =====================================================

    const fixBtn =
        document.getElementById("fixBtn");


    if (fixBtn) {

        fixBtn.addEventListener(

            "click",

            () => {

                fixDetectedIssues(
                    vulnerabilities
                );

            }

        );

    }

}


// =========================================================
// ANALYZE CODE
// =========================================================

async function analyzeCode() {

    clearError();


    if (!codeEl.value.trim()) {

        showError(
            "Paste some code first."
        );

        return;

    }


    // Disable button

    analyzeBtn.disabled = true;

    btnText.textContent =
        "Analyzing...";


    // Show loading

    emptyState.classList.add(
        "hidden"
    );

    resultsEl.classList.add(
        "hidden"
    );

    loadingState.classList.remove(
        "hidden"
    );


    try {

        // Send code to backend

        const response =
            await fetch(

                "/api/analyze",

                {

                    method: "POST",

                    headers: {

                        "Content-Type":
                            "application/json"

                    },

                    body:

                        JSON.stringify({

                            code:
                                codeEl.value,

                            language:
                                languageEl.value

                        })

                }

            );


        const data =
            await response.json();


        if (!response.ok) {

            throw new Error(

                data.error ||
                "Analysis failed."

            );

        }


        // Display result

        renderResults(data);

    }


    catch (error) {

        console.error(error);


        loadingState.classList.add(
            "hidden"
        );


        emptyState.classList.remove(
            "hidden"
        );


        showError(

            error.message ||
            "Something went wrong."

        );

    }


    finally {

        analyzeBtn.disabled =
            false;

        btnText.textContent =
            "Analyze code";

    }

}


// =========================================================
// FIX DETECTED ISSUES
// =========================================================

async function fixDetectedIssues(
    vulnerabilities
) {

    clearError();


    if (
        !vulnerabilities ||
        vulnerabilities.length === 0
    ) {

        showError(
            "There are no detected vulnerabilities to fix."
        );

        return;

    }


    const fixBtn =
        document.getElementById("fixBtn");


    if (fixBtn) {

        fixBtn.disabled = true;

        fixBtn.textContent =
            "Generating corrected code...";

    }


    try {

        /*
          Send the original code and vulnerability
          information to the backend.
        */

        const response =
            await fetch(

                "/api/fix",

                {

                    method: "POST",

                    headers: {

                        "Content-Type":
                            "application/json"

                    },

                    body:

                        JSON.stringify({

                            code:
                                codeEl.value,

                            language:
                                languageEl.value,

                            vulnerabilities:
                                vulnerabilities

                        })

                }

            );


        const data =
            await response.json();


        if (!response.ok) {

            throw new Error(

                data.error ||
                "Unable to fix the code."

            );

        }


        /*
          Replace the current code with
          Gemini's suggested corrected code.
        */

        codeEl.value =
            data.correctedCode;


        // Update line count

        updateLineCount();


        /*
          Show the user what was changed.
        */

        const changes =

            Array.isArray(
                data.changesMade
            )

                ? data.changesMade
                : [];


        const changeText =

            changes.length > 0

                ? changes
                    .map(
                        change =>
                            "• " + change
                    )
                    .join("\n")

                : "The detected issues were addressed.";


        alert(

            "Suggested fixes have been applied.\n\n" +

            "Changes made:\n" +

            changeText +

            "\n\n" +

            (
                data.note ||
                "Review and test the corrected code before using it."
            )

        );


        /*
          Scroll to the editor.
        */

        codeEl.scrollIntoView({

            behavior: "smooth",

            block: "center"

        });


    }


    catch (error) {

        console.error(error);


        showError(

            error.message ||
            "Unable to generate corrected code."

        );

    }


    finally {

        if (fixBtn) {

            fixBtn.disabled =
                false;

            fixBtn.textContent =
                "Fix Detected Issues";

        }

    }

}


// =========================================================
// SAMPLE BUTTONS
// =========================================================

document
    .querySelectorAll(".sample-btn")

    .forEach(

        button => {

            button.addEventListener(

                "click",

                () => {

                    const sample =

                        samples[
                            button.dataset.sample
                        ];


                    if (!sample) {

                        return;

                    }


                    /*
                      Put sample code in editor.
                    */

                    codeEl.value =
                        sample.code;


                    /*
                      Select correct language.
                    */

                    languageEl.value =
                        sample.language;


                    updateLineCount();


                    clearError();


                    /*
                      Clear previous results.
                    */

                    resultsEl.classList.add(
                        "hidden"
                    );

                    loadingState.classList.add(
                        "hidden"
                    );

                    emptyState.classList.remove(
                        "hidden"
                    );

                }

            );

        }

    );


// =========================================================
// LINE COUNT
// =========================================================

codeEl.addEventListener(

    "input",

    updateLineCount

);


// =========================================================
// ANALYZE BUTTON
// =========================================================

analyzeBtn.addEventListener(

    "click",

    analyzeCode

);


// =========================================================
// DARK / LIGHT MODE
// =========================================================

themeBtn.addEventListener(

    "click",

    () => {

        document.documentElement
            .classList.toggle(
                "dark"
            );


        const darkMode =

            document.documentElement
                .classList
                .contains(
                    "dark"
                );


        themeBtn.textContent =

            darkMode
                ? "☀"
                : "☾";

    }

);
// =========================================================
// INITIAL SETUP
// =========================================================
updateLineCount();