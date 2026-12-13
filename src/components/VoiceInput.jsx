
import { useEffect, useRef, useState } from 'react';
import { Mic, MicOff } from 'lucide-react';

export function VoiceInput({ value, onChange }) {
  const recognitionRef = useRef(null);
  const valueRef = useRef(value || '');
  const shouldListenRef = useRef(false);
  const silenceTimerRef = useRef(null);
  const hasDetectedSpeechRef = useRef(false);
  const restartingRef = useRef(false);

  const [listening, setListening] = useState(false);
  const [message, setMessage] = useState('');

  const SpeechRecognition =
    typeof window !== 'undefined'
      ? window.SpeechRecognition || window.webkitSpeechRecognition
      : null;

  const supported = Boolean(SpeechRecognition);

  useEffect(() => {
    valueRef.current = value || '';
  }, [value]);

  const clearSilenceTimer = () => {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
  };

  const stopListening = () => {
    shouldListenRef.current = false;
    restartingRef.current = false;
    clearSilenceTimer();

    if (recognitionRef.current) {
      const recognition = recognitionRef.current;
      recognitionRef.current = null;
      recognition.stop();
    }

    setListening(false);
    setMessage('Click the microphone to start again.');
  };

  const resetSilenceTimer = () => {
    clearSilenceTimer();

    silenceTimerRef.current = setTimeout(() => {
      if (shouldListenRef.current && hasDetectedSpeechRef.current) {
        stopListening();
      }
    }, 5000);
  };

  const startRecognition = () => {
    if (!shouldListenRef.current || !SpeechRecognition) return;

    try {
      const recognition = new SpeechRecognition();

      recognition.lang = 'en-IN';
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        setListening(true);
        setMessage('Listening... Speak now.');
        restartingRef.current = false;
      };

      recognition.onresult = (event) => {
        let spokenText = '';
        let speechDetected = false;

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const transcript = event.results[i][0].transcript;

          if (transcript.trim()) {
            speechDetected = true;
          }

          if (event.results[i].isFinal) {
            spokenText += transcript;
          }
        }

        if (speechDetected) {
          hasDetectedSpeechRef.current = true;
          resetSilenceTimer();
        }

        if (spokenText.trim()) {
          const existingText = valueRef.current;
          const separator = existingText.trim() ? ' ' : '';
          const updatedText =
            existingText + separator + spokenText.trim();

          valueRef.current = updatedText;
          onChange(updatedText);
        }
      };

      recognition.onerror = (event) => {
        if (
          event.error === 'not-allowed' ||
          event.error === 'service-not-allowed'
        ) {
          shouldListenRef.current = false;
          clearSilenceTimer();
          setListening(false);
          setMessage('Microphone permission denied. Please type instead.');
        } else if (event.error === 'network') {
          setMessage('Speech service connection problem.');
        }
      };

      recognition.onend = () => {
        if (recognitionRef.current === recognition) {
          recognitionRef.current = null;
        }

        if (shouldListenRef.current && !restartingRef.current) {
          restartingRef.current = true;

          setTimeout(() => {
            restartingRef.current = false;

            if (shouldListenRef.current) {
              startRecognition();
            }
          }, 300);
        } else if (!shouldListenRef.current) {
          clearSilenceTimer();
          setListening(false);
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      recognitionRef.current = null;
      shouldListenRef.current = false;
      clearSilenceTimer();
      setListening(false);
      setMessage('Could not start the microphone. Please try again.');
    }
  };

  const toggleListening = () => {
    if (!supported) {
      setMessage('Speech recognition is not supported in this browser.');
      return;
    }

    if (shouldListenRef.current) {
      shouldListenRef.current = false;
      restartingRef.current = false;
      clearSilenceTimer();

      if (recognitionRef.current) {
        const recognition = recognitionRef.current;
        recognitionRef.current = null;
        recognition.stop();
      }

      setListening(false);
      setMessage('Voice input stopped.');
      return;
    }

    hasDetectedSpeechRef.current = false;
    shouldListenRef.current = true;
    setMessage('Starting microphone...');
    startRecognition();
  };

  useEffect(() => {
    return () => {
      shouldListenRef.current = false;
      clearSilenceTimer();

      if (recognitionRef.current) {
        recognitionRef.current.onend = null;
        recognitionRef.current.onresult = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.stop();
        recognitionRef.current = null;
      }
    };
  }, []);

  return (
    <div className="absolute bottom-3 right-3 flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={toggleListening}
        disabled={!supported}
        title={listening ? 'Stop voice typing' : 'Start voice typing'}
        aria-label={listening ? 'Stop voice typing' : 'Start voice typing'}
        className={`flex h-10 w-10 items-center justify-center rounded-full shadow-sm transition ${
          listening
            ? 'bg-rose-600 text-white animate-pulse'
            : 'bg-[#0f2942] text-white hover:bg-[#163a5f]'
        } disabled:cursor-not-allowed disabled:opacity-40`}
      >
        {listening ? (
          <MicOff className="h-5 w-5" />
        ) : (
          <Mic className="h-5 w-5" />
        )}
      </button>

      {message && (
        <span
          className="max-w-48 rounded bg-white px-2 py-1 text-xs text-slate-600 shadow"
          role="status"
        >
          {message}
        </span>
      )}

      <span className="sr-only">
        Voice recognition may process audio through your browser
        provider's service.
      </span>
    </div>
  );
}
