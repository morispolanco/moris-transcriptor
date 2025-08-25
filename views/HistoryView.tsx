import React from 'react';
import { Transcription } from '../types';

interface HistoryViewProps {
  history: Transcription[];
  onView: (transcription: Transcription) => void;
  onDelete: (id: string) => void;
}

const HistoryItem: React.FC<{ transcription: Transcription; onView: () => void; onDelete: () => void; }> = ({ transcription, onView, onDelete }) => {
    const handleDeleteClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        if(window.confirm("¿Estás seguro de que quieres eliminar esta transcripción?")) {
            onDelete();
        }
    };
    
    return (
        <div onClick={onView} className="bg-white dark:bg-slate-800 rounded-lg p-4 flex items-center space-x-4 cursor-pointer hover:bg-slate-100/50 dark:hover:bg-slate-700/50 transition-colors duration-200 group border border-slate-200 dark:border-slate-700">
            <img src={transcription.source.thumbnail} alt={transcription.source.title} className="w-32 h-20 object-cover rounded flex-shrink-0" />
            <div className="flex-grow overflow-hidden">
                <h3 className="text-lg font-semibold text-slate-800 dark:text-white truncate group-hover:text-sky-600 dark:group-hover:text-sky-400">{transcription.source.title}</h3>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                    {new Date(transcription.createdAt).toLocaleDateString('es-ES', { year: 'numeric', month: 'long', day: 'numeric' })}
                </p>
                <p className="text-sm text-slate-400 dark:text-slate-500 mt-1 italic truncate">
                    {transcription.transcript.substring(0, 100)}...
                </p>
            </div>
            <button onClick={handleDeleteClick} className="ml-4 p-2 text-slate-400 hover:text-red-500 rounded-full hover:bg-slate-200 dark:text-slate-500 dark:hover:bg-slate-700 transition-colors duration-200 flex-shrink-0 opacity-50 group-hover:opacity-100">
                <i className="fa-solid fa-trash-can"></i>
            </button>
        </div>
    );
};


export default function HistoryView({ history, onView, onDelete }: HistoryViewProps): React.ReactNode {
  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold mb-6 text-slate-900 dark:text-white">Historial de Transcripciones</h1>
      {history.length === 0 ? (
        <div className="text-center bg-white dark:bg-slate-800 p-8 rounded-lg border border-slate-200 dark:border-slate-700">
          <i className="fa-solid fa-history text-4xl text-slate-400 dark:text-slate-500 mb-4"></i>
          <h2 className="text-xl font-semibold text-slate-700 dark:text-slate-300">No hay transcripciones</h2>
          <p className="text-slate-500 dark:text-slate-400 mt-2">
            Crea una nueva transcripción desde la página de inicio para verla aquí.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {history.map(t => (
            <HistoryItem 
                key={t.id} 
                transcription={t} 
                onView={() => onView(t)} 
                onDelete={() => onDelete(t.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}