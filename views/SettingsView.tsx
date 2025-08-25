
import React from 'react';
import { Settings } from '../App';

interface SettingsViewProps {
    theme: 'light' | 'dark';
    onSetTheme: (theme: 'light' | 'dark') => void;
    onClearHistory: () => void;
    settings: Settings;
    onUpdateSettings: (newSettings: Partial<Settings>) => void;
}

const SettingCard: React.FC<{ title: string; description: string; children: React.ReactNode }> = ({ title, description, children }) => (
    <div className="bg-white dark:bg-slate-800 p-6 rounded-lg shadow-md border border-slate-200 dark:border-slate-700">
        <div className="flex flex-col">
            <div>
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">{title}</h3>
                <p className="text-slate-500 dark:text-slate-400 mt-1">{description}</p>
            </div>
            <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-700">
                {children}
            </div>
        </div>
    </div>
);

const ToggleSwitch: React.FC<{ id: string; checked: boolean; onChange: (e: React.ChangeEvent<HTMLInputElement>) => void; disabled?: boolean; }> = ({ id, checked, onChange, disabled }) => (
    <label htmlFor={id} className="relative inline-flex items-center cursor-pointer">
      <input type="checkbox" id={id} className="sr-only peer" checked={checked} onChange={onChange} disabled={disabled} />
      <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-sky-400 dark:peer-focus:ring-sky-600 rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-slate-600 peer-checked:bg-sky-500 peer-disabled:opacity-50 peer-disabled:cursor-not-allowed"></div>
    </label>
);

const SegmentedControl: React.FC<{ value: string; options: {label: string, value: string}[]; onChange: (value: string) => void; }> = ({ value, options, onChange }) => (
    <div className="flex items-center space-x-1 rounded-lg bg-slate-200 dark:bg-slate-700 p-1">
        {options.map(option => (
            <button
                key={option.value}
                onClick={() => onChange(option.value)}
                className={`px-4 py-1 rounded-md text-sm font-semibold transition-colors ${value === option.value ? 'bg-white text-sky-600 shadow-sm dark:bg-slate-900 dark:text-sky-400' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-300/50 dark:hover:bg-slate-600/50'}`}
            >
                {option.label}
            </button>
        ))}
    </div>
);

export default function SettingsView({ theme, onSetTheme, onClearHistory, settings, onUpdateSettings }: SettingsViewProps): React.ReactNode {

  const handleSettingChange = (key: keyof Settings, value: any) => {
    onUpdateSettings({ [key]: value });
  };
    
  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold mb-6 text-slate-900 dark:text-white">Ajustes</h1>
      <div className="space-y-6">
        <SettingCard
            title="Apariencia"
            description="Elige cómo quieres que se vea la aplicación."
        >
            <div className="flex justify-between items-center">
                <span className="text-slate-700 dark:text-slate-300">Tema de la interfaz</span>
                <div className="flex items-center space-x-1 rounded-lg bg-slate-200 dark:bg-slate-700 p-1">
                    <button
                        onClick={() => onSetTheme('light')}
                        className={`px-4 py-1 rounded-md text-sm font-semibold transition-colors ${theme === 'light' ? 'bg-white text-sky-600 shadow-sm' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-300/50 dark:hover:bg-slate-600/50'}`}
                    >
                        <i className="fa-solid fa-sun mr-2"></i>
                        Claro
                    </button>
                    <button
                        onClick={() => onSetTheme('dark')}
                        className={`px-4 py-1 rounded-md text-sm font-semibold transition-colors ${theme === 'dark' ? 'bg-slate-900 text-sky-400 shadow-sm' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-300/50 dark:hover:bg-slate-600/50'}`}
                    >
                        <i className="fa-solid fa-moon mr-2"></i>
                        Oscuro
                    </button>
                </div>
            </div>
        </SettingCard>

        <SettingCard
            title="Opciones de Transcripción"
            description="Configura cómo se generan tus transcripciones. Estos ajustes se aplicarán a todas las nuevas transcripciones."
        >
            <div className="space-y-4">
                <div className="flex justify-between items-center">
                    <label htmlFor="diarization" className="text-slate-700 dark:text-slate-300">
                        Distinguir hablantes
                    </label>
                    <ToggleSwitch 
                        id="diarization" 
                        checked={settings.diarization} 
                        onChange={(e) => handleSettingChange('diarization', e.target.checked)} 
                    />
                </div>
                <div className="flex justify-between items-center">
                     <label htmlFor="timestamps" className={`text-slate-700 dark:text-slate-300 transition-opacity ${!settings.diarization ? 'opacity-50' : ''}`}>
                        Agregar marcas de tiempo
                    </label>
                    <ToggleSwitch 
                        id="timestamps" 
                        checked={settings.timestamps} 
                        onChange={(e) => handleSettingChange('timestamps', e.target.checked)} 
                        disabled={!settings.diarization}
                    />
                </div>
                <div className="flex justify-between items-center">
                    <span className="text-slate-700 dark:text-slate-300">
                        Espaciado de párrafos
                    </span>
                    <SegmentedControl
                        value={settings.paragraphSpacing}
                        onChange={(value) => handleSettingChange('paragraphSpacing', value)}
                        options={[{label: 'Simple', value: 'single'}, {label: 'Doble', value: 'double'}]}
                    />
                </div>
            </div>
        </SettingCard>
        
        <div>
            <h2 className="text-xl font-bold text-red-600 dark:text-red-500 mb-2">Zona de Peligro</h2>
             <div className="bg-red-500/10 dark:bg-red-900/20 p-6 rounded-lg border border-red-500/30 dark:border-red-500/50">
                <div className="flex justify-between items-center">
                    <div>
                        <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Borrar Historial</h3>
                        <p className="text-slate-500 dark:text-slate-400 mt-1">Elimina permanentemente todas tus transcripciones. Esta acción no se puede deshacer.</p>
                    </div>
                    <button
                        onClick={onClearHistory}
                        className="flex-shrink-0 ml-4 bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-4 rounded-lg transition-colors"
                        aria-label="Borrar todo el historial de transcripciones"
                    >
                        <i className="fa-solid fa-trash-can mr-2"></i>
                        Borrar
                    </button>
                </div>
            </div>
        </div>

      </div>
    </div>
  );
}
