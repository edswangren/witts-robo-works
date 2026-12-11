import { describe, it, expect } from 'vitest'
import { nextStep, type NextStepArgs } from '../data/next-step'
import type { Difficulty } from '../templates/types'

describe('nextStep', () => {
  const base = (over: Partial<NextStepArgs>): NextStepArgs => ({
    code: '2.4A',
    difficulty: 'easy',
    score: 7,
    total: 10,
    hasLevel: () => true,
    ...over,
  })

  it('says nothing for a middling build', () => {
    expect(nextStep(base({ score: 6 }))).toBeNull()
    expect(nextStep(base({ score: 7, difficulty: 'medium' }))).toBeNull()
    expect(nextStep(base({ score: 6, difficulty: 'hard' }))).toBeNull()
  })

  it('steps a strong build up a level, and stops at the top', () => {
    expect(nextStep(base({ score: 8 }))).toEqual({ difficulty: 'medium', direction: 'up' })
    expect(nextStep(base({ score: 9, difficulty: 'medium' }))).toEqual({ difficulty: 'hard', direction: 'up' })
    expect(nextStep(base({ score: 10, difficulty: 'hard' }))).toBeNull()
  })

  it('skips a level with no templates', () => {
    const hasLevel = (_c: string, d: Difficulty) => d !== 'hard'
    expect(nextStep(base({ score: 9, difficulty: 'medium', hasLevel }))).toBeNull()
    const noMedium = (_c: string, d: Difficulty) => d !== 'medium'
    expect(nextStep(base({ score: 3, difficulty: 'hard', hasLevel: noMedium }))).toBeNull()
    expect(nextStep(base({ score: 9, hasLevel: noMedium }))).toBeNull()
  })

  it('asks about the code it was given', () => {
    const asked: string[] = []
    nextStep(base({ score: 9, hasLevel: (c) => (asked.push(c), true) }))
    expect(asked).toEqual(['2.4A'])
  })

  it('steps a weak build down a level', () => {
    expect(nextStep(base({ score: 4, difficulty: 'hard' }))).toEqual({ difficulty: 'medium', direction: 'down' })
    expect(nextStep(base({ score: 5, difficulty: 'medium' }))).toEqual({ difficulty: 'easy', direction: 'down' })
  })

  it('a weak easy build gets no suggestion', () => {
    expect(nextStep(base({ score: 0 }))).toBeNull()
    expect(nextStep(base({ score: 5 }))).toBeNull()
  })
})
