
const express = require("express");
const cors = require("cors");
require("dotenv").config();

const { GoogleGenAI } = require("@google/genai");

const app = express();
const PORT = process.env.PORT || 3000;

// Gemini AI setup
const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY
});

// Middleware
app.use(cors());
app.use(express.json());

// Automatic retry for temporary Gemini errors
async function generateWithRetry(prompt) {
    const maxAttempts = 3;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        try {
            console.log(`Gemini evaluation attempt ${attempt}...`);

            return await ai.models.generateContent({
                model: "gemini-3.8-flash",
                contents: prompt
            });

        } catch (error) {
            console.log(`Gemini attempt ${attempt} failed:`, error.status);

            if (
                attempt === maxAttempts ||
                ![429, 500, 503].includes(error.status)
            ) {
                throw error;
            }

            const delay = attempt * 3000;

            console.log(`Retrying in ${delay / 1000} seconds...`);

            await new Promise(resolve => setTimeout(resolve, delay));
        }
    }
}

// Test route
app.get("/", (req, res) => {
    res.send("InterviewSaathi AI Backend is running!");
});

// AI evaluation route
app.post("/evaluate", async (req, res) => {
    try {
        const { question, answer, language, category } = req.body;

        // Validate input
        if (
            !question ||
            !answer ||
            !answer.trim()
        ) {
            return res.status(400).json({
                error: "Question and answer are required."
            });
        }

        // Create AI prompt
        const prompt = `
You are an experienced interview coach helping students and fresh graduates.

Evaluate the following interview answer.

Interview category: ${category}
Language: ${language}

Interview question:
${question}

Candidate's answer:
${answer}

Evaluate the answer based on:
1. Relevance to the question
2. Clarity and communication
3. Completeness
4. Confidence and professionalism

Give your response in ${
    language === "hi-IN" ? "Hindi" : "simple English"
}.

Return your evaluation in this exact JSON structure:

{
  "score": 0,
  "strengths": ["strength 1", "strength 2"],
  "improvements": ["improvement 1", "improvement 2"],
  "suggested_answer": "A better example answer",
  "overall_feedback": "Short overall feedback"
}

The score must be an integer between 0 and 100.
Return only valid JSON. Do not use Markdown code fences.
`;

        // Generate AI response
        const response = await generateWithRetry(prompt);

        const responseText = response.text;

        if (!responseText) {
            throw new Error("Gemini returned an empty response.");
        }

        // Clean JSON response
        const cleanText = responseText
            .replace(/```json/gi, "")
            .replace(/```/g, "")
            .trim();

        const evaluation = JSON.parse(cleanText);

        // Send evaluation to frontend
        res.json(evaluation);

    } catch (error) {
        console.error("Gemini evaluation error:", error);

        if ([429, 503].includes(error.status)) {
            return res.status(503).json({
                error: "Gemini AI is temporarily busy. Please try again later."
            });
        }

        res.status(500).json({
            error: "Unable to evaluate the answer. Please try again."
        });
    }
});

// Start server
app.listen(PORT, "0.0.0.0", () => {
    console.log(`InterviewSaathi backend running on port ${PORT}`);
});
