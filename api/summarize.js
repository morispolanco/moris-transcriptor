const { GoogleGenAI } = require("@google/genai");

module.exports = async (req, res) => {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method Not Allowed' });
    }
    const { textToSummarize } = req.body;
    if (!textToSummarize) {
        return res.status(400).json({ error: 'Falta textToSummarize' });
    }

    const API_KEY = process.env.API_KEY;
    if (!API_KEY) {
        return res.status(500).json({ error: "La clave API no está configurada en el servidor." });
    }

    try {
        const ai = new GoogleGenAI({ apiKey: API_KEY });
        const prompt = `Resume el siguiente texto en español. El resumen debe ser conciso, claro y capturar las ideas principales y los puntos clave. Estructura el resumen en uno o más párrafos, separados por una línea en blanco (doble salto de línea), para una buena legibilidad. No agregues encabezados o títulos, solo el texto del resumen.\n\nTexto a resumir:\n"""\n${textToSummarize}\n"""`;

        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
        });
    
        res.status(200).json({ text: response.text });
    } catch (error) {
        console.error("Error en /api/summarize:", error);
        res.status(500).json({ error: "No se pudo generar el resumen." });
    }
};
