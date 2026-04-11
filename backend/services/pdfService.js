const pdfParse = require("pdf-parse");

/**
 * Extract text content from a PDF buffer
 */
async function extractTextFromPDF(buffer) {
  try {
    const data = await pdfParse(buffer);
    const text = data.text.trim();

    if (!text || text.length < 10) {
      throw new Error("PDF appears to contain no readable text");
    }

    return {
      text,
      pages: data.numpages,
      info: data.info,
    };
  } catch (err) {
    console.error("PDF Parse Error:", err.message);
    throw new Error("Failed to extract text from PDF: " + err.message);
  }
}

module.exports = { extractTextFromPDF };
