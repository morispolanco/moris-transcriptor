
import React, { useState, useRef, useEffect } from 'react';
import { Transcription, ProcessState, SourceInfo } from '../types';
import { transcribeAudio } from '../services/geminiService';
import { Settings } from '../App';

interface HomeViewProps {
  onTranscriptionStart: (transcription: Transcription) => void;
  settings: Settings;
}

interface LoaderProps {
    text: string;
    progress: number;
    onPause?: () => void;
    onCancel?: () => void;
}

const Loader: React.FC<LoaderProps> = ({ text, progress, onPause, onCancel }) => (
    <div className="flex flex-col items-center justify-center space-y-4 p-8 w-full">
        <svg className="animate-spin h-8 w-8 text-sky-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
        <p className="text-lg text-slate-700 dark:text-slate-300">{text}</p>
        
        <div className="w-full max-w-md mt-2">
            <div className="flex justify-between mb-1">
                <span className="text-base font-medium text-sky-700 dark:text-white">Progreso</span>
                <span className="text-sm font-medium text-sky-700 dark:text-white">{Math.round(progress)}%</span>
            </div>
            <div className="w-full bg-slate-200 rounded-full h-2.5 dark:bg-slate-700">
                <div className="bg-sky-600 h-2.5 rounded-full transition-all duration-500" style={{width: `${progress}%`}}></div>
            </div>
        </div>
        
        {onPause && onCancel && (
            <div className="flex items-center space-x-4 mt-6">
                <button 
                    onClick={onPause}
                    className="flex items-center justify-center px-5 py-2 font-semibold rounded-lg bg-sky-600 hover:bg-sky-500 text-white transition-colors duration-200"
                    aria-label="Pausar transcripción y guardar progreso"
                >
                    <i className="fa-solid fa-pause mr-2"></i>
                    Pausar y Guardar
                </button>
                <button
                    onClick={onCancel}
                    className="flex items-center justify-center px-5 py-2 font-semibold rounded-lg bg-slate-300 hover:bg-slate-400/50 text-slate-800 dark:bg-slate-700 dark:hover:bg-slate-600 dark:text-slate-200 transition-colors duration-200"
                    aria-label="Cancelar transcripción"
                >
                    <i className="fa-solid fa-times mr-2"></i>
                    Cancelar
                </button>
            </div>
        )}
    </div>
);

const FileUpload: React.FC<{ onFileSelect: (file: File) => void }> = ({ onFileSelect }) => {
    const [isDragging, setIsDragging] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);

    const handleDragEnter = (e: React.DragEvent<HTMLDivElement>) => { e.preventDefault(); e.stopPropagation(); setIsDragging(true); };
    const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => { e.preventDefault(); e.stopPropagation(); setIsDragging(false); };
    const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => { e.preventDefault(); e.stopPropagation(); };
    
    const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            onFileSelect(e.dataTransfer.files[0]);
            e.dataTransfer.clearData();
        }
    };
    
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
            onFileSelect(e.target.files[0]);
        }
    };
    
    const handleClick = () => {
        inputRef.current?.click();
    };

    return (
        <div 
            onDragEnter={handleDragEnter} 
            onDragLeave={handleDragLeave}
            onDragOver={handleDragOver}
            onDrop={handleDrop}
            onClick={handleClick}
            className={`w-full border-2 border-dashed rounded-xl p-8 sm:p-12 text-center cursor-pointer transition-colors duration-300
                ${isDragging ? 'border-sky-500 bg-slate-200/50 dark:bg-slate-800/50' : 'border-slate-400 hover:border-sky-500 bg-slate-200 dark:bg-slate-800 dark:border-slate-700 dark:hover:border-slate-500'}`}
        >
            <input 
                ref={inputRef}
                type="file"
                onChange={handleChange}
                accept="audio/*"
                className="hidden"
            />
            <div className="flex flex-col items-center justify-center space-y-4 text-slate-500 dark:text-slate-400 pointer-events-none">
                <i className="fa-solid fa-cloud-arrow-up text-5xl text-slate-400 dark:text-slate-500"></i>
                <p className="text-lg font-semibold text-slate-700 dark:text-slate-300">
                    Arrastra y suelta un archivo de audio aquí
                </p>
                <p className="text-slate-600 dark:text-slate-400">o</p>
                <p className="bg-sky-600 text-white font-bold py-2 px-4 rounded-lg">
                    Selecciona un archivo
                </p>
                <p className="text-sm text-slate-400 dark:text-slate-500 mt-2">MP3, WAV, M4A, etc.</p>
            </div>
        </div>
    );
};

const getAudioDuration = (file: File): Promise<number> => {
    return new Promise((resolve) => {
        const audio = document.createElement('audio');
        audio.preload = 'metadata';
        audio.onloadedmetadata = () => {
            resolve(audio.duration);
            URL.revokeObjectURL(audio.src);
        };
        audio.src = URL.createObjectURL(file);
    });
};

export default function HomeView({ onTranscriptionStart, settings }: HomeViewProps): React.ReactNode {
  const [status, setStatus] = useState<ProcessState>(ProcessState.IDLE);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const timerRef = useRef<number | null>(null);
  const transcriptionController = useRef({ isAborted: false, reason: null as 'pause' | 'cancel' | null });

  useEffect(() => {
    // Cleanup timer on component unmount
    return () => {
        if (timerRef.current) {
            clearInterval(timerRef.current);
        }
    };
  }, []);

  const cleanupTimer = () => {
    if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
    }
  };

  const handleFileUpload = async (file: File) => {
    if (!file) {
        setError("No se seleccionó ningún archivo.");
        return;
    }
    if (!file.type.startsWith('audio/')) {
        setError("Por favor, sube un archivo de audio válido (ej. MP3, WAV, WEBM).");
        setStatus(ProcessState.ERROR);
        return;
    }
    
    setError(null);
    setStatus(ProcessState.TRANSCRIBING);
    setProgress(5);

    const duration = await getAudioDuration(file);
    const estimatedProcessingTime = Math.max(15, Math.ceil(duration / 3.5)) * 1000;

    const audioDurationMinutes = Math.floor(duration / 60);
    const audioDurationSeconds = Math.floor(duration % 60);

    const fileSourceInfo: SourceInfo = {
        id: crypto.randomUUID(),
        title: file.name,
        thumbnail: `https://placehold.co/480x270/0f172a/94a3b8?text=${encodeURIComponent('Audio')}`,
        duration: `${String(audioDurationMinutes).padStart(2, '0')}:${String(audioDurationSeconds).padStart(2, '0')}`
    };
    
    transcriptionController.current = { isAborted: false, reason: null };
    let accumulatedTranscript = '';

    cleanupTimer();

    const progressStartTime = Date.now();
    timerRef.current = window.setInterval(() => {
        const elapsedTime = Date.now() - progressStartTime;
        const simulatedProgress = (elapsedTime / estimatedProcessingTime) * 90;
        setProgress(5 + Math.min(90, simulatedProgress));
    }, 250);

    try {
        const stream = transcribeAudio(file, settings);
        for await (const chunk of stream) {
            if (transcriptionController.current.isAborted) {
                break;
            }
            accumulatedTranscript += chunk;
        }

        cleanupTimer();

        const { reason } = transcriptionController.current;

        if (reason === 'pause') {
            const partialTranscription: Transcription = {
                id: crypto.randomUUID(),
                source: fileSourceInfo,
                transcript: accumulatedTranscript,
                createdAt: new Date().toISOString(),
            };
            onTranscriptionStart(partialTranscription);
        } else if (reason === 'cancel') {
            handleReset();
        } else {
            setProgress(100);
            const finalTranscription: Transcription = {
                id: crypto.randomUUID(),
                source: fileSourceInfo,
                transcript: accumulatedTranscript,
                createdAt: new Date().toISOString(),
            };
            setStatus(ProcessState.DONE);
            
            setTimeout(() => {
                onTranscriptionStart(finalTranscription);
            }, 500);
        }
    } catch (err) {
        cleanupTimer();
        setError(err instanceof Error ? err.message : 'Ocurrió un error desconocido durante la transcripción.');
        setStatus(ProcessState.ERROR);
        setProgress(0);
    }
  };

  const handlePause = () => {
    transcriptionController.current = { isAborted: true, reason: 'pause' };
    cleanupTimer();
  };

  const handleCancel = () => {
    transcriptionController.current = { isAborted: true, reason: 'cancel' };
    cleanupTimer();
  };

  const handleReset = () => {
    setStatus(ProcessState.IDLE);
    setError(null);
    setProgress(0);
    cleanupTimer();
  };

  const isLoading = status === ProcessState.TRANSCRIBING;

  const renderContent = () => {
    if (isLoading) {
      return <Loader text="Transcribiendo audio con IA..." progress={progress} onPause={handlePause} onCancel={handleCancel} />;
    }
    
    return (
      <>
        <h1 className="text-4xl md:text-5xl font-extrabold text-slate-900 dark:text-white mb-2">
          Transforma audio en texto
        </h1>
        <p className="text-lg text-slate-600 dark:text-slate-400 mb-8">
          Sube un archivo de audio para obtener una transcripción real generada por IA.
        </p>
        <div className="w-full">
            <FileUpload onFileSelect={handleFileUpload} />
        </div>
      </>
    );
  };
  
  return (
    <div className="flex flex-col items-center justify-center text-center">
      <div className="max-w-3xl w-full">
        {renderContent()}
        {status === ProcessState.ERROR && error && (
          <div className="mt-4 bg-red-100 dark:bg-red-900/50 border border-red-400 dark:border-red-700 text-red-700 dark:text-red-300 px-4 py-3 rounded-lg text-left" role="alert">
            <div className="flex justify-between items-center">
                <div>
                    <strong className="font-bold">Error: </strong>
                    <span className="block sm:inline">{error}</span>
                </div>
                <button onClick={handleReset} className="ml-4 px-3 py-1 text-sm bg-red-600 hover:bg-red-500 text-white rounded">Intentar de nuevo</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
