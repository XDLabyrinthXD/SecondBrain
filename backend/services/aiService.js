const { GoogleGenerativeAI } = require("@google/generative-ai");
require("dotenv").config();

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

/**
 * Delay helper
 */
function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Call Gemini with retry logic for rate limits
 */
async function callWithRetry(prompt, maxRetries = 3) {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const result = await model.generateContent(prompt);
      return result.response.text().trim();
    } catch (err) {
      const isRateLimit = err.message?.includes("429") || err.message?.includes("quota");
      if (isRateLimit && attempt < maxRetries) {
        const waitTime = attempt * 10000; // 10s, 20s, 30s
        console.log(`  ⏳ Rate limited, retrying in ${waitTime / 1000}s (attempt ${attempt}/${maxRetries})...`);
        await delay(waitTime);
      } else {
        throw err;
      }
    }
  }
}

/**
 * Generate a concise summary from study notes
 */
async function generateSummary(text) {
  const prompt = `Summarize these study notes in under 200 words. Focus on core concepts and definitions. Use simple, clear language. Do NOT use any markdown formatting like ** or ##. Plain text only.

Study Notes:
${text}

Provide ONLY the summary paragraph, nothing else.`;

  try {
    return await callWithRetry(prompt);
  } catch (err) {
    console.error("AI Summary Error:", err.message?.substring(0, 100));
    return text.length > 500 ? text.substring(0, 500) + "..." : text;
  }
}

/**
 * Extract key points from study notes
 */
async function generateKeyPoints(text) {
  const prompt = `Extract 5-7 key points from these study notes. Each point should be one clear sentence.

Study Notes:
${text}

Return ONLY a JSON array of strings. Example: ["Point 1", "Point 2"]
No markdown, no explanation, just the JSON array.`;

  try {
    const responseText = await callWithRetry(prompt);
    const jsonMatch = responseText.match(/\[[\s\S]*\]/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
    return responseText
      .split("\n")
      .filter((line) => line.trim())
      .map((line) => line.replace(/^[-*•\d.)\s]+/, "").trim())
      .filter((line) => line.length > 0)
      .slice(0, 8);
  } catch (err) {
    console.error("AI Key Points Error:", err.message?.substring(0, 100));
    return ["Key points could not be generated."];
  }
}

/**
 * Generate exam answers for a specific mark format
 */
async function generateSingleAnswer(text, title, marks) {
  let instruction;
  if (marks === 2) {
    instruction = `Write a 2-mark exam answer (2-3 sentences, definition style) about "${title}" based on these notes. Be specific to the content. Plain text only, no markdown.`;
  } else if (marks === 5) {
    instruction = `Write a 5-mark exam answer about "${title}" based on these notes. Include: a definition, explanation, and 3-4 numbered key points. Be specific. Plain text only, no markdown.`;
  } else {
    instruction = `Write a 10-mark exam answer about "${title}" based on these notes. Include: Definition, Detailed explanation, Key characteristics (numbered 1-5), Applications or advantages, and a Conclusion. Be specific and comprehensive. Plain text only, no markdown.`;
  }

  const prompt = `${instruction}

Study Notes:
${text}

Write ONLY the answer, nothing else. No headings, no markdown.`;

  try {
    const answer = await callWithRetry(prompt);
    return answer.replace(/\*\*/g, "").replace(/##/g, "").replace(/# /g, "");
  } catch (err) {
    console.error(`AI ${marks}-Mark Answer Error:`, err.message?.substring(0, 100));
    return `Answer generation failed due to rate limits. Please wait a minute and try re-uploading.`;
  }
}

/**
 * Process notes SEQUENTIALLY with delays between each API call
 */
/**
 * Process notes WITH STAGGERED PARALLELISM
 * Starts tasks 2 seconds apart to stay under concurrency limits
 */
async function processNotes(text, title) {
  console.log(`🧠 Starting staggered AI processing for "${title}"...`);

  // Truncate long text to save tokens and time
  const truncatedText = text.length > 4000 ? text.substring(0, 4000) : text;

  try {
    // Start tasks with slight delays to avoid immediate 429
    const summaryPromise = generateSummary(truncatedText);
    await delay(2000);
    const keyPointsPromise = generateKeyPoints(truncatedText);
    await delay(2000);
    const twoMarkPromise = generateSingleAnswer(truncatedText, title, 2);
    await delay(2000);
    const fiveMarkPromise = generateSingleAnswer(truncatedText, title, 5);
    await delay(2000);
    const tenMarkPromise = generateSingleAnswer(truncatedText, title, 10);

    // Wait for all to complete
    const [summary, keyPoints, twoMark, fiveMark, tenMark] = await Promise.all([
      summaryPromise,
      keyPointsPromise,
      twoMarkPromise,
      fiveMarkPromise,
      tenMarkPromise,
    ]);

    const answers = { twoMark, fiveMark, tenMark };

    console.log(`🎉 Staggered AI processing complete for "${title}"`);
    return { summary, keyPoints, answers };
  } catch (err) {
    console.error("Critical AI Processing Error:", err.message);
    throw err;
  }
}

/**
 * Generate 3-5 quiz questions based on study notes
 */
async function generateQuiz(text, title) {
  const prompt = `Generate 3-5 open-ended quiz questions based on these study notes about "${title}". 
  The questions should test deep understanding, not just definitions.

  Study Notes:
  ${text}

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
  ${text}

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
  generateSummary,
  generateKeyPoints,
  generateSingleAnswer,
  processNotes,
  generateQuiz,
  gradeQuiz,
};
