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
 * Process notes using a single "Master Prompt" to avoid rate limits
 * and improve consistency/speed.
 */
async function processNotes(text, title) {
  console.log(`🧠 Starting consolidated AI processing for "${title}"...`);

  // Truncate long text to save tokens
  const truncatedText = text.length > 5000 ? text.substring(0, 5000) : text;

  const prompt = `Act as an expert academic tutor. Analyze the following study notes and generate a comprehensive study guide.
  
  Study Notes:
  "${truncatedText}"
  
  Title: "${title}"
  
  Requirements:
  1. SUMMARY: A concise summary of the notes (under 200 words).
  2. KEY_POINTS: A list of 5-7 core concepts or definitions as single sentences.
  3. TWO_MARK: A 2-mark exam answer (2-3 sentences, definition style).
  4. FIVE_MARK: A 5-mark exam answer (Definition, explanation, and numbered key points).
  5. TEN_MARK: A 10-mark exam answer (Detailed explanation, numbered characteristics, applications, and conclusion).

  IMPORTANT: 
  - Do NOT use markdown formatting like ** or ## in the final text strings. 
  - Use plain text for all content.
  - Return ONLY a JSON object with exactly these keys: "summary", "keyPoints", "twoMark", "fiveMark", "tenMark".
  - keyPoints must be an array of strings. Others are plain strings.
  
  Return the RAW JSON only.`;

  try {
    const responseText = await callWithRetry(prompt);
    
    // Attempt to extract JSON from the response (in case AI adds markdown wrappers)
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error("AI did not return valid JSON");
    
    const parsed = JSON.parse(jsonMatch[0]);
    
    // Validate and fall back if fields are missing
    const result = {
      summary: parsed.summary || "Summary generation failed.",
      keyPoints: Array.isArray(parsed.keyPoints) ? parsed.keyPoints : ["Key points unavailable."],
      answers: {
        twoMark: parsed.twoMark || "Generation failed.",
        fiveMark: parsed.fiveMark || "Generation failed.",
        tenMark: parsed.tenMark || "Generation failed."
      }
    };

    console.log(`🎉 Consolidated AI processing complete for "${title}"`);
    return result;
  } catch (err) {
    console.error("Master Prompt Processing Error:", err.message);
    // Fallback if the whole thing fails
    return {
      summary: "AI processing failed due to service limits. Please try again in 1 minute.",
      keyPoints: ["Service temporarily unavailable."],
      answers: {
        twoMark: "Generation failed.",
        fiveMark: "Generation failed.",
        tenMark: "Generation failed."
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
