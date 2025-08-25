

// El ayudante para convertir un Blob a una cadena base64 todavía es necesario
// en el cliente para enviar los datos a nuestro nuevo endpoint de backend.
const blobToBase64 = (blob: Blob): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => {
            // El resultado contiene los datos como una URL (data:audio/webm;base64,...)
            // Solo necesitamos la parte base64
            const base64data = (reader.result as string).split(',')[1];
            resolve(base64data);
        };
        reader.onerror = reject;
        reader.readAsDataURL(blob);
    });
};

export async function* transcribeAudio(audioBlob: Blob, options: { diarization: boolean; timestamps: boolean; paragraphSpacing: 'single' | 'double' }): AsyncGenerator<string> {
  try {
    const base64Audio = await blobToBase64(audioBlob);
    
    const response = await fetch('/api/transcribe', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            audio: base64Audio,
            mimeType: audioBlob.type,
            options: options
        })
    });

    if (!response.ok) {
        const errorText = await response.text();
        console.error("Respuesta de error del servidor:", errorText);
        let errorMsg = `Error del servidor: ${response.status}.`;
        try {
            const errorJson = JSON.parse(errorText);
            errorMsg += ` ${errorJson.error || ''}`;
        } catch (e) {
            // El texto de error no era JSON, usar el texto plano si lo hay
            errorMsg += ` ${errorText || "No se pudo leer el detalle del error."}`;
        }
        throw new Error(errorMsg.trim());
    }
    
    if (!response.body) {
        throw new Error("La respuesta del servidor no contiene un cuerpo para leer.");
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    
    while (true) {
        const { done, value } = await reader.read();
        if (done) {
            break;
        }
        yield decoder.decode(value);
    }
  } catch (error) {
    console.error("Error al transcribir audio:", error);
    throw new Error(error instanceof Error ? error.message : "No se pudo generar la transcripción. Revisa la conexión y vuelve a intentarlo.");
  }
};

export const summarizeText = async (textToSummarize: string): Promise<string> => {
  try {
    const response = await fetch('/api/summarize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ textToSummarize })
    });

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({error: "Error desconocido del servidor."}));
        throw new Error(`No se pudo generar el resumen: ${errorData.error}`);
    }

    const data = await response.json();
    return data.text;
  } catch (error) {
    console.error("Error resumiendo texto:", error);
    throw new Error(error instanceof Error ? error.message : "Ocurrió un error al generar el resumen.");
  }
};

export const generateConclusions = async (textToAnalyze: string): Promise<string> => {
    try {
        const response = await fetch('/api/conclusions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ textToAnalyze })
        });
        
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({error: "Error desconocido del servidor."}));
            throw new Error(`No se pudieron generar las conclusiones: ${errorData.error}`);
        }

        const data = await response.json();
        return data.text;
    } catch (error) {
        console.error("Error generando conclusiones con la API:", error);
        throw new Error(error instanceof Error ? error.message : "Ocurrió un error al generar las conclusiones.");
    }
};