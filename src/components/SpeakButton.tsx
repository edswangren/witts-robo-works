import { useEffect, useRef, useState } from 'react'
import { brand } from '../config/brand'
import { isSpeechSupported, speak, stopSpeaking } from '../utils/speech'

interface Props {
  /** What to read: already speech-ready (run problem text through src/utils/speech.ts first). */
  text: string
  /** Accessible name for the icon-only button, e.g. brand.speak.aria.hint (also its tooltip). The 'label'
   *  button is named by its visible text, so speech-input users can say what they see. */
  ariaLabel?: string
  /** 'label' shows "Read it to me" next to the speaker; 'icon' is a round speaker-only button. */
  variant?: 'label' | 'icon'
  className?: string
}

function SpeakerIcon({ speaking }: { speaking: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="w-6 h-6 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" />
      {speaking ? (
        <path d="M16 9.5l5 5M21 9.5l-5 5" />
      ) : (
        <>
          <path d="M15.5 9a4 4 0 0 1 0 6" />
          <path d="M18.2 6.5a7.5 7.5 0 0 1 0 11" />
        </>
      )}
    </svg>
  )
}

/**
 * "Read it to me": reads `text` aloud with the browser's speech synthesis, and turns into
 * "Stop reading" while it talks. Renders nothing where speech isn't supported, never prints,
 * and stops its own speech when it unmounts (the next problem remounts it).
 */
export default function SpeakButton({ text, ariaLabel, variant = 'label', className = '' }: Props) {
  const [supported] = useState(isSpeechSupported)
  const [speaking, setSpeaking] = useState(false)
  const speakingRef = useRef(false)

  useEffect(() => {
    return () => {
      if (speakingRef.current) stopSpeaking()
    }
  }, [])

  if (!supported) return null

  function setTalking(on: boolean) {
    speakingRef.current = on
    setSpeaking(on)
  }

  function toggle() {
    if (speaking) {
      stopSpeaking()
      setTalking(false)
      return
    }
    if (speak(text, () => setTalking(false))) setTalking(true)
  }

  const iconLabel = speaking ? brand.speak.stopLabel : ariaLabel ?? brand.speak.label
  const shared = 'no-print inline-flex items-center justify-center min-h-11 min-w-11 rounded-full border-2 font-bold transition-colors'
  const look = speaking
    ? 'border-brand-primary bg-brand-primary text-brand-on-primary'
    : 'border-brand-primary/40 text-brand-primary hover:border-brand-primary hover:bg-brand-primary/5'

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={variant === 'icon' ? iconLabel : undefined}
      title={variant === 'icon' ? iconLabel : undefined}
      className={`${shared} ${look} ${variant === 'label' ? 'gap-2 pl-3 pr-4' : ''} ${className}`}
    >
      <SpeakerIcon speaking={speaking} />
      {variant === 'label' && <span>{speaking ? brand.speak.stopLabel : brand.speak.label}</span>}
    </button>
  )
}
