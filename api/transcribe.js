const { GoogleGenAI } = require("@google/genai");

module.exports = async (req, res) => {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method Not Allowed' });
    }

    const { audio, mimeType, options } = req.body;
    
    if (!audio || !mimeType || !options) {
        return res.status(400).json({ error: 'Faltan parámetros requeridos en el cuerpo: audio, mimeType, options' });
    }
    
    const API_KEY = process.env.API_KEY;
    if (!API_KEY) {
        return res.status(500).json({ error: "La clave API para Google GenAI no está configurada en el servidor." });
    }

    try {
        const ai = new GoogleGenAI({ apiKey: API_KEY });

        const audioPart = { inlineData: { mimeType, data: audio } };

        let prompt = "Transcribe el siguiente audio a texto en español.";
        const instructions = [];
        if (options.diarization && options.timestamps) {
            instructions.push("Identifica y distingue a los diferentes hablantes. Para cada turno de palabra, incluye una marca de tiempo al inicio con el formato [MM:SS] y luego la etiqueta del hablante, por ejemplo: '[00:12] [Hablante 1]'.");
        } else if (options.diarization) {
            instructions.push("Identifica y distingue a los diferentes hablantes, etiquetando a cada uno, por ejemplo: '[Hablante 1]'. No incluyas marcas de tiempo.");
        } else if (options.timestamps) {
            instructions.push("Agrega marcas de tiempo al inicio de los párrafos o cambios de tema con el formato [MM:SS].");
        }
        if (options.paragraphSpacing === 'double') {
            instructions.push("Formatea la transcripción en párrafos bien diferenciados para mejorar la legibilidad, separando cada párrafo con una línea en blanco (doble salto de línea).");
        } else {
            instructions.push("Formatea la transcripción en párrafos bien diferenciados para mejorar la legibilidad, usando un único salto de línea entre párrafos.");
        }
        instructions.push("No incluyas comentarios adicionales, solo el texto transcrito.");
        prompt += " " + instructions.join(" ");

        const textPart = { text: prompt };

        const responseStream = await ai.models.generateContentStream({
            model: "gemini-2.5-flash",
            contents: { parts: [audioPart, textPart] },
        });

        res.setHeader('Content-Type', 'text/plain; charset=utf-8');
        res.setHeader('X-Content-Type-Options', 'nosniff');

        for await (const chunk of responseStream) {
            res.write(chunk.text);
        }
        
        res.end();

    } catch (error) {
        console.error("Error en /api/transcribe:", error);
        if (!res.headersSent) {
            res.status(500).json({ error: "No se pudo procesar la transcripción." });
        } else {
            res.end();
        }
    }
};
