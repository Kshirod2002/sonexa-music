import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Capacitor,
  registerPlugin,
  type PluginListenerHandle,
} from '@capacitor/core';

interface MicrophonePermissionPlugin {
  check(): Promise<{ granted: boolean }>;
  request(): Promise<{ granted: boolean }>;
}

const MicrophonePermission =
  registerPlugin<MicrophonePermissionPlugin>('MicrophonePermission');

  interface SonexaVoicePlugin {
  isSupported(): Promise<{
    recognition: boolean;
    textToSpeech: boolean;
    textToSpeechFailed: boolean;
  }>;

  startListening(): Promise<void>;
  stopListening(): Promise<void>;
  stopSpeaking(): Promise<void>;
  speak(options: { message: string }): Promise<void>;

  addListener(
    eventName: 'recognitionResult',
    listener: (data: { transcript: string }) => void
  ): Promise<PluginListenerHandle>;

  addListener(
    eventName: 'recognitionError',
    listener: (data: {
      code: number;
      message: string;
    }) => void
  ): Promise<PluginListenerHandle>;
}

const SonexaVoice =
  registerPlugin<SonexaVoicePlugin>('SonexaVoice');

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
  onCommand: (command: string) => void | Promise<void>;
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
  const onCommandRef = useRef(onCommand);
  // Native Android voice references
  const nativeAndroidRef = useRef(false);
  const nativeListenersReadyRef = useRef(false);
  const nativeHandlesRef = useRef<PluginListenerHandle[]>([]);
  const femaleVoiceRef = useRef<SpeechSynthesisVoice | null>(null);
  const speechRequestIdRef = useRef(0);
  const processingCommandRef = useRef(false);
  const resumeAfterCommandRef = useRef(true);
  const commandResumeTimerRef = useRef<number | null>(null);
  const recognitionRestartTimerRef = useRef<number | null>(null);
  const commandInactivityTimerRef = useRef<number | null>(null);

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

const speak = useCallback((message: string): Promise<void> => {
  if (!message.trim()) return Promise.resolve();

  // Android native TextToSpeech
  if (nativeAndroidRef.current) {
    return (async () => {
      try {
        let ready = false;

        // Wait for Android TextToSpeech initialization.
        for (let attempt = 0; attempt < 10; attempt++) {
          const support = await SonexaVoice.isSupported();

if (support.textToSpeech) {
  ready = true;
  break;
}

if (support.textToSpeechFailed) {
  console.error('Sonexa: Android TextToSpeech initialization failed.');
  return;
}

await new Promise(resolve => setTimeout(resolve, 300));
        }

        if (!ready) {
          console.error('Sonexa: Android TextToSpeech is not ready.');
          return;
        }

        await SonexaVoice.speak({ message });
      } catch (error) {
        console.error('Sonexa native speech error:', error);
      }
    })();
  }

  // Existing browser TextToSpeech fallback
  return new Promise((resolve) => {
    const requestId = ++speechRequestIdRef.current;

    if (!('speechSynthesis' in window)) {
      console.error('Sonexa: Speech synthesis is not supported.');
      resolve();
      return;
    }

    let completed = false;
    let started = false;
    let fallbackTimer: number | null = null;

    const finishSpeaking = () => {
      if (completed) return;

      completed = true;

      if (fallbackTimer !== null) {
        window.clearTimeout(fallbackTimer);
        fallbackTimer = null;
      }

      resolve();
    };

    const speakMessage = () => {
      if (started || completed) return;

      if (requestId !== speechRequestIdRef.current) {
        finishSpeaking();
        return;
      }

      const voices = window.speechSynthesis.getVoices();

      const voice =
        femaleVoiceRef.current ??
        voices.find((item) => item.default) ??
        voices.find((item) => item.lang.toLowerCase().startsWith('en')) ??
        voices[0];

      if (!voice) {
        console.warn('Sonexa: No speech synthesis voice available.');
        finishSpeaking();
        return;
      }

      started = true;

      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(message);

      utterance.voice = voice;
      utterance.lang = voice.lang || 'en-US';
      utterance.rate = 0.9;
      utterance.pitch = 1.15;
      utterance.volume = 1;

      utterance.onend = finishSpeaking;

      utterance.onerror = (event) => {
        console.error('Sonexa speech error:', event.error);
        finishSpeaking();
      };

      fallbackTimer = window.setTimeout(() => {
        console.warn('Sonexa: Speech completion timed out.');
        finishSpeaking();
      }, 10000);

      window.speechSynthesis.speak(utterance);
    };

    if (window.speechSynthesis.getVoices().length > 0) {
      speakMessage();
    } else {
      const handleVoicesChanged = () => {
        window.speechSynthesis.removeEventListener(
          'voiceschanged',
          handleVoicesChanged
        );

        speakMessage();
      };

      window.speechSynthesis.addEventListener(
        'voiceschanged',
        handleVoicesChanged,
        { once: true }
      );

      window.speechSynthesis.getVoices();

      window.setTimeout(() => {
        window.speechSynthesis.removeEventListener(
          'voiceschanged',
          handleVoicesChanged
        );

        if (!completed) {
          speakMessage();
        }
      }, 1500);
    }
  });
}, []);

// Process one voice command, then resume wake-word listening.
const processVoiceCommand = useCallback(async (command: string) => {
  if (processingCommandRef.current) return;

  if (commandInactivityTimerRef.current !== null) {
    window.clearTimeout(commandInactivityTimerRef.current);
    commandInactivityTimerRef.current = null;
  }

  processingCommandRef.current = true;
  wakeWordRef.current = false;
  listeningRef.current = false;

  setIsListening(false);
  setVoiceStatus('Processing your command...');

  // Pause the correct recognition engine.
  if (nativeAndroidRef.current) {
    try {
      await SonexaVoice.stopListening();
    } catch (error) {
      console.error('Could not stop native recognition:', error);
    }
  } else {
    try {
      recognitionRef.current?.stop();
    } catch (error) {
      console.warn('Could not stop browser recognition:', error);
    }
  }

  try {
    await onCommandRef.current(command);
  } catch (error) {
    console.error('Sonexa command processing error:', error);
  } finally {
    processingCommandRef.current = false;

    // Resume wake-word listening after command processing.
    commandResumeTimerRef.current = window.setTimeout(async () => {
      commandResumeTimerRef.current = null;

      if (
        !resumeAfterCommandRef.current ||
        listeningRef.current
      ) {
        return;
      }

      try {
        wakeWordRef.current = false;
        listeningRef.current = true;

        if (nativeAndroidRef.current) {
          await SonexaVoice.startListening();
        } else {
          if (!recognitionRef.current) {
            listeningRef.current = false;
            return;
          }

          recognitionRef.current.start();
        }

        setIsListening(true);
        setVoiceStatus('Listening for "Hello Sonexa"...');
      } catch (error) {
        listeningRef.current = false;
        setIsListening(false);

        console.error('Could not resume voice recognition:', error);
        setVoiceStatus('Could not restart microphone');
      }
    }, 2000);
  }
}, []);

// Speech recognition
useEffect(() => {
  let isActive = true;

  const initializeRecognition = async () => {
    console.log('[Sonexa Debug] Platform detection:', {
  isNative: Capacitor.isNativePlatform(),
  platform: Capacitor.getPlatform(),
});
    // Android native recognition
    if (
      Capacitor.isNativePlatform() &&
      Capacitor.getPlatform() === 'android'
    ) {
      nativeAndroidRef.current = true;

      try {
        const support = await SonexaVoice.isSupported();

        if (!isActive) return;

        if (!support.recognition) {
          setIsSupported(false);
          setVoiceStatus('Android speech recognition is unavailable');
          return;
        }

        const resultHandle = await SonexaVoice.addListener(
          'recognitionResult',
          (data) => {
            if (!isActive) return;

            const transcript = data.transcript.trim();

            if (!transcript) return;

            console.log('Sonexa heard:', transcript);

            const normalizedTranscript = transcript
              .replace(/[.,!?]/g, ' ')
              .replace(/\s+/g, ' ')
              .trim();

            if (processingCommandRef.current) return;

            if (!wakeWordRef.current) {
              const hasWakeWord =
                /^hello\s+sonexa(?:\s|$)/i.test(normalizedTranscript);

              if (!hasWakeWord) return;

              const commandAfterWakeWord = normalizedTranscript
                .replace(/^hello\b/i, '')
                .replace(/^sonexa\b/i, '')
                .trim();

              if (!commandAfterWakeWord) {
                setVoiceStatus('Sonexa is responding...');

                void (async () => {
  try {
                  await SonexaVoice.stopListening();

                  await speak('OK, Master!');

                  if (
                    !isActive ||
                    !listeningRef.current ||
                    !resumeAfterCommandRef.current
                  ) {
                    return;
                  }

                  wakeWordRef.current = true;
                  setVoiceStatus('Listening for your command...');

                  if (commandInactivityTimerRef.current !== null) {
                    window.clearTimeout(
                      commandInactivityTimerRef.current
                    );
                  }

                  commandInactivityTimerRef.current =
                    window.setTimeout(() => {
                      commandInactivityTimerRef.current = null;

                      if (
                        !listeningRef.current ||
                        !resumeAfterCommandRef.current ||
                        processingCommandRef.current
                      ) {
                        return;
                      }

                      wakeWordRef.current = false;
                      setVoiceStatus(
                        'Listening for "Hello Sonexa"...'
                      );

                      void SonexaVoice.startListening();
                    }, 10000);

                 await SonexaVoice.startListening();
  } catch (error) {
    console.error('Sonexa wake-word response error:', error);
    setVoiceStatus('Could not respond to wake word');
  }
})();

                return;
              }

              void processVoiceCommand(commandAfterWakeWord);
              return;
            }

            void processVoiceCommand(normalizedTranscript);
          }
        );

        const errorHandle = await SonexaVoice.addListener(
          'recognitionError',
          (data) => {
            if (!isActive || !listeningRef.current) {
              return;
            }
            console.warn(
              'Sonexa native recognition error:',
              data.message
            );

            setVoiceStatus(`Voice error: ${data.message}`);

           // Android error code 9 means insufficient permission.
if (data.code === 9) {
  listeningRef.current = false;
  wakeWordRef.current = false;

  void SonexaVoice.stopListening().catch(error => {
    console.error('Could not stop Android recognition:', error);
  });

  setIsListening(false);
  setVoiceStatus('Microphone permission denied');
}
          }
        );

        if (!isActive) {
          await resultHandle.remove();
          await errorHandle.remove();
          return;
        }

        nativeHandlesRef.current = [
          resultHandle,
          errorHandle,
        ];

        nativeListenersReadyRef.current = true;

        setIsSupported(true);
        setVoiceStatus('Android voice assistant ready');
      } catch (error) {
        console.error(
          'Sonexa native recognition initialization error:',
          error
        );

        setIsSupported(false);
        setVoiceStatus('Could not initialize Android recognition');
      }

      return;
    }

    // Existing browser recognition fallback
    const browserWindow = window as BrowserWindow;

    const SpeechRecognition =
      browserWindow.SpeechRecognition ||
      browserWindow.webkitSpeechRecognition;

    setIsSupported(Boolean(SpeechRecognition));

    if (!SpeechRecognition) {
      setVoiceStatus('Speech recognition is not supported');
      return;
    }

    const recognition = new SpeechRecognition();

    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.lang = 'en-US';

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      const result = event.results[event.resultIndex];

      if (!result?.isFinal || processingCommandRef.current) return;

      const transcript = result[0].transcript.trim().toLowerCase();

      if (!transcript) return;

      console.log('Sonexa heard:', transcript);

      if (!wakeWordRef.current) {
        const normalizedTranscript = transcript
          .replace(/[.,!?]/g, ' ')
          .replace(/\s+/g, ' ')
          .trim();

        const hasWakeWord =
          /^hello\s+sonexa(?:\s|$)/i.test(normalizedTranscript);

        if (!hasWakeWord) return;

        const commandAfterWakeWord = normalizedTranscript
          .replace(/^hello\b/i, '')
          .replace(/^sonexa\b/i, '')
          .trim();

        if (!commandAfterWakeWord) {
          setVoiceStatus('Sonexa is responding...');

          void (async () => {
            await speak('OK, Master!');

            if (
              listeningRef.current &&
              resumeAfterCommandRef.current &&
              !processingCommandRef.current
            ) {
              wakeWordRef.current = true;
              setVoiceStatus('Listening for your command...');

              if (commandInactivityTimerRef.current !== null) {
                window.clearTimeout(
                  commandInactivityTimerRef.current
                );
              }

              commandInactivityTimerRef.current =
                window.setTimeout(() => {
                  commandInactivityTimerRef.current = null;

                  if (
                    !listeningRef.current ||
                    !resumeAfterCommandRef.current ||
                    processingCommandRef.current
                  ) {
                    return;
                  }

                  wakeWordRef.current = false;
                  setVoiceStatus(
                    'Listening for "Hello Sonexa"...'
                  );
                }, 10000);
            }
          })();

          return;
        }

        void processVoiceCommand(commandAfterWakeWord);
        return;
      }

      void processVoiceCommand(transcript);
    };

    recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      console.error('Sonexa voice error:', event.error);

      setVoiceStatus(`Voice error: ${event.error}`);

      if (
        event.error === 'not-allowed' ||
        event.error === 'service-not-allowed'
      ) {
        resumeAfterCommandRef.current = false;
        listeningRef.current = false;
        wakeWordRef.current = false;

        setIsListening(false);
        setVoiceStatus('Microphone permission denied');
      }
    };

    recognition.onend = () => {
      if (!listeningRef.current || processingCommandRef.current) {
        setIsListening(false);
        return;
      }

      recognitionRestartTimerRef.current = window.setTimeout(() => {
        recognitionRestartTimerRef.current = null;

        if (!listeningRef.current || processingCommandRef.current) {
          return;
        }

        try {
          recognition.start();
        } catch (error) {
          console.error('Recognition restart failed:', error);
        }
      }, 300);
    };

    recognitionRef.current = recognition;

    if (isActive) {
      setVoiceStatus('Browser voice assistant ready');
    }
  };

  void initializeRecognition();

  return () => {
    isActive = false;

    if (recognitionRestartTimerRef.current !== null) {
      window.clearTimeout(recognitionRestartTimerRef.current);
      recognitionRestartTimerRef.current = null;
    }

    if (nativeAndroidRef.current) {
  nativeListenersReadyRef.current = false;

  void SonexaVoice.stopListening().catch(error => {
    console.error('Native recognition cleanup error:', error);
  });
  void SonexaVoice.stopSpeaking().catch(error => {
  console.error('Native speech cleanup error:', error);
});

  nativeHandlesRef.current.forEach(handle => {
    void handle.remove().catch(error => {
      console.error('Native listener cleanup error:', error);
    });
  });

  nativeHandlesRef.current = [];
} else {
      recognitionRef.current?.stop();
      recognitionRef.current = null;
    }
  };
}, [speak, processVoiceCommand]);

  // Start microphone
const startListening = useCallback(async () => {
  if (listeningRef.current) return;

  resumeAfterCommandRef.current = true;

  if (nativeAndroidRef.current) {
    if (!nativeListenersReadyRef.current) {
      setVoiceStatus('Android voice assistant is not ready');
      return;
    }

    try {
      listeningRef.current = true;
      wakeWordRef.current = false;

      await SonexaVoice.startListening();

      setIsListening(true);
      setVoiceStatus('Listening for "Hello Sonexa"...');
    } catch (error) {
      listeningRef.current = false;

      console.error('Could not start Android recognition:', error);
      setVoiceStatus('Could not start microphone');
    }

    return;
  }

  if (!recognitionRef.current) {
    setVoiceStatus('Speech recognition is not supported');
    return;
  }

  try {
    listeningRef.current = true;
    wakeWordRef.current = false;

    recognitionRef.current.start();

    setIsListening(true);
    setVoiceStatus('Listening for "Hello Sonexa"...');
  } catch (error) {
    listeningRef.current = false;

    console.error('Could not start voice recognition:', error);
    setVoiceStatus('Could not start microphone');
  }
}, []);

  // Automatically initialize Android voice assistant.
  useEffect(() => {
    if (
      !Capacitor.isNativePlatform() ||
      Capacitor.getPlatform() !== 'android'
    ) {
      return;
    }

    let isActive = true;

    const initializeVoiceAssistant = async () => {
      try {
        setVoiceStatus('Checking microphone permission...');

        let permission = await MicrophonePermission.check();

        if (!isActive) return;

        if (!permission.granted) {
          setVoiceStatus('Requesting microphone permission...');

          permission = await MicrophonePermission.request();
        }

        if (!isActive) return;

        if (!permission.granted) {
          setVoiceStatus('Microphone permission denied');
          return;
        }

       // Wait for native recognition listeners to initialize.
let attempts = 0;

while (
  !nativeListenersReadyRef.current &&
  isActive &&
  attempts < 50
) {
  await new Promise(resolve => setTimeout(resolve, 100));
  attempts++;
}

if (!isActive) return;

if (!nativeListenersReadyRef.current) {
  setVoiceStatus('Android voice assistant initialization timed out');
  return;
}
        if (
          !isActive ||
          !resumeAfterCommandRef.current
        ) {
          return;
        }

        // Native Android TextToSpeech greeting.
        await speak('Hello, Master!');

        if (
          isActive &&
          resumeAfterCommandRef.current &&
          nativeListenersReadyRef.current
        ) {
          await startListening();
        }
      } catch (error) {
        console.error('Android voice initialization error:', error);
        setVoiceStatus('Could not initialize voice assistant');
      }
    };

    void initializeVoiceAssistant();

    return () => {
      isActive = false;
    };
  }, [startListening, speak]);

// Stop microphone
const stopListening = useCallback(() => {
  resumeAfterCommandRef.current = false;

  // Clear pending timers.
  if (commandResumeTimerRef.current !== null) {
    window.clearTimeout(commandResumeTimerRef.current);
    commandResumeTimerRef.current = null;
  }

  if (commandInactivityTimerRef.current !== null) {
    window.clearTimeout(commandInactivityTimerRef.current);
    commandInactivityTimerRef.current = null;
  }

  if (recognitionRestartTimerRef.current !== null) {
    window.clearTimeout(recognitionRestartTimerRef.current);
    recognitionRestartTimerRef.current = null;
  }

  // Invalidate pending browser speech requests.
  speechRequestIdRef.current += 1;

  listeningRef.current = false;
  wakeWordRef.current = false;
  processingCommandRef.current = false;

  if (nativeAndroidRef.current) {
  void SonexaVoice.stopListening().catch(error => {
    console.error('Could not stop Android recognition:', error);
  });

  void SonexaVoice.stopSpeaking().catch(error => {
    console.error('Could not stop Android speech:', error);
  });
} else {
    // Stop existing browser recognition and speech.
    recognitionRef.current?.stop();

    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }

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
