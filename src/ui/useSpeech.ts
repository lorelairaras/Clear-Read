import { useCallback, useEffect, useRef, useState } from 'react';

const supported = typeof window !== 'undefined' && 'speechSynthesis' in window;

/**
 * Reads sentences aloud with voices installed on the device. Voices that work through an online
 * service are left out, because they would send the document's text away.
 */
export function useSpeech() {
  const [speaking, setSpeaking] = useState<string | null>(null);
  const run = useRef(0);
  const stop = useCallback(() => {
    run.current += 1;
    if (supported) window.speechSynthesis.cancel();
    setSpeaking(null);
  }, []);
  useEffect(() => {
    // Some browsers only load the list after it is asked for once.
    if (supported) window.speechSynthesis.getVoices();
    return stop;
  }, [stop]);
  const start = useCallback((parts: { id: string; text: string }[], language: 'en' | 'fil'): boolean => {
    if (!supported) return false;
    const wanted = language === 'fil' ? /^(fil|tl)\b/i : /^en\b/i;
    const voice = window.speechSynthesis.getVoices().find((item) => item.localService && wanted.test(item.lang));
    if (!voice) return false;
    stop();
    const mine = run.current;
    const say = (at: number) => {
      if (mine !== run.current) return;
      const part = parts[at];
      if (!part) return setSpeaking(null);
      const utterance = new SpeechSynthesisUtterance(part.text);
      utterance.voice = voice;
      utterance.lang = voice.lang;
      utterance.onend = () => say(at + 1);
      utterance.onerror = () => { if (mine === run.current) setSpeaking(null); };
      setSpeaking(part.id);
      window.speechSynthesis.speak(utterance);
    };
    say(0);
    return true;
  }, [stop]);
  return { speaking, start, stop };
}
