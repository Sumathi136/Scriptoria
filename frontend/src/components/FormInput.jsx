import { Mic, MicOff, Square, Volume2 } from 'lucide-react';
import { useRef, useState } from 'react';

export default function FormInput({
  label,
  name,
  type = 'text',
  value,
  onChange,
  placeholder,
  required = false,
  error,
  helperText,
  rows = 4,
  options = [],
  className = '',
  enableVoice = false,
  enableSpeak = false,
  ...props
}) {
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const recognitionRef = useRef(null);

  const showSpeak = (enableVoice || enableSpeak) && (type === 'text' || type === 'textarea') && !props.disabled;
  const showListen = enableVoice && (type === 'text' || type === 'textarea') && !props.disabled;
  const isTextField = showSpeak || showListen;

  const handleToggleDictation = () => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert('Speech recognition is not supported in this browser. Try Chrome or Edge.');
      return;
    }

    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    recognition.continuous = false;

    recognition.onresult = (event) => {
      const transcript = Array.from(event.results)
        .map((r) => r[0].transcript)
        .join(' ')
        .trim();
      if (transcript && onChange) {
        const nextVal = value ? `${value} ${transcript}` : transcript;
        onChange({ target: { name, value: nextVal } });
      }
    };
    recognition.onend = () => setListening(false);
    recognition.onerror = () => setListening(false);

    recognitionRef.current = recognition;
    setListening(true);
    recognition.start();
  };

  const handleToggleSpeak = () => {
    if (!('speechSynthesis' in window)) {
      alert('Text-to-speech is not supported in this browser.');
      return;
    }
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    const text = String(value || '').trim();
    if (!text) return;

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const baseClasses =
    'w-full rounded-xl border bg-zinc-950/80 px-4 py-2.5 text-sm text-zinc-100 placeholder-zinc-500 transition-colors focus:outline-none focus:ring-2 focus:ring-amber-500/40 ' +
    (error ? 'border-rose-500/60 focus:border-rose-500' : 'border-zinc-800 focus:border-amber-500');

  return (
    <div className={`space-y-1.5 ${className}`}>
      {(label || isTextField) && (
        <div className="flex items-center justify-between gap-2">
          {label ? (
            <label htmlFor={name} className="block text-sm font-medium text-zinc-300">
              {label} {required && <span className="text-amber-500">*</span>}
            </label>
          ) : (
            <span />
          )}

          {isTextField && (
            <div className="flex items-center gap-2">
              {showSpeak && (
                <button
                  type="button"
                  onClick={handleToggleDictation}
                  title={listening ? 'Stop voice input' : 'Speak to type'}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                    listening
                      ? 'bg-rose-500/20 border-rose-500/50 text-rose-300 animate-pulse'
                      : 'bg-zinc-900 border-zinc-700 text-zinc-200 hover:border-amber-500/50 hover:text-amber-300'
                  }`}
                >
                  {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4 text-amber-400" />}
                  <span>{listening ? 'Stop' : 'Speak'}</span>
                </button>
              )}
              {showListen && String(value || '').trim().length > 0 && (
                <button
                  type="button"
                  onClick={handleToggleSpeak}
                  title={speaking ? 'Stop reading aloud' : 'Read aloud'}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                    speaking
                      ? 'bg-amber-500/20 border-amber-500/50 text-amber-300'
                      : 'bg-zinc-900 border-zinc-700 text-zinc-200 hover:border-amber-500/50 hover:text-amber-300'
                  }`}
                >
                  {speaking ? <Square className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-amber-400" />}
                  <span>{speaking ? 'Stop' : 'Listen'}</span>
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {type === 'textarea' ? (
        <textarea
          id={name}
          name={name}
          rows={rows}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          required={required}
          className={baseClasses}
          {...props}
        />
      ) : type === 'select' ? (
        <select
          id={name}
          name={name}
          value={value}
          onChange={onChange}
          required={required}
          className={baseClasses}
          {...props}
        >
          {options.map((opt) => {
            const val = typeof opt === 'string' ? opt : opt.value;
            const lbl = typeof opt === 'string' ? opt : opt.label;
            return (
              <option key={val} value={val} className="bg-zinc-900 text-zinc-100">
                {lbl}
              </option>
            );
          })}
        </select>
      ) : (
        <input
          id={name}
          name={name}
          type={type}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          required={required}
          className={baseClasses}
          {...props}
        />
      )}

      {helperText && !error && <p className="text-xs text-zinc-500">{helperText}</p>}
      {error && <p className="text-xs text-rose-400">{error}</p>}
    </div>
  );
}
