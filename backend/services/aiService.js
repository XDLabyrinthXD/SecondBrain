const { GoogleGenerativeAI } = require("@google/generative-ai");
require("dotenv").config();

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
// Use Gemini 2.5 Flash as per April 2026 Free Tier requirements
const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

/**
 * Delay helper
 */
function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Call Gemini with retry logic for rate limits and fetch errors
 */
async function callWithRetry(prompt, maxRetries = 4) {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const result = await model.generateContent(prompt);
      return result.response.text().trim();
    } catch (err) {
      const errText = err.message?.toLowerCase() || "";
      // Catch rate limits, quota issues, and even generic fetch failures
      const isRetryable = 
        errText.includes("429") || 
        errText.includes("quota") || 
        errText.includes("rate limit") ||
        errText.includes("fetch") || 
        errText.includes("network") ||
        errText.includes("econnreset");
      
      if (isRetryable && attempt < maxRetries) {
        // More aggressive backoff for free tier: 20s, 40s, 60s
        const waitTime = attempt * 20000; 
        console.log(`  ⏳ API busy or connection dropped, retrying in ${waitTime / 1000}s (attempt ${attempt}/${maxRetries})...`);
        await delay(waitTime);
      } else {
        // Log detailed error before throwing
        console.error("Gemini API Terminal Error Details:", err);
        throw err;
      }
    }
  }
}

/**
 * NEW: Consolidated processing in ONE call
 */
async function processNotes(text, title) {
  console.log(`🧠 Starting AI processing for "${title}"...`);

  // Truncate logic fix: Keep up to 12,000 characters (Gemini Flash can handle much more, but we stay safe)
  const truncatedText = text.length > 12000 ? text.substring(0, 12000) + "... [truncated]" : text;

  const prompt = `You are an expert study assistant. I will provide study notes about "${title}". 
  Your task is to analyze these notes and provide a structured JSON response.

  Study Notes:
  ${truncatedText}

  Please generate exactly the following components in a single JSON object:
  1. "summary": A concise paragraph (under 200 words) summarizing the core concepts. No markdown.
  2. "keyPoints": An array of 5-7 clear, one-sentence bullet points.
  3. "answers": An object containing:
     - "twoMark": A 2-mark exam answer (2-3 sentences, definition style).
     - "fiveMark": A 5-mark exam answer (definition + explanation + 3-4 key points).
     - "tenMark": A 10-mark comprehensive exam answer (definition + detailed explanation + numbered characteristics + applications + conclusion).

  IMPORTANT:
  - DO NOT use markdown like **bold**, ## headers, or # lists. Use plain text only.
  - Return ONLY the raw JSON object. No intro, no outro.
  - Structure:
  {
    "summary": "...",
    "keyPoints": ["...", "..."],
    "answers": { "twoMark": "...", "fiveMark": "...", "tenMark": "..." }
  }`;

  try {
    const responseText = await callWithRetry(prompt);
    // Find JSON in response (in case AI adds triple backticks)
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error("Could not parse AI response as JSON");
    
    const result = JSON.parse(jsonMatch[0]);
    console.log(`🎉 AI processing complete for "${title}" in a single pass`);
    return result;
  } catch (err) {
    console.error(`AI Processing Error for "${title}":`, err.message?.substring(0, 100));
    
    // Graceful fallback
    return {
      summary: text.substring(0, 300) + "...",
      keyPoints: ["Could not generate key points due to API limits."],
      answers: {
        twoMark: "Answer generation failed.",
        fiveMark: "Answer generation failed.",
        tenMark: "Answer generation failed."
      }
    };
  }
}

/**
 * Generate 3-5 quiz questions based on study notes
 */
async function generateQuiz(text, title) {
  const prompt = `Generate 3-5 open-ended quiz questions based on these study notes about "${title}". 
  The questions should test deep understanding, not just definitions.

  Study Notes:
  ${text.substring(0, 8000)}

  Return ONLY a JSON array of objects. Example:
  [
    {"id": 1, "question": "Question text here"},
    {"id": 2, "question": "Another question text"}
  ]
  No markdown, no explanation, just the JSON array.`;

  try {
    const responseText = await callWithRetry(prompt);
    const jsonMatch = responseText.match(/\[[\s\S]*\]/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
    return [{ id: 1, question: "What are the main concepts covered in these notes?" }];
  } catch (err) {
    console.error("AI Quiz Generation Error:", err.message?.substring(0, 100));
    return [{ id: 1, question: "Knowledge check: Summarize the primary argument in your own words." }];
  }
}

/**
 * Grade user answers against the source content
 */
async function gradeQuiz(questions, userAnswers, text) {
  const prompt = `You are an AI tutor. Grade these student answers based ONLY on the provided study notes.
  
  Source Notes:
  ${text.substring(0, 8000)}

  Questions & Student Answers:
  ${JSON.stringify(questions.map((q, i) => ({ q: q.question, a: userAnswers[i] })))}

  Return a JSON object with:
  - "score": Overall percentage (0-100)
  - "feedback": Concise tutoring advice
  - "grades": An array of objects, one per question:
    - "id": Question ID
    - "score": Point score (0-10)
    - "explanation": Short reason for the grade

  No markdown, just raw JSON.`;

  try {
    const responseText = await callWithRetry(prompt);
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
    throw new Error("Invalid grading JSON");
  } catch (err) {
    console.error("AI Grading Error:", err.message?.substring(0, 100));
    return {
      score: 50,
      feedback: "The grading system is currently offline. Review your notes and try again later.",
      grades: questions.map(q => ({ id: q.id, score: 5, explanation: "Grading failed." }))
    };
  }
}

module.exports = {
  processNotes,
  generateQuiz,
  gradeQuiz,
};
