export type AnswerFormat =
  | 'integer'
  | 'decimal'
  | 'fraction'
  | 'expression'
  | 'coordinate'
  | 'inequality'
  | 'multiple-choice'
  | 'money'

export type Difficulty = 'easy' | 'medium' | 'hard'

export interface GeneratedProblem {
  questionText: string
  questionLatex?: string
  correctAnswer: string
  acceptableAnswers?: string[]
  answerFormat: AnswerFormat
  hint?: string
  checkWork?: string
  checkWorkLatex?: string
  /**
   * Optional inline SVG figure (fraction bar, number line, angle, graph, ...).
   * Build with helpers in src/utils/svg.ts. Rendered above the answer box and on printed worksheets.
   */
  figureSvg?: string
  /**
   * Answer options for answerFormat 'multiple-choice', rendered as tappable buttons (A, B, C, D).
   * Do NOT also list the options inside questionText. `correctAnswer` must equal one entry exactly
   * (the option text, not a letter). Shuffle the order; options must be unique. Plain text only.
   */
  choices?: string[]
  /**
   * Optional read-aloud text for the "Read it to me" button, when questionText would read badly through
   * speech synthesis (blanks, symbols, or wording that only makes sense with the figure). Plain words only.
   * When absent, the app speaks questionText through src/utils/speech.ts `toSpeech()`, which already reads
   * + − = > < ¢ $ and blanks (___ or □) aloud.
   */
  speak?: string
}

export interface ProblemTemplate {
  id: string
  teksCode: string
  strand: number
  title: string
  difficulty: Difficulty
  answerFormat: AnswerFormat
  generate: () => GeneratedProblem
}
