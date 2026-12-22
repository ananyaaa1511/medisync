const { GoogleGenerativeAI } = require('@google/generative-ai');

// Same specialty list that doctors register with, so every recommendation can match a doctor
const { SPECIALTIES, DEFAULT_SPECIALTY } = require('../config/specialties');

// Initialize Gemini
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// AI Symptom Analyzer
const analyzeSymptoms = async (req, res) => {
    
    try {
        const { symptoms } = req.body || {};

        // 1. Validate that symptoms were provided
        if (!symptoms || typeof symptoms !== 'string' || symptoms.trim().length === 0) {
            return res.status(400).json({ 
                message: 'Please describe your symptoms first.' 
            });
        }

        if (symptoms.length > 1000) {
            return res.status(400).json({ 
                message: 'Please limit your description to 1000 characters.' 
            });
        }

        // 2. Build AI prompt instructing model to behave as a healthcare information assistant
        const prompt = `You are a medical AI health information assistant. Analyze the following patient symptoms.
        
        Symptoms: "${symptoms}"

        Please provide a structured analysis in the following JSON format ONLY:
        {
            "possibleConditions": ["Condition A", "Condition B", "Condition C"],
            "recommendedSpecialty": "Must be exactly one of: ${SPECIALTIES.join(', ')}",
            "advice": ["Self-care advice 1", "Self-care advice 2"],
            "warningSigns": ["Emergency warning sign 1", "Emergency warning sign 2"],
            "disclaimer": "This information is for educational purposes only and is not a medical diagnosis. Please consult a qualified healthcare professional."
        }

        Rules:
        - Analyze the symptoms provided.
        - Give 2-4 possible causes/conditions. Use non-definitive language like "Possible causes may include...".
        - Recommend an appropriate medical specialty.
        - Give general self-care guidance where appropriate.
        - Identify warning signs that require urgent medical attention.
        - Clearly state that the result is not a medical diagnosis.
        - Encourage the user to consult a qualified healthcare professional.
        - Do NOT make definitive diagnostic statements.
        - Do NOT prescribe prescription medications or give dangerous medical instructions.
        - Return ONLY valid JSON. No markdown code blocks, no other text.`;

        // 3. Get model and call Gemini
        const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

        const result = await model.generateContent(prompt);
        const response = result.response;
        let text = response.text();

        // Clean JSON formatting from markdown response
        text = text.replace(/```json/g, '').replace(/```/g, '').trim();

        // 4. Parse response safely
        let analysis;
        try {
            analysis = JSON.parse(text);
        } catch (parseError) {
            console.error("JSON Parsing failed for Gemini output:", text);
            return res.status(200).json({
                possibleConditions: ["Unable to parse conditions"],
                recommendedSpecialty: DEFAULT_SPECIALTY,
                advice: ["Rest and hydrate", "Consult a doctor for detailed analysis"],
                warningSigns: ["Any severe or worsening symptoms require immediate care"],
                disclaimer: "This information is for educational purposes only and is not a medical diagnosis."
            });
        }

       if (!SPECIALTIES.includes(analysis.recommendedSpecialty)) {
    analysis.recommendedSpecialty = DEFAULT_SPECIALTY;
}
res.status(200).json(analysis);

    } catch (error) {
        console.error('Gemini API Error:', error);
        
        if (error.message.includes('API key')) {
            return res.status(500).json({ 
                message: 'AI service configuration error. Please check API key.' 
            });
        }
        
        res.status(500).json({ 
            message: 'Unable to analyze symptoms right now. Please try again.'
        });
    }
};

module.exports = { analyzeSymptoms };