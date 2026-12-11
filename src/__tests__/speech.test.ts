import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { toSpeech, choicesToSpeech, problemToSpeech, isSpeechSupported, speak, stopSpeaking, SPEECH_RATE } from '../utils/speech'

describe('toSpeech', () => {
  it.each([
    ['3 + 4 = ___', '3 plus 4 equals blank'],
    ['12 − 5 = □', '12 minus 5 equals blank'],
    ['12 - 5 = 7', '12 minus 5 equals 7'],
    ['40-3', '40 minus 3'],
    ['5 + ? = 8', '5 plus what number equals 8'],
    ['3 + 4 = ?', '3 plus 4 equals what number?'],
    ['345 > 289', '345 is greater than 289'],
    ['56 < 65', '56 is less than 65'],
    ['2 × 3 ÷ 6', '2 times 3 divided by 6'],
    ['n ≥ 10, m ≤ 4, 3 ≠ 5', 'n is greater than or equal to 10, m is less than or equal to 4, 3 is not equal to 5'],
    ['$0.75', '75 cents'],
    ['$0.01', '1 cent'],
    ['$1.00', '1 dollar'],
    ['$1.25', '1 dollar and 25 cents'],
    ['$3', '3 dollars'],
    ['$0.5', '50 cents'],
    ['75¢', '75 cents'],
    ['1¢ and 10 ¢', '1 cent and 10 cents'],
    ['3:05', '3 oh 5'],
    ['3:00', "3 o'clock"],
    ['10:30 a.m.', '10 30 A M'],
    ['It is 7:45 p.m. now.', 'It is 7 45 P M now.'],
    ['one-half of the 2-digit number', 'one-half of the 2-digit number'],
    ['34 ___ 43', '34 blank 43'],
    ['Robots & boxes', 'Robots and boxes'],
  ])('%s -> %s', (input, expected) => {
    expect(toSpeech(input)).toBe(expected)
  })

  it('leaves plain sentences alone', () => {
    const s = 'Witt has 12 bolts. He finds 5 more. How many bolts now?'
    expect(toSpeech(s)).toBe(s)
  })
})

describe('choicesToSpeech and problemToSpeech', () => {
  it('reads choices with their letters', () => {
    expect(choicesToSpeech(['12', '$0.75', 'one fourth.'])).toBe('A: 12. B: 75 cents. C: one fourth.')
  })

  it('reads the stem, then the choices', () => {
    expect(problemToSpeech({ questionText: '3 + 4 = ?', choices: ['6', '7'] })).toBe('3 plus 4 equals what number? A: 6. B: 7.')
  })

  it('prefers the template’s speak text', () => {
    expect(problemToSpeech({ questionText: '__ + 3', speak: 'What plus 3 makes 10?' })).toBe('What plus 3 makes 10?')
  })
})

describe('speech wrapper', () => {
  class FakeUtterance {
    text: string
    lang = ''
    rate = 1
    voice: unknown = null
    onend: (() => void) | null = null
    onerror: (() => void) | null = null
    constructor(text: string) {
      this.text = text
    }
  }
  let spoken: FakeUtterance[]
  let synth: { speak: ReturnType<typeof vi.fn>; cancel: ReturnType<typeof vi.fn>; getVoices: () => unknown[] }

  beforeEach(() => {
    spoken = []
    synth = {
      speak: vi.fn((u: FakeUtterance) => spoken.push(u)),
      cancel: vi.fn(() => {
        // Browsers fire end/error on the utterance a cancel cuts off.
        for (const u of spoken.splice(0)) u.onerror?.()
      }),
      getVoices: () => [
        { name: 'UK', lang: 'en-GB', localService: true },
        { name: 'US remote', lang: 'en-US', localService: false },
        { name: 'US local', lang: 'en-US', localService: true },
      ],
    }
    vi.stubGlobal('window', { speechSynthesis: synth, SpeechSynthesisUtterance: FakeUtterance })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('is unsupported without speechSynthesis, and then does nothing', () => {
    vi.stubGlobal('window', {})
    expect(isSpeechSupported()).toBe(false)
    expect(speak('hi')).toBe(false)
    expect(() => stopSpeaking()).not.toThrow()
  })

  it('speaks slowly in a local en-US voice', () => {
    expect(isSpeechSupported()).toBe(true)
    expect(speak('Beep boop')).toBe(true)
    expect(synth.speak).toHaveBeenCalledTimes(1)
    const u = spoken[0]
    expect(u.text).toBe('Beep boop')
    expect(u.rate).toBe(SPEECH_RATE)
    expect(u.lang).toBe('en-US')
    expect((u.voice as { name: string }).name).toBe('US local')
  })

  it('cancels what was speaking first and calls onEnd once', () => {
    const first = vi.fn()
    const second = vi.fn()
    speak('one', first)
    speak('two', second)
    expect(first).toHaveBeenCalledTimes(1)
    expect(second).not.toHaveBeenCalled()
    spoken[0].onend?.()
    spoken[0].onerror?.()
    expect(second).toHaveBeenCalledTimes(1)
  })

  it('stopSpeaking cancels', () => {
    const end = vi.fn()
    speak('one', end)
    stopSpeaking()
    expect(synth.cancel).toHaveBeenCalled()
    expect(end).toHaveBeenCalledTimes(1)
  })

  it('skips empty text', () => {
    expect(speak('   ')).toBe(false)
    expect(synth.speak).not.toHaveBeenCalled()
  })
})
