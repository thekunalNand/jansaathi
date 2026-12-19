(() => {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  const supported = Boolean(SpeechRecognition);
  let recognition;

  window.JansaathiVoice = {
    supported,
    start(language, onText, onMessage) {
      if (!supported) {
        onMessage("Voice search is not available in this browser. You can type your question in the search box.");
        return;
      }
      try {
        recognition = new SpeechRecognition();
        recognition.lang = window.JansaathiLanguages.languageTag(language);
        recognition.interimResults = false;
        recognition.maxAlternatives = 1;
        recognition.onresult = event => {
          const words = event.results?.[0]?.[0]?.transcript;
          if (words) onText(words);
        };
        recognition.onerror = event => {
          const message = event.error === "not-allowed"
            ? "Microphone access was not allowed. You can type your question instead."
            : "Voice search could not start. Try typing your question instead.";
          onMessage(message);
        };
        recognition.onend = () => onMessage("");
        recognition.start();
        onMessage("Listening… Speak your question. Your browser may process speech using an external service.");
      } catch (error) {
        console.error("Voice search could not start.", error);
        onMessage("Voice search could not start. Check microphone permission or type your question.");
      }
    },
    speak(text, language) {
      if (!("speechSynthesis" in window) || !window.SpeechSynthesisUtterance) return false;
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = window.JansaathiLanguages.languageTag(language);
      window.speechSynthesis.speak(utterance);
      return true;
    },
    stop() {
      if (recognition) recognition.stop();
    }
  };
})();
