const { GoogleGenerativeAI } = require("@google/generative-ai");

const askGemini = async (prompt) => {
  try {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey || apiKey === "mock_key_for_now") {
      return "Gemini API key is not configured. Please add a valid GEMINI_API_KEY in .env file.";
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

    const result = await model.generateContent(prompt);
    const response = await result.response;
    return response.text();
  } catch (error) {
    console.error("Gemini API Error:", error.message);
    throw new Error("Failed to get response from Gemini AI. " + error.message);
  }
};

module.exports = { askGemini };