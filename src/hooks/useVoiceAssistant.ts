import { useCallback, useEffect, useRef, useState } from 'react';

type SpeechRecognitionResult = {
  isFinal: boolean;
  [index: number]: {
    transcript: string;
  };
};

type SpeechRecognitionEvent = {
  resultIndex: number;
  results: SpeechRecognitionResult[];
};

type SpeechRecognitionErrorEvent = {
  error: string;
};

type SpeechRecognitionInstance = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

type BrowserWindow = Window & {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
};

type VoiceAssistantOptions = {
  onCommand: (command: string) => void;
};

export function useVoiceAssistant({
  onCommand,
}: VoiceAssistantOptions) {
  const [isListening, setIsListening] = useState(false);
  const [isSupported, setIsSupported] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState('Sonexa is ready');

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const listeningRef = useRef(false);
  const wakeWordRef = useRef(false);
  const greetedRef = useRef(false);
  const onCommandRef = useRef(onCommand);
  const femaleVoiceRef = useRef<SpeechSynthesisVoice | null>(null);

  useEffect(() => {
    onCommandRef.current = onCommand;
  }, [onCommand]);

  // Load and select a female voice
  useEffect(() => {
    if (!('speechSynthesis' in window)) return;

    const loadFemaleVoice = () => {
      const voices = window.speechSynthesis.getVoices();

      console.log(
        'Available Sonexa voices:',
        voices.map((voice) => ({
          name: voice.name,
          lang: voice.lang,
        }))
      );

      const femaleVoicePatterns =
        /zira|samantha|aria|jenny|susan|ava|michelle|female|google.*female|heera/i;

      const preferredVoice = voices.find(
        (voice) =>
          femaleVoicePatterns.test(voice.name) &&
          voice.lang.toLowerCase().startsWith('en')
      );

      femaleVoiceRef.current = preferredVoice ?? null;

      console.log(
        'Sonexa selected female voice:',
        femaleVoiceRef.current?.name ?? 'No preferred female voice found'
      );
    };

    loadFemaleVoice();

    window.speechSynthesis.addEventListener(
      'voiceschanged',
      loadFemaleVoice
    );

    return () => {
      window.speechSynthesis.removeEventListener(
        'voiceschanged',
        loadFemaleVoice
      );
    };
  }, []);

  // Speak using the selected female voice
  const speak = useCallback((message: string) => {
    if (!('speechSynthesis' in window)) return;

    const speakWithFemaleVoice = () => {
      const voice = femaleVoiceRef.current;

      if (!voice) {
        console.warn(
          'Sonexa: No preferred female English voice is available.'
        );
        return;
      }

      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(message);

      utterance.voice = voice;
      utterance.lang = voice.lang;
      utterance.rate = 0.9;
      utterance.pitch = 1.15;
      utterance.volume = 1;

      window.speechSynthesis.speak(utterance);
    };

    if (femaleVoiceRef.current) {
      speakWithFemaleVoice();
      return;
    }

    // Give Chrome time to load its voices
    window.speechSynthesis.getVoices();

    window.setTimeout(() => {
      if (!femaleVoiceRef.current) {
        console.warn('Sonexa: Female voice is still unavailable.');
        return;
      }

      speakWithFemaleVoice();
    }, 500);
  }, []);

  // Startup greeting
  useEffect(() => {
    if (greetedRef.current) return;

    greetedRef.current = true;

    const timer = window.setTimeout(() => {
      speak('Hello, Master!');
    }, 1200);

    return () => window.clearTimeout(timer);
  }, [speak]);

  // Speech recognition
  useEffect(() => {
    const browserWindow = window as BrowserWindow;

    const SpeechRecognition =
      browserWindow.SpeechRecognition ||
      browserWindow.webkitSpeechRecognition;

    setIsSupported(Boolean(SpeechRecognition));

    if (!SpeechRecognition) return;

    const recognition = new SpeechRecognition();

    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.lang = 'en-US';

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      const result = event.results[event.resultIndex];

      if (!result?.isFinal) return;

      const transcript = result[0].transcript
        .trim()
        .toLowerCase();

      if (!transcript) return;

      console.log('Sonexa heard:', transcript);

      if (!wakeWordRef.current) {
        const normalizedTranscript = transcript
          .replace(/[.,!?]/g, ' ')
          .replace(/\s+/g, ' ')
          .trim();

        const commandAfterWakeWord = normalizedTranscript
          .replace(/^hello\b/i, '')
          .replace(/^sonexa\b/i, '')
          .trim();

        const hasWakeWord =
          /^hello(?:\s+sonexa)?(?:\s|$)/i.test(
            normalizedTranscript
          );

        if (!hasWakeWord) return;

        if (!commandAfterWakeWord) {
          wakeWordRef.current = true;
          setVoiceStatus('Listening for your command...');
          speak('Yes, Master?');
          return;
        }

        wakeWordRef.current = true;
        setVoiceStatus('Processing your command...');
        onCommandRef.current(commandAfterWakeWord);
        return;
      }

      wakeWordRef.current = true;
      setVoiceStatus('Processing your command...');
      onCommandRef.current(transcript);
    };

   recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
  console.error('Sonexa voice error:', event.error);
  console.log('Listening state:', listeningRef.current);

  setVoiceStatus(`Voice error: ${event.error}`);

  if (
    event.error === 'not-allowed' ||
    event.error === 'service-not-allowed'
  ) {
    listeningRef.current = false;
    setIsListening(false);
  }
};

   recognition.onend = () => {
  console.log(
    'Sonexa recognition ended. Listening:',
    listeningRef.current
  );

  if (!listeningRef.current) {
    setIsListening(false);
    return;
  }

  window.setTimeout(() => {
    if (!listeningRef.current) return;

    try {
      recognition.start();
      console.log('Sonexa microphone restarted');
    } catch (error) {
      console.error('Recognition restart failed:', error);
    }
  }, 300);
};

    recognitionRef.current = recognition;

    return () => {
      listeningRef.current = false;
      recognition.stop();
      recognitionRef.current = null;
    };
  }, [speak]);

  // Start microphone
  const startListening = useCallback(() => {
    if (!recognitionRef.current) {
      setVoiceStatus('Speech recognition is not supported');
      return;
    }

    if (listeningRef.current) return;

    try {
      listeningRef.current = true;
      wakeWordRef.current = false;

      recognitionRef.current.start();

      setIsListening(true);
      setVoiceStatus('Listening for "Hello"...');
    } catch (error) {
      listeningRef.current = false;

      console.error('Could not start voice recognition:', error);
      setVoiceStatus('Could not start microphone');
    }
  }, []);

  // Stop microphone
  const stopListening = useCallback(() => {
    listeningRef.current = false;
    wakeWordRef.current = false;

    recognitionRef.current?.stop();

    setIsListening(false);
    setVoiceStatus('Sonexa is ready');
  }, []);

  return {
    isListening,
    isSupported,
    voiceStatus,
    startListening,
    stopListening,
    speak,
  };
}
