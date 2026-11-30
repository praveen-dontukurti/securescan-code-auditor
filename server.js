import "dotenv/config";
import express from "express";

const app = express();

const PORT = Number(process.env.PORT) || 3000;
const MODEL = process.env.GEMINI_MODEL || "gemini-3.8-flash";
const API_KEY = process.env.GEMINI_API_KEY?.trim();

app.use(express.json({ limit: "300kb" }));
app.use(express.static("public"));

/* =========================================================
   HEALTH CHECK
   ========================================================= */

app.get("/api/health", (req, res) => {
    res.json({
        backend: "OK",
        apiKeyConfigured: Boolean(API_KEY),
        model: MODEL,
        message: "Backend is running."
    });
});


/* =========================================================
   ANALYSIS RESPONSE SCHEMA
   ========================================================= */

const analysisSchema = {
    type: "object",

    properties: {

        summary: {
            type: "string"
        },

        vulnerabilities: {
            type: "array",

            items: {
                type: "object",

                properties: {

                    severity: {
                        type: "string",
                        enum: [
                            "Critical",
                            "High",
                            "Medium",
                            "Low"
                        ]
                    },

                    category: {
                        type: "string"
                    },

                    title: {
                        type: "string"
                    },

                    lineStart: {
                        type: "integer"
                    },

                    lineEnd: {
                        type: "integer"
                    },

                    confidence: {
                        type: "integer"
                    },

                    whatItIs: {
                        type: "string"
                    },

                    exploit: {
                        type: "string"
                    },

                    fix: {
                        type: "string"
                    }
                },

                required: [
                    "severity",
                    "category",
                    "title",
                    "lineStart",
                    "lineEnd",
                    "confidence",
                    "whatItIs",
                    "exploit",
                    "fix"
                ]
            }
        },

        missed: {
            type: "array",

            items: {
                type: "object",

                properties: {

                    title: {
                        type: "string"
                    },

                    reason: {
                        type: "string"
                    }
                },

                required: [
                    "title",
                    "reason"
                ]
            }
        }
    },

    required: [
        "summary",
        "vulnerabilities",
        "missed"
    ]
};


/* =========================================================
   FIX RESPONSE SCHEMA
   ========================================================= */

const fixSchema = {
    type: "object",

    properties: {

        correctedCode: {
            type: "string"
        },

        changesMade: {
            type: "array",

            items: {
                type: "string"
            }
        },

        note: {
            type: "string"
        }
    },

    required: [
        "correctedCode",
        "changesMade",
        "note"
    ]
};


/* =========================================================
   SECURITY ANALYSIS INSTRUCTIONS
   ========================================================= */

const analysisInstruction = `

You are SecureScan, an educational source-code security reviewer for students.

Analyze ONLY the source code supplied by the user.

Do not invent vulnerabilities.

Look for common security problems including:

- SQL injection
- NoSQL injection
- command injection
- cross-site scripting
- hardcoded passwords
- hardcoded API keys
- hardcoded secrets
- missing input validation
- weak input sanitization
- authentication problems
- authorization problems
- path traversal
- unsafe file operations
- weak cryptography
- insecure random values
- unsafe deserialization
- sensitive information exposure
- insecure configuration

For every vulnerability provide:

- severity
- category
- title
- affected line range
- confidence
- whatItIs
- exploit
- fix

Severity must be exactly:

Critical
High
Medium
Low

Explain everything in beginner-friendly language.

Explain how the vulnerability applies specifically to the supplied code.

Give a practical exact fix.

Do not provide weaponized attack payloads.

Be conservative.

An isolated snippet cannot reliably prove:

- complete application architecture
- runtime behavior
- deployment configuration
- server configuration
- dependency vulnerabilities
- database permissions
- business logic vulnerabilities
- zero-day vulnerabilities
- security of code that was not supplied

The "missed" array must list important vulnerability classes that cannot reliably be determined from the supplied code and explain why.

Return JSON only.

`;


/* =========================================================
   FIX INSTRUCTIONS
   ========================================================= */

const fixInstruction = `

You are SecureScan's secure-code repair assistant.

The student supplied source code and security vulnerabilities
identified by a previous analysis.

Create a corrected version of the COMPLETE source code.

Rules:

1. Preserve the original programming language.
2. Preserve the original functionality as much as possible.
3. Fix the detected security vulnerabilities.
4. Do not make unrelated changes.
5. Do not remove functionality just to hide a vulnerability.
6. Keep the code understandable for a student.
7. Return the COMPLETE corrected source code.
8. Do not use Markdown code fences around correctedCode.
9. Briefly list the changes made.
10. If a finding cannot safely be fixed because required context
    is missing, explain that limitation in note.

Return JSON only.

`;


/* =========================================================
   VALIDATE CODE
   ========================================================= */

function validateCode(body) {

    if (
        !body ||
        typeof body.code !== "string" ||
        !body.code.trim()
    ) {
        return "Please paste some source code first.";
    }

    if (body.code.length > 50000) {
        return "The code is too large. Please keep it below 50,000 characters.";
    }

    return null;
}


/* =========================================================
   ADD LINE NUMBERS
   ========================================================= */

function numberLines(code) {

    return code
        .split(/\r?\n/)
        .map((line, index) => {

            const number =
                String(index + 1).padStart(4, " ");

            return `${number} | ${line}`;

        })
        .join("\n");
}


/* =========================================================
   SLEEP
   ========================================================= */

function sleep(ms) {

    return new Promise(resolve => {
        setTimeout(resolve, ms);
    });

}


/* =========================================================
   GEMINI REQUEST FUNCTION
   ========================================================= */

async function callGemini(
    instruction,
    prompt,
    schema
) {

    const endpoint =
        `https://generativelanguage.googleapis.com/v1beta/models/` +
        `${encodeURIComponent(MODEL)}:generateContent`;


    /*
       Try twice.
       This prevents the browser from waiting too long.
    */

    for (
        let attempt = 1;
        attempt <= 2;
        attempt++
    ) {

        const controller =
            new AbortController();


        /*
           Maximum request time:
           30 seconds
        */

        const timeout =
            setTimeout(() => {

                controller.abort();

            }, 30000);


        try {

            console.log(
                `[SecureScan] Gemini attempt ${attempt}/2`
            );


            const requestBody = {

                systemInstruction: {

                    parts: [
                        {
                            text:
                                instruction
                        }
                    ]
                },


                contents: [

                    {
                        role: "user",

                        parts: [
                            {
                                text:
                                    prompt
                            }
                        ]
                    }

                ],


                generationConfig: {

                    responseMimeType:
                        "application/json",

                    responseSchema:
                        schema

                }

            };


            /*
               Use low reasoning for faster analysis.
            */

            if (
                MODEL === "gemini-3.8-flash"
            ) {

                requestBody
                    .generationConfig
                    .thinkingConfig = {

                    thinkingLevel:
                        "low"

                };

            }


            /*
               Send request to Gemini.
            */

            const response =
                await fetch(
                    endpoint,
                    {

                        method: "POST",

                        headers: {

                            "Content-Type":
                                "application/json",

                            "x-goog-api-key":
                                API_KEY

                        },

                        body:
                            JSON.stringify(
                                requestBody
                            ),

                        signal:
                            controller.signal

                    }
                );


            const rawText =
                await response.text();


            /*
               SUCCESS
            */

            if (response.ok) {

                return {

                    ok: true,

                    rawText:
                        rawText

                };

            }


            /*
               TEMPORARY ERROR

               503 = service unavailable
               429 = rate limit
               408 = timeout
            */

            if (

                (
                    response.status === 503 ||
                    response.status === 429 ||
                    response.status === 408 ||
                    response.status >= 500
                )

                &&

                attempt < 2

            ) {

                console.log(
                    `[SecureScan] Gemini temporarily unavailable. Retrying...`
                );


                await sleep(1200);

                continue;

            }


            /*
               Extract error message.
            */

            let message =
                "Gemini rejected the request.";


            try {

                const errorJson =
                    JSON.parse(rawText);


                message =
                    errorJson?.error?.message ||
                    errorJson?.message ||
                    message;

            }

            catch {

                if (rawText) {

                    message =
                        rawText.slice(0, 500);

                }

            }


            return {

                ok: false,

                status:
                    response.status,

                message:
                    message

            };


        }

        catch (error) {

            /*
               Timeout
            */

            if (
                error?.name ===
                "AbortError"
            ) {

                console.error(
                    "[SecureScan] Gemini request timed out."
                );


                if (
                    attempt < 2
                ) {

                    await sleep(1000);

                    continue;

                }


                return {

                    ok: false,

                    status: 504,

                    message:
                        "The request timed out."

                };

            }


            console.error(
                "[SecureScan] Network error:",
                error
            );


            return {

                ok: false,

                status: 500,

                message:
                    error.message ||
                    "Network error."

            };

        }

        finally {

            clearTimeout(timeout);

        }

    }


    return {

        ok: false,

        status: 503,

        message:
            "Gemini is temporarily unavailable."

    };

}


/* =========================================================
   ANALYZE CODE
   ========================================================= */

app.post(
    "/api/analyze",
    async (req, res) => {

        const validationError =
            validateCode(req.body);


        if (validationError) {

            return res.status(400).json({

                error:
                    validationError

            });

        }


        /*
           Check API key.
        */

        if (!API_KEY) {

            return res.status(500).json({

                error:
                    "Gemini API key is missing. Check your .env file."

            });

        }


        const code =
            req.body.code;


        const language =
            req.body.language ||
            "Auto-detect";


        const numberedCode =
            numberLines(code);


        /*
           Build AI prompt.
        */

        const prompt = `

Selected programming language:
${language}

Analyze the following source code.

Use the supplied line numbers when identifying vulnerabilities.

----- SOURCE CODE START -----

${numberedCode}

----- SOURCE CODE END -----

`;


        try {

            console.log(
                `[SecureScan] Analyzing ${language} code...`
            );


            const result =
                await callGemini(

                    analysisInstruction,

                    prompt,

                    analysisSchema

                );


            if (!result.ok) {

                return res.status(502).json({

                    error:
                        "The AI service is temporarily unavailable. Please try again.",

                    details:
                        result.message

                });

            }


            /*
               Parse Gemini response.
            */

            let geminiData;


            try {

                geminiData =
                    JSON.parse(
                        result.rawText
                    );

            }

            catch {

                return res.status(502).json({

                    error:
                        "Gemini returned an unexpected response."

                });

            }


            /*
               Extract model text.
            */

            const modelText =
                geminiData
                    ?.candidates?.[0]
                    ?.content
                    ?.parts
                    ?.map(
                        part =>
                            part?.text || ""
                    )
                    ?.join("")
                    ?.trim();


            if (!modelText) {

                return res.status(502).json({

                    error:
                        "Gemini returned no analysis."

                });

            }


            /*
               Parse JSON generated by model.
            */

            let analysis;


            try {

                analysis =
                    JSON.parse(
                        modelText
                    );

            }

            catch {

                return res.status(502).json({

                    error:
                        "Gemini returned an invalid analysis format."

                });

            }


            /*
               Make sure the arrays exist.
            */

            if (
                !Array.isArray(
                    analysis.vulnerabilities
                )
            ) {

                analysis.vulnerabilities = [];

            }


            if (
                !Array.isArray(
                    analysis.missed
                )
            ) {

                analysis.missed = [];

            }


            if (
                typeof analysis.summary !==
                "string"
            ) {

                analysis.summary =
                    "Security analysis completed.";

            }


            console.log(
                `[SecureScan] Found ` +
                `${analysis.vulnerabilities.length} vulnerabilities.`
            );


            /*
               Send result to frontend.
            */

            return res.json({

                ...analysis,

                analyzedLanguage:
                    language,

                model:
                    MODEL

            });

        }

        catch (error) {

            console.error(
                "[SecureScan] Analysis error:",
                error
            );


            return res.status(500).json({

                error:
                    "The server could not complete the analysis."

            });

        }

    }
);


/* =========================================================
   FIX DETECTED ISSUES
   ========================================================= */

app.post(
    "/api/fix",
    async (req, res) => {

        /*
           Check API key.
        */

        if (!API_KEY) {

            return res.status(500).json({

                error:
                    "Gemini API key is missing. Check your .env file."

            });

        }


        /*
           Check code.
        */

        if (
            !req.body ||
            typeof req.body.code !== "string" ||
            !req.body.code.trim()
        ) {

            return res.status(400).json({

                error:
                    "No source code was supplied."

            });

        }


        if (
            req.body.code.length >
            50000
        ) {

            return res.status(400).json({

                error:
                    "The code is too large."

            });

        }


        const code =
            req.body.code;


        const language =
            req.body.language ||
            "Auto-detect";


        const vulnerabilities =
            Array.isArray(
                req.body.vulnerabilities
            )

                ? req.body.vulnerabilities

                : [];


        /*
           Need at least one finding.
        */

        if (
            vulnerabilities.length === 0
        ) {

            return res.status(400).json({

                error:
                    "There are no detected vulnerabilities to fix."

            });

        }


        /*
           Convert findings into text.
        */

        const findings =
            vulnerabilities

                .map(
                    (vulnerability, index) => {

                        return `

Finding ${index + 1}

Severity:
${vulnerability.severity}

Category:
${vulnerability.category}

Title:
${vulnerability.title}

Affected lines:
${vulnerability.lineStart} - ${vulnerability.lineEnd}

What it is:
${vulnerability.whatItIs}

Recommended fix:
${vulnerability.fix}

`;

                    }

                )

                .join("\n");


        /*
           Create repair prompt.
        */

        const prompt = `

Programming language:
${language}


ORIGINAL SOURCE CODE
==============================

${code}

==============================


DETECTED SECURITY VULNERABILITIES
==============================

${findings}

==============================


Create a corrected version of the COMPLETE source code.

Preserve the original functionality as much as possible.

Fix the detected security vulnerabilities.

Return JSON only.

`;


        try {

            console.log(
                "[SecureScan] Generating corrected code..."
            );


            /*
               Ask Gemini to generate corrected code.
            */

            const result =
                await callGemini(

                    fixInstruction,

                    prompt,

                    fixSchema

                );


            if (!result.ok) {

                return res.status(502).json({

                    error:
                        "The AI service is temporarily unavailable. Please try again.",

                    details:
                        result.message

                });

            }


            /*
               Parse Gemini response.
            */

            let geminiData;


            try {

                geminiData =
                    JSON.parse(
                        result.rawText
                    );

            }

            catch {

                return res.status(502).json({

                    error:
                        "Gemini returned an unexpected response."

                });

            }


            /*
               Extract model text.
            */

            const modelText =
                geminiData
                    ?.candidates?.[0]
                    ?.content
                    ?.parts
                    ?.map(
                        part =>
                            part?.text || ""
                    )
                    ?.join("")
                    ?.trim();


            if (!modelText) {

                return res.status(502).json({

                    error:
                        "Gemini returned no corrected code."

                });

            }


            /*
               Parse correction JSON.
            */

            let fixResult;


            try {

                fixResult =
                    JSON.parse(
                        modelText
                    );

            }

            catch {

                return res.status(502).json({

                    error:
                        "Gemini returned an invalid fix format."

                });

            }


            /*
               Validate corrected code.
            */

            if (

                typeof fixResult.correctedCode !==
                    "string"

                ||

                !fixResult.correctedCode.trim()

            ) {

                return res.status(502).json({

                    error:
                        "Gemini did not return corrected code."

                });

            }


            /*
               Make sure changesMade is an array.
            */

            if (
                !Array.isArray(
                    fixResult.changesMade
                )
            ) {

                fixResult.changesMade = [];

            }


            /*
               Default note.
            */

            if (
                typeof fixResult.note !==
                    "string"
            ) {

                fixResult.note =
                    "Review and test the corrected code before using it.";

            }


            console.log(
                "[SecureScan] Corrected code generated successfully."
            );


            /*
               Send corrected code to frontend.
            */

            return res.json({

                correctedCode:
                    fixResult.correctedCode,

                changesMade:
                    fixResult.changesMade,

                note:
                    fixResult.note,

                model:
                    MODEL

            });

        }

        catch (error) {

            console.error(
                "[SecureScan] Fix error:",
                error
            );


            return res.status(500).json({

                error:
                    "The server could not generate the corrected code."

            });

        }

    }
);


/* =========================================================
   START SERVER
   ========================================================= */

app.listen(
    PORT,
    () => {

        console.log("");

        console.log(
            "=========================================="
        );

        console.log(
            " SecureScan backend is running"
        );

        console.log(
            ` http://localhost:${PORT}`
        );

        console.log(
            ` Model: ${MODEL}`
        );

        console.log(
            ` API key: ${
                API_KEY
                    ? "configured"
                    : "NOT configured"
            }`
        );

        console.log(
            "=========================================="
        );

        console.log("");

    }
);