/**
 * Read-aloud for the "Read it to me" buttons (src/components/SpeakButton.tsx).
 *
 * `toSpeech()` turns problem text into words a speech engine reads correctly ("$0.75" -> "75 cents",
 * "3 + 4 = ___" -> "3 plus 4 equals blank"). Templates can skip it by setting `GeneratedProblem.speak`.
 * The rest is a thin wrapper around window.speechSynthesis: one utterance at a time, a little slower
 * than normal, in an en-US voice when the device has one.
 */

const BLANK = 'blank'

function plural(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`
}

/** "$0.75" -> "75 cents", "$1.00" -> "1 dollar", "$1.25" -> "1 dollar and 25 cents", "$3" -> "3 dollars". */
function moneyWords(dollarsRaw: string, centsRaw: string | undefined): string {
  const dollars = Number(dollarsRaw.replace(/,/g, ''))
  const cents = centsRaw ? Number(centsRaw.padEnd(2, '0').slice(0, 2)) : 0
  if (dollars === 0) return plural(cents, 'cent', 'cents')
  if (cents === 0) return plural(dollars, 'dollar', 'dollars')
  return `${plural(dollars, 'dollar', 'dollars')} and ${plural(cents, 'cent', 'cents')}`
}

/** "3:05" -> "3 oh 5", "3:00" -> "3 o'clock", "10:30" -> "10 30". */
function timeWords(h: string, m: string): string {
  const min = Number(m)
  if (min === 0) return `${Number(h)} o'clock`
  if (min < 10) return `${Number(h)} oh ${min}`
  return `${Number(h)} ${min}`
}

/** Turn math symbols and notation into words, for speech synthesis. Plain words pass through unchanged. */
export function toSpeech(text: string): string {
  let s = ` ${text} `
  // blanks: ___, □, ☐, ▢, and a box drawn as [ ]
  s = s.replace(/_{2,}|[□☐▢⬜]|\[\s*\]/g, ` ${BLANK} `)
  // money: $0.75, $1, $1.05; then 75¢
  s = s.replace(/\$\s?(\d[\d,]*)(?:\.(\d{1,2}))?/g, (_, d: string, c?: string) => moneyWords(d, c))
  s = s.replace(/(\d+)\s?¢/g, (_, c: string) => plural(Number(c), 'cent', 'cents'))
  // clock times, and a.m./p.m.
  s = s.replace(/\b(\d{1,2}):(\d{2})\b/g, (_, h: string, m: string) => timeWords(h, m))
  s = s.replace(/\b([ap])\.\s?m\.(?=[\s,;!?])/gi, (_, x: string) => `${x.toUpperCase()} M`)
  // comparison and equals (≥ ≤ ≠ before > < =)
  s = s
    .replace(/≥|>=/g, ' is greater than or equal to ')
    .replace(/≤|<=/g, ' is less than or equal to ')
    .replace(/≠/g, ' is not equal to ')
    .replace(/>/g, ' is greater than ')
    .replace(/</g, ' is less than ')
    .replace(/\s*=\s*\?(?=\s|$)/g, ' equals what number? ')
    .replace(/=/g, ' equals ')
  // operations; a hyphen is "minus" only between numbers (so "one-half" and "2-digit" stay)
  s = s
    .replace(/\+/g, ' plus ')
    .replace(/[−–]/g, ' minus ')
    .replace(/(\d)\s*-\s*(?=\d)/g, '$1 minus ')
    .replace(/(\d)\s+-\s+(?=blank)/g, '$1 minus ')
    .replace(/(blank)\s+-\s+(?=\d)/g, '$1 minus ')
    .replace(/[×✕]/g, ' times ')
    .replace(/÷/g, ' divided by ')
  // a lone "?" standing in for a number, e.g. "5 + ? = 8"
  s = s.replace(/(^|\s)\?(?=\s)/g, '$1what number')
  // stray symbols a 2nd grader's problems might carry
  s = s.replace(/&/g, ' and ').replace(/%/g, ' percent').replace(/#/g, ' number ')
  return s.replace(/\s+([,.!?;:])/g, '$1').replace(/\s+/g, ' ').trim()
}

/** Multiple-choice options read as "A: 12. B: 15. C: 20." */
export function choicesToSpeech(choices: readonly string[]): string {
  return choices.map((c, i) => `${String.fromCharCode(65 + i)}: ${toSpeech(c).replace(/[.!?]$/, '')}.`).join(' ')
}

/** Everything the problem's speaker button reads: the stem (or the template's `speak`), then the choices. */
export function problemToSpeech(p: { questionText: string; speak?: string; choices?: readonly string[] }): string {
  const stem = p.speak ?? toSpeech(p.questionText)
  return p.choices?.length ? `${stem} ${choicesToSpeech(p.choices)}` : stem
}

/* ---- speechSynthesis wrapper ---- */

/** True when this browser can speak. Buttons hide themselves when it can't. */
export function isSpeechSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    !!window.speechSynthesis &&
    typeof window.SpeechSynthesisUtterance === 'function'
  )
}

/** An en-US voice, preferring one that runs on the device; falls back to any English voice. */
function pickVoice(synth: SpeechSynthesis): SpeechSynthesisVoice | undefined {
  const voices = synth.getVoices()
  const us = voices.filter((v) => v.lang.replace('_', '-').toLowerCase() === 'en-us')
  return us.find((v) => v.localService) ?? us[0] ?? voices.find((v) => v.lang.toLowerCase().startsWith('en'))
}

export const SPEECH_RATE = 0.9

/**
 * Speak `text`, cutting off anything already speaking. `onEnd` runs when this utterance finishes,
 * errors, or is cut off by another one (or by stopSpeaking). Returns false when speech is unsupported.
 */
export function speak(text: string, onEnd?: () => void): boolean {
  if (!isSpeechSupported() || !text.trim()) return false
  const synth = window.speechSynthesis
  synth.cancel()
  const u = new window.SpeechSynthesisUtterance(text)
  u.lang = 'en-US'
  u.rate = SPEECH_RATE
  const voice = pickVoice(synth)
  if (voice) u.voice = voice
  let done = false
  const finish = () => {
    if (done) return
    done = true
    onEnd?.()
  }
  u.onend = finish
  u.onerror = finish
  synth.speak(u)
  return true
}

/** Stop any speech in progress. */
export function stopSpeaking(): void {
  if (isSpeechSupported()) window.speechSynthesis.cancel()
}
