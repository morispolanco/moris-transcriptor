const { GoogleGenAI } = require("@google/genai");

module.exports = async (req, res) => {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method Not Allowed' });
    }
    const { textToAnalyze } = req.body;
    if (!textToAnalyze) {
        return res.status(400).json({ error: 'Falta textToAnalyze' });
    }

    const API_KEY = process.env.API_KEY;
    if (!API_KEY) {
        return res.status(500).json({ error: "La clave API no está configurada en el servidor." });
    }

    try {
        const ai = new GoogleGenAI({ apiKey: API_KEY });
        const prompt = `Analiza la siguiente transcripción en español y extrae las conclusiones clave, decisiones tomadas y puntos de acción. Presenta los resultados en una lista clara y concisa utilizando viñetas. No agregues encabezados o títulos, solo la lista de conclusiones.\n\nTexto a analizar:\n"""\n${textToAnalyze}\n"""`;

        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
        });

        res.status(200).json({ text: response.text });
    } catch (error) {
        console.error("Error en /api/conclusions:", error);
        res.status(500).json({ error: "No se pudieron generar las conclusiones." });
    }
};
