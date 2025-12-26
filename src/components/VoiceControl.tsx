import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Mic, MicOff, Volume2, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

interface VoiceControlProps {
  onCommand: (command: 'start' | 'stop' | 'pause' | 'reset' | 'status' | 'help') => void;
  isTimerRunning: boolean;
  currentStats?: {
    streak: number;
    sessionsToday: number;
    focusMinutes: number;
  };
}

export const VoiceControl = ({ onCommand, isTimerRunning, currentStats }: VoiceControlProps) => {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isSupported, setIsSupported] = useState(true);
  const [useElevenLabs, setUseElevenLabs] = useState(true);
  const recognitionRef = useRef<any>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    // Check if speech recognition is supported
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setIsSupported(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    recognition.onstart = () => {
      setIsListening(true);
      setTranscript('');
    };

    recognition.onresult = (event) => {
      const current = event.resultIndex;
      const result = event.results[current];
      const text = result[0].transcript.toLowerCase();
      setTranscript(text);

      if (result.isFinal) {
        processCommand(text);
      }
    };

    recognition.onerror = (event) => {
      console.error('Speech recognition error:', event.error);
      setIsListening(false);
      if (event.error === 'not-allowed') {
        toast.error('Microphone access denied. Please enable microphone permissions.');
      }
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;

    return () => {
      recognition.stop();
    };
  }, []);

  // ElevenLabs TTS function - Direct API call
  const speakWithElevenLabs = useCallback(async (text: string) => {
    try {
      setIsSpeaking(true);
      
      const ELEVENLABS_API_KEY = import.meta.env.VITE_ELEVENLABS_API_KEY;
      const VOICE_ID = import.meta.env.VITE_ELEVENLABS_VOICE_ID || 'EXAVITQu4vr4xnSDxMaL';

      if (!ELEVENLABS_API_KEY) {
        console.warn('ElevenLabs API key not found, using browser TTS');
        speakWithBrowser(text);
        return;
      }

      const response = await fetch(
        `https://api.elevenlabs.io/v1/text-to-speech/${VOICE_ID}`,
        {
          method: 'POST',
          headers: {
            'Accept': 'audio/mpeg',
            'xi-api-key': ELEVENLABS_API_KEY,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            text,
            model_id: 'eleven_monolingual_v1',
            voice_settings: {
              stability: 0.5,
              similarity_boost: 0.75,
            },
          }),
        }
      );

      if (!response.ok) {
        throw new Error(`ElevenLabs API error: ${response.status}`);
      }

      const audioBlob = await response.blob();
      const audioUrl = URL.createObjectURL(audioBlob);
      
      if (audioRef.current) {
        audioRef.current.pause();
        URL.revokeObjectURL(audioRef.current.src);
      }
      
      const audio = new Audio(audioUrl);
      audioRef.current = audio;
      
      audio.onended = () => {
        setIsSpeaking(false);
        URL.revokeObjectURL(audioUrl);
      };
      audio.onerror = () => {
        console.error('Audio playback error');
        setIsSpeaking(false);
        URL.revokeObjectURL(audioUrl);
      };
      
      await audio.play();
    } catch (error) {
      console.error('ElevenLabs TTS failed, falling back to browser TTS:', error);
      speakWithBrowser(text);
    }
  }, []);

  // Browser TTS fallback
  const speakWithBrowser = useCallback((text: string) => {
    if ('speechSynthesis' in window) {
      setIsSpeaking(true);
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1;
      utterance.pitch = 1;
      utterance.onend = () => setIsSpeaking(false);
      speechSynthesis.speak(utterance);
    }
  }, []);

  // Main speak function
  const speak = useCallback((text: string) => {
    if (useElevenLabs) {
      speakWithElevenLabs(text);
    } else {
      speakWithBrowser(text);
    }
  }, [useElevenLabs, speakWithElevenLabs, speakWithBrowser]);

  const processCommand = useCallback((text: string) => {
    setIsProcessing(true);

    setTimeout(() => {
      if (text.includes('start') || text.includes('begin') || text.includes('focus')) {
        onCommand('start');
        speak('Starting focus session. Stay focused!');
      } else if (text.includes('stop') || text.includes('end') || text.includes('finish')) {
        onCommand('stop');
        speak('Stopping timer. Great work!');
      } else if (text.includes('pause') || text.includes('hold')) {
        onCommand('pause');
        speak('Timer paused.');
      } else if (text.includes('reset') || text.includes('restart')) {
        onCommand('reset');
        speak('Timer reset.');
      } else if (text.includes('status') || text.includes('stats') || text.includes('how am i doing')) {
        onCommand('status');
        if (currentStats) {
          speak(`You have a ${currentStats.streak} day streak. Today you've completed ${currentStats.sessionsToday} sessions with ${currentStats.focusMinutes} minutes of deep focus. Keep it up!`);
        } else {
          speak('Your focus stats are loading.');
        }
      } else if (text.includes('help') || text.includes('commands')) {
        onCommand('help');
        speak('Available commands: start focus, pause, stop, reset, and check status.');
      } else {
        speak("Sorry, I didn't understand that command. Say help for available commands.");
      }

      setIsProcessing(false);
    }, 500);
  }, [onCommand, speak, currentStats]);

  const toggleListening = () => {
    if (!isSupported) {
      toast.error('Voice commands are not supported in your browser');
      return;
    }

    if (isListening) {
      recognitionRef.current?.stop();
    } else {
      recognitionRef.current?.start();
    }
  };

  if (!isSupported) {
    return null;
  }

  return (
    <div className="flex flex-col items-center gap-3">
      {/* Voice button */}
      <motion.div
        className="relative"
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
      >
        <Button
          variant="outline"
          size="lg"
          onClick={toggleListening}
          disabled={isProcessing || isSpeaking}
          className={`w-16 h-16 rounded-full relative ${
            isListening 
              ? 'border-primary bg-primary/10' 
              : 'border-border hover:border-primary/50'
          }`}
        >
          {isProcessing ? (
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          ) : isSpeaking ? (
            <Volume2 className="w-6 h-6 text-primary" />
          ) : isListening ? (
            <Mic className="w-6 h-6 text-primary" />
          ) : (
            <MicOff className="w-6 h-6 text-muted-foreground" />
          )}
        </Button>

        {/* Listening pulse animation */}
        <AnimatePresence>
          {isListening && (
            <>
              <motion.div
                className="absolute inset-0 rounded-full border-2 border-primary"
                initial={{ scale: 1, opacity: 0.8 }}
                animate={{ scale: 1.5, opacity: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 1, repeat: Infinity }}
              />
              <motion.div
                className="absolute inset-0 rounded-full border-2 border-primary"
                initial={{ scale: 1, opacity: 0.6 }}
                animate={{ scale: 2, opacity: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 1, repeat: Infinity, delay: 0.3 }}
              />
            </>
          )}
        </AnimatePresence>
      </motion.div>

      {/* ElevenLabs indicator */}
      <div className="flex items-center gap-2">
        <button
          onClick={() => setUseElevenLabs(!useElevenLabs)}
          className={`text-xs px-2 py-1 rounded-full transition-colors ${
            useElevenLabs 
              ? 'bg-primary/20 text-primary' 
              : 'bg-muted text-muted-foreground'
          }`}
        >
          {useElevenLabs ? '🎙️ AI Voice' : '🔊 Browser'}
        </button>
      </div>

      {/* Status text */}
      <div className="text-center min-h-[40px]">
        <AnimatePresence mode="wait">
          {isListening && (
            <motion.p
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
              className="text-sm text-primary font-medium"
            >
              Listening...
            </motion.p>
          )}
          {transcript && !isProcessing && (
            <motion.p
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
              className="text-sm text-muted-foreground"
            >
              "{transcript}"
            </motion.p>
          )}
          {isSpeaking && (
            <motion.p
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
              className="text-sm text-primary font-medium"
            >
              Speaking...
            </motion.p>
          )}
          {!isListening && !transcript && !isSpeaking && (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-xs text-muted-foreground"
            >
              Say "Start focus" or "Check status"
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

// Add TypeScript declarations for Web Speech API
declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}