export function speak(text:string) {
  if(!('speechSynthesis' in window))return false
  window.speechSynthesis.cancel()
  const utterance=new SpeechSynthesisUtterance(text)
  utterance.lang='es-CL';utterance.rate=0.95
  window.speechSynthesis.speak(utterance)
  return true
}
export function stopSpeaking(){if('speechSynthesis' in window)window.speechSynthesis.cancel()}
