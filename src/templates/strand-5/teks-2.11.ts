import type { ProblemTemplate } from '../types'
import { randInt } from '../../utils/math'
import { multipleChoice, pick, sample, shuffle } from '../../utils/strand3-helpers'
import { cents, countBy, dollars, financeTemplate as T, moneyNames, repeatedAdd, type FinanceParts } from '../../utils/money-sense-helpers'
import { savingsJars } from '../../utils/svg-graphs'
import { frequencyTable } from '../../utils/svg'

// 2.11 Personal financial literacy: 2.11A–2.11F
// A saving adds up over time (repeated addition); B saving instead of spending; C deposits and withdrawals;
// D borrowing (responsible or not); E lending (benefits and costs); F producers, consumers, and the cost to make
// something. Concept items are short scenarios with 2-3 choices. Money stays small: coins up to $1.00, or a few
// whole dollars.

// ---------------------------------------------------------------------------
// 2.11A Saving adds up
// ---------------------------------------------------------------------------

function a211SaveDollars(): FinanceParts {
  const [name] = moneyNames(1)
  const per = randInt(1, 3)
  const weeks = randInt(2, 5)
  const total = per * weeks
  return {
    questionText: `${name} saves ${dollars(per)} each week. How many dollars does ${name} have after ${weeks} weeks?`,
    correctAnswer: String(total),
    figureSvg: savingsJars({ jars: weeks, amount: dollars(per), caption: 'Week', ariaLabel: `${weeks} jars, one for each week, each with ${dollars(per)}` }),
    hint: `Add ${dollars(per)} for each week. Count one jar at a time.`,
    checkWork: `${repeatedAdd(per, weeks)} = ${total}. ${name} has ${dollars(total)}.`,
  }
}

function a211SaveCents(): FinanceParts {
  const [name] = moneyNames(1)
  const per = pick([5, 10, 10, 25])
  const days = per === 25 ? randInt(2, 4) : randInt(2, 5)
  const total = per * days
  const coin = per === 5 ? 'a nickel' : per === 10 ? 'a dime' : 'a quarter'
  return {
    questionText: `${name} puts ${coin} (${cents(per)}) in a robot bank each day. How many cents are in the bank after ${days} days?`,
    speak: `${name} puts ${coin}, ${per} cents, in a robot bank each day. How many cents are in the bank after ${days} days?`,
    correctAnswer: String(total),
    figureSvg: savingsJars({ jars: days, amount: cents(per), caption: 'Day', ariaLabel: `${days} jars, one for each day, each with ${per} cents` }),
    hint: `Count by ${per}s, one day at a time.`,
    checkWork: `${countBy(per, days)}. There are ${cents(total)} in the bank.`,
  }
}

function a211WeeksToGoal(): FinanceParts {
  const [name] = moneyNames(1)
  const per = randInt(2, 5)
  const weeks = randInt(3, 6)
  const goal = per * weeks
  const thing = pick(['A robot kit', 'A box of motors', 'A toy drill', 'A light-up wire set'])
  return {
    questionText: `${thing} costs ${dollars(goal)}. ${name} saves ${dollars(per)} each week. How many weeks until ${name} has ${dollars(goal)}?`,
    correctAnswer: String(weeks),
    hint: `Count by ${per}s until you get to ${goal}. Keep track of how many numbers you say.`,
    checkWork: `${countBy(per, weeks)}. That is ${weeks} weeks.`,
  }
}

function a211SaveMoreWeeks(): FinanceParts {
  const [name] = moneyNames(1)
  const per = pick([2, 3, 5])
  const weeks = randInt(4, 8)
  const total = per * weeks
  return {
    questionText: `${name} saves ${dollars(per)} each week for ${weeks} weeks. How many dollars does ${name} save?`,
    correctAnswer: String(total),
    hint: `Count by ${per}s, ${weeks} times.`,
    checkWork: `${countBy(per, weeks)}. ${name} saves ${dollars(total)}.`,
  }
}

function a211StartPlusSave(): FinanceParts {
  const [name] = moneyNames(1)
  const start = randInt(2, 9)
  const per = randInt(2, 5)
  const weeks = randInt(3, 5)
  const saved = per * weeks
  const total = start + saved
  return {
    questionText: `${name} has ${dollars(start)}. Then ${name} saves ${dollars(per)} each week for ${weeks} weeks. How many dollars does ${name} have now?`,
    correctAnswer: String(total),
    hint: `First find how much ${name} saves in ${weeks} weeks. Then add the ${dollars(start)} from the start.`,
    checkWork: `${repeatedAdd(per, weeks)} = ${saved}. ${saved} + ${start} = ${total}. ${name} has ${dollars(total)}.`,
  }
}

function a211WhoSavedMore(): FinanceParts {
  const [p, q] = moneyNames(2)
  const pPer = randInt(1, 3)
  const qPer = randInt(4, 6)
  const pWeeks = randInt(4, 8)
  const qWeeks = randInt(2, 3)
  const pTotal = pPer * pWeeks
  const qTotal = qPer * qWeeks
  const same = 'They saved the same'
  const answer = pTotal > qTotal ? p : qTotal > pTotal ? q : same
  const others = [p, q, same].filter((c) => c !== answer)
  return {
    ...multipleChoice(`${p} saves ${dollars(pPer)} each week for ${pWeeks} weeks. ${q} saves ${dollars(qPer)} each week for ${qWeeks} weeks. Who saved more?`, answer, others),
    hint: 'Find how much each one saved. Then compare.',
    checkWork: `${p}: ${repeatedAdd(pPer, pWeeks)} = ${dollars(pTotal)}. ${q}: ${repeatedAdd(qPer, qWeeks)} = ${dollars(qTotal)}. ` +
      (answer === same ? 'They saved the same.' : `${answer} saved more.`),
  }
}

// ---------------------------------------------------------------------------
// 2.11B Save or spend
// ---------------------------------------------------------------------------

const SAVE_ACTIONS = [
  'puts $5 in a piggy bank',
  'keeps $3 in a jar for a robot kit',
  'puts 50¢ in the bank',
  'puts a quarter in a robot bank',
  'keeps birthday money for a big toy later',
  'puts $2 away for a new bike',
]
const SPEND_ACTIONS = [
  'buys a ball for $4',
  'pays 75¢ for a snack',
  'buys stickers for $2',
  'pays $3 for a toy car',
  'buys a cookie for 50¢',
  'pays $1 for a pack of gum',
]

function b211SaveOrSpend(): FinanceParts {
  const [name] = moneyNames(1)
  const saving = Math.random() < 0.5
  const action = pick(saving ? SAVE_ACTIONS : SPEND_ACTIONS)
  return {
    ...multipleChoice(`${name} ${action}. Is ${name} saving or spending?`, saving ? 'Saving' : 'Spending', [saving ? 'Spending' : 'Saving']),
    hint: 'Saving means keeping money for later. Spending means using money to buy something now.',
    checkWork: saving ? `${name} keeps the money for later. That is saving.` : `${name} uses the money to buy something now. That is spending.`,
  }
}

const SAVE_CHOICES = ['Put the money in a bank', 'Keep the money in a jar', 'Put the money in a piggy bank']
const SPEND_CHOICES = ['Buy candy today', 'Buy a toy car today', 'Buy stickers today', 'Spend it on gum today']

function b211SavingChoice(): FinanceParts {
  const [name] = moneyNames(1)
  const goal = pick(['a robot kit', 'a big box of gears', 'a remote-control car', 'a new scooter'])
  const correct = pick(SAVE_CHOICES)
  return {
    ...multipleChoice(`${name} wants to buy ${goal} later. Which choice is saving?`, correct, sample(SPEND_CHOICES, 2)),
    hint: 'Saving keeps money for later instead of spending it now.',
    checkWork: `"${correct}" keeps the money for later. That is saving, so ${name} can buy ${goal}.`,
  }
}

function b211SaveTheRest(): FinanceParts {
  const [name] = moneyNames(1)
  const has = randInt(6, 15)
  const spend = randInt(1, has - 2)
  const item = pick(['a ball', 'a snack', 'stickers', 'a toy car', 'a book'])
  const save = has - spend
  return {
    questionText: `${name} has ${dollars(has)}. ${name} spends ${dollars(spend)} on ${item} and saves the rest. How many dollars does ${name} save?`,
    correctAnswer: String(save),
    hint: 'The money that is not spent is saved. Subtract.',
    checkWork: `${has} − ${spend} = ${save}. ${name} saves ${dollars(save)}.`,
  }
}

function b211HowToGetIt(): FinanceParts {
  const [name] = moneyNames(1)
  const has = randInt(3, 6)
  const cost = has + randInt(5, 12)
  const correct = 'Save money for a few weeks'
  const wrong = [`Spend the ${dollars(has)} on candy`, `Buy the kit today with ${dollars(has)}`]
  return {
    ...multipleChoice(`${name} has ${dollars(has)}. A robot kit costs ${dollars(cost)}. How can ${name} get the kit?`, correct, wrong),
    hint: `Is ${dollars(has)} enough? What could ${name} do instead of spending now?`,
    checkWork: `${dollars(has)} is less than ${dollars(cost)}, so ${name} can't buy it today. Saving for a few weeks helps ${name} get the kit.`,
  }
}

function b211SpendTwoSaveRest(): FinanceParts {
  const [name] = moneyNames(1)
  const earn = randInt(10, 20)
  const a = randInt(2, 5)
  const b = randInt(1, 4)
  const save = earn - a - b
  const [ia, ib] = sample(['a snack', 'stickers', 'a ball', 'a toy car', 'a comic book'], 2)
  return {
    questionText: `${name} earns ${dollars(earn)}. ${name} spends ${dollars(a)} on ${ia} and ${dollars(b)} on ${ib}. ${name} saves the rest. How many dollars does ${name} save?`,
    correctAnswer: String(save),
    hint: 'Take away each amount spent. What is left is saved.',
    checkWork: `${earn} − ${a} = ${earn - a}. ${earn - a} − ${b} = ${save}. ${name} saves ${dollars(save)}.`,
  }
}

// ---------------------------------------------------------------------------
// 2.11C Deposit or withdrawal
// ---------------------------------------------------------------------------

const DEPOSIT_HINT = 'A deposit puts money into the bank. A withdrawal takes money out.'

function c211DepositOrWithdrawal(): FinanceParts {
  const [name] = moneyNames(1)
  const amt = pick([dollars(randInt(2, 9)), cents(pick([25, 50, 75]))])
  const deposit = Math.random() < 0.5
  const action = deposit
    ? pick([`puts ${amt} into the bank`, `adds ${amt} to a bank account`, `takes ${amt} to the bank to keep it there`])
    : pick([`takes ${amt} out of the bank`, `gets ${amt} out of a bank account`, `takes ${amt} from the bank to buy a toy`])
  return {
    ...multipleChoice(`${name} ${action}. Is that a deposit or a withdrawal?`, deposit ? 'Deposit' : 'Withdrawal', [deposit ? 'Withdrawal' : 'Deposit']),
    hint: DEPOSIT_HINT,
    checkWork: deposit ? `${name} puts money in. That is a deposit.` : `${name} takes money out. That is a withdrawal.`,
  }
}

function c211WhichOne(): FinanceParts {
  const amt = dollars(randInt(2, 9))
  const deposit = Math.random() < 0.5
  const putIn = `Put ${amt} into the bank`
  const takeOut = `Take ${amt} out of the bank`
  const shop = `Spend ${amt} at the store`
  return {
    ...multipleChoice(`Which one is a ${deposit ? 'deposit' : 'withdrawal'}?`, deposit ? putIn : takeOut, [deposit ? takeOut : putIn, shop]),
    hint: DEPOSIT_HINT,
    checkWork: deposit ? `A deposit puts money in: "${putIn}".` : `A withdrawal takes money out: "${takeOut}".`,
  }
}

function c211Balance(): FinanceParts {
  const [name] = moneyNames(1)
  const start = randInt(8, 20)
  const deposit = Math.random() < 0.5
  const amt = deposit ? randInt(2, 10) : randInt(2, start - 2)
  const end = deposit ? start + amt : start - amt
  return {
    questionText: `${name} has ${dollars(start)} in the bank. ${name} makes a ${deposit ? 'deposit' : 'withdrawal'} of ${dollars(amt)}. How many dollars are in the bank now?`,
    correctAnswer: String(end),
    hint: `${DEPOSIT_HINT} Should you add or subtract?`,
    checkWork: deposit ? `A deposit adds: ${start} + ${amt} = ${end}.` : `A withdrawal takes away: ${start} − ${amt} = ${end}.`,
  }
}

function c211TwoSteps(): FinanceParts {
  const [name] = moneyNames(1)
  const start = randInt(10, 20)
  const dep = randInt(3, 10)
  const wd = randInt(3, start + dep - 2)
  const mid = start + dep
  const end = mid - wd
  return {
    questionText: `${name} has ${dollars(start)} in the bank. ${name} deposits ${dollars(dep)}. Then ${name} withdraws ${dollars(wd)}. How many dollars are in the bank now?`,
    correctAnswer: String(end),
    hint: 'Do one step at a time. A deposit adds. A withdrawal subtracts.',
    checkWork: `${start} + ${dep} = ${mid}. ${mid} − ${wd} = ${end}.`,
  }
}

// ---------------------------------------------------------------------------
// 2.11D Borrowing
// ---------------------------------------------------------------------------

/** [thing, "them" or "it"] */
const THINGS: [string, string][] = [
  ['crayons', 'them'], ['scissors', 'them'], ['robot kit', 'it'], ['jump rope', 'it'], ['glue stick', 'it'],
  ['markers', 'them'], ['book', 'it'], ['toy truck', 'it'], ['ruler', 'it'],
]

const belong = (pron: string) => (pron === 'them' ? 'belong' : 'belongs')

function d211WhoBorrows(): FinanceParts {
  const [owner, user] = moneyNames(2)
  const [thing, pron] = pick(THINGS)
  return {
    ...multipleChoice(`${owner} lets ${user} use ${owner}'s ${thing}. Who is borrowing?`, user, [owner]),
    hint: 'The borrower uses something that belongs to someone else, then gives it back.',
    checkWork: `The ${thing} ${belong(pron)} to ${owner}. ${user} uses ${pron}, so ${user} is borrowing.`,
  }
}

function d211Responsible(): FinanceParts {
  const [name, friend] = moneyNames(2)
  const [thing, pron] = pick(THINGS)
  const what = thing === 'book' && Math.random() < 0.5 ? 'a book from the library' : `${friend}'s ${thing}`
  const correct = `Give ${pron} back on time`
  const wrong = [`Keep ${pron} and never give ${pron} back`, `Give ${pron} back broken`, `Lose ${pron} and say nothing`]
  return {
    ...multipleChoice(`${name} borrows ${what}. What is the responsible thing to do?`, correct, sample(wrong, 2)),
    hint: 'Responsible borrowers take care of things and return them.',
    checkWork: `A responsible borrower takes care of the ${thing} and gives ${pron} back on time.`,
  }
}

const GOOD_BORROW = [
  'gave them back the next day with the caps on',
  'gave them back on time and said thank you',
  'took good care of them and gave them all back',
]
const BAD_BORROW = [
  'lost two of them and did not tell anyone',
  'gave them back a month late',
  'left them out in the rain',
  'kept them and said they were a gift',
]

function d211ResponsibleOrNot(): FinanceParts {
  const [name, friend] = moneyNames(2)
  const good = Math.random() < 0.5
  const things = pick(['markers', 'crayons', 'colored pencils', 'Lego bricks'])
  return {
    ...multipleChoice(`${name} borrowed ${friend}'s ${things}. ${name} ${pick(good ? GOOD_BORROW : BAD_BORROW)}. Was that responsible?`, good ? 'Responsible' : 'Not responsible', [good ? 'Not responsible' : 'Responsible']),
    hint: 'Responsible borrowers take care of things and give them back on time.',
    checkWork: good ? `${name} took care of the ${things} and gave them back. That is responsible.` : `${name} did not take care of the ${things} or give them back the right way. That is not responsible.`,
  }
}

function d211IsBorrowing(): FinanceParts {
  const [name, friend] = moneyNames(2)
  const thing = pick(['glue', 'tape', 'a pencil', 'a ruler', 'a book'])
  const correct = `${name} uses ${friend}'s ${thing.replace(/^a /, '')}, then gives it back`
  const wrong = [`${name} buys ${thing} at the store`, `${name} gives ${friend} ${thing} to keep`]
  return {
    ...multipleChoice('Which one is borrowing?', correct, wrong),
    hint: 'Borrowing means you use something that is not yours, then give it back.',
    checkWork: `${name} uses ${friend}'s ${thing.replace(/^a /, '')} and gives it back. That is borrowing.`,
  }
}

function d211PayBack(): FinanceParts {
  const [name, friend] = moneyNames(2)
  const per = randInt(2, 3)
  const weeks = randInt(2, 5)
  const owe = per * weeks
  return {
    questionText: `${name} borrows ${dollars(owe)} from ${friend}. ${name} pays back ${dollars(per)} each week. How many weeks until ${name} pays it all back?`,
    correctAnswer: String(weeks),
    hint: `Count by ${per}s until you get to ${owe}.`,
    checkWork: `${countBy(per, weeks)}. That is ${weeks} weeks.`,
  }
}

// ---------------------------------------------------------------------------
// 2.11E Lending
// ---------------------------------------------------------------------------

function e211WhoLends(): FinanceParts {
  const [owner, user] = moneyNames(2)
  const [thing, pron] = pick(THINGS)
  return {
    ...multipleChoice(`${owner} lets ${user} use ${owner}'s ${thing}. Who is lending?`, owner, [user]),
    hint: 'The lender owns the thing and lets someone else use it for a while.',
    checkWork: `The ${thing} ${belong(pron)} to ${owner}. ${owner} lets ${user} use ${pron}, so ${owner} is lending.`,
  }
}

const BENEFITS = [
  'gets to build a robot too',
  'says thank you and is happy',
  'lends Witt a cool part next time',
  'learns how to build with gears',
]
const COSTS = [
  'Witt cannot use the kit until it comes back.',
  'The kit comes back with a part missing.',
  'The kit comes back with a broken wheel.',
  'Witt has to wait a week to build again.',
]

function e211BenefitOrCost(): FinanceParts {
  const [friend] = moneyNames(2).filter((n) => n !== 'Witt')
  const benefit = Math.random() < 0.5
  const detail = benefit ? `${friend} ${pick(BENEFITS)}.` : pick(COSTS)
  return {
    ...multipleChoice(`Witt lends his robot kit to ${friend}. ${detail} Is that a benefit or a cost?`, benefit ? 'Benefit' : 'Cost', [benefit ? 'Cost' : 'Benefit']),
    hint: 'A benefit is a good thing that happens. A cost is something you give up or lose.',
    checkWork: benefit ? 'That is a good thing that comes from lending, so it is a benefit.' : 'Witt gives something up or loses something, so it is a cost.',
  }
}

function e211WhoToLend(): FinanceParts {
  const [name] = moneyNames(1)
  const thing = pick(['robot kit', 'scooter', 'box of gears', 'toy truck'])
  const correct = 'A friend who gives things back on time'
  const wrong = ['A friend who lost a borrowed book', 'A friend who broke a borrowed toy', 'A friend who never gives things back']
  return {
    ...multipleChoice(`${name} wants to lend a ${thing}. Who is the best friend to lend it to?`, correct, sample(wrong, 2)),
    hint: 'Lend to someone who will take care of it and give it back.',
    checkWork: 'A friend who gives things back on time is a responsible borrower. That makes lending less risky.',
  }
}

function e211StillOwesCents(): FinanceParts {
  const [lender, borrower] = moneyNames(2)
  const lent = pick([30, 40, 50, 60, 75, 80, 90, 100])
  const back = pick([5, 10, 15, 20, 25, 30, 40, 50].filter((b) => b < lent))
  const owe = lent - back
  return {
    questionText: `${lender} lends ${borrower} ${cents(lent)}. ${borrower} pays back ${cents(back)}. How many cents does ${borrower} still owe?`,
    correctAnswer: String(owe),
    hint: 'Start with what was lent. Take away what was paid back.',
    checkWork: `${lent} − ${back} = ${owe}. ${borrower} still owes ${cents(owe)}.`,
  }
}

function e211OwesAfterWeeks(): FinanceParts {
  const [lender, borrower] = moneyNames(2)
  const per = randInt(2, 3)
  const allWeeks = randInt(4, 6)
  const lent = per * allWeeks
  const weeks = randInt(2, allWeeks - 1)
  const paid = per * weeks
  const owe = lent - paid
  return {
    questionText: `${lender} lends ${borrower} ${dollars(lent)}. ${borrower} pays back ${dollars(per)} each week. How many dollars does ${borrower} still owe after ${weeks} weeks?`,
    correctAnswer: String(owe),
    hint: `First find how much ${borrower} paid back in ${weeks} weeks. Then subtract that from ${dollars(lent)}.`,
    checkWork: `${repeatedAdd(per, weeks)} = ${paid}. ${lent} − ${paid} = ${owe}. ${borrower} still owes ${dollars(owe)}.`,
  }
}

// ---------------------------------------------------------------------------
// 2.11F Producers, consumers, and the cost to make something
// ---------------------------------------------------------------------------

const PRODUCE = ['makes robots and sells them', 'bakes cookies to sell', 'grows tomatoes to sell', 'makes bracelets for a craft fair', 'builds birdhouses to sell']
const CONSUME = ['buys a snack at the store', 'buys a new toy', 'pays for a movie ticket', 'buys apples at the market', 'buys a book at the fair']

function f211ProducerOrConsumer(): FinanceParts {
  const [name] = moneyNames(1)
  const producer = Math.random() < 0.5
  return {
    ...multipleChoice(`${name} ${pick(producer ? PRODUCE : CONSUME)}. Is ${name} a producer or a consumer?`, producer ? 'Producer' : 'Consumer', [producer ? 'Consumer' : 'Producer']),
    hint: 'A producer makes or grows things. A consumer buys and uses things.',
    checkWork: producer ? `${name} makes something to sell. That is a producer.` : `${name} buys something to use. That is a consumer.`,
  }
}

const PRODUCER_PEOPLE = ['A baker who makes bread', 'A farmer who grows corn', 'A kid who makes robots to sell', 'A builder who makes houses']
const CONSUMER_PEOPLE = ['A kid who buys a toy', 'A dad who buys milk', 'A girl who buys a book', 'A boy who buys a snack']

function f211WhichProducer(): FinanceParts {
  const producer = Math.random() < 0.5
  const correct = pick(producer ? PRODUCER_PEOPLE : CONSUMER_PEOPLE)
  const wrong = sample(producer ? CONSUMER_PEOPLE : PRODUCER_PEOPLE, 2)
  return {
    ...multipleChoice(`Which one is a ${producer ? 'producer' : 'consumer'}?`, correct, wrong),
    hint: 'A producer makes or grows things. A consumer buys and uses things.',
    checkWork: `${correct} ${producer ? 'makes or grows something' : 'buys something to use'}. That is a ${producer ? 'producer' : 'consumer'}.`,
  }
}

/** Robot parts with cents prices that keep the total at or under $1.00. */
const PARTS = ['Box', 'Tape', 'Wire', 'Bottle caps', 'Straws', 'Glue', 'Foil', 'Buttons']

function partsTable(robot: string, parts: string[], prices: number[]): string {
  return frequencyTable({
    headers: ['Part', 'Cost'],
    rows: parts.map((p, i): [string, string] => [p, cents(prices[i])]),
    title: robot,
    ariaLabel: `Table titled ${robot}: ${parts.map((p, i) => `${p}, ${prices[i]} cents`).join('; ')}`,
  })
}

/** n prices (multiples of `step`, each at least `step`) that add to `min`..`max`. */
function prices(n: number, step: number, min: number, max: number): number[] {
  const total = step * randInt(Math.max(n + 1, min / step), max / step)
  // Split `total` into n positive multiples of step.
  const cuts = sample(Array.from({ length: total / step - 1 }, (_, i) => (i + 1) * step), n - 1).sort((a, b) => a - b)
  const edges = [0, ...cuts, total]
  return shuffle(edges.slice(1).map((e, i) => e - edges[i]))
}

function costToMake(n: number, step: number, minTotal: number): FinanceParts {
  const [name] = moneyNames(1)
  const robot = pick(['Box Robot', 'Can Robot', 'Tiny Robot', 'Wire Robot'])
  const parts = sample(PARTS, n)
  const ps = prices(n, step, minTotal, 100)
  const total = ps.reduce((s, p) => s + p, 0)
  return {
    questionText: `${name} makes a ${robot.toLowerCase()}. The table shows what each part costs. How many cents does it cost to make the robot?`,
    correctAnswer: String(total),
    figureSvg: partsTable(robot, parts, ps),
    hint: 'Add the cost of every part.',
    checkWork: `${ps.join(' + ')} = ${total}. It costs ${cents(total)} to make.`,
  }
}

// ---------------------------------------------------------------------------
// Export
// ---------------------------------------------------------------------------

export const teks211Templates: ProblemTemplate[] = [
  // 2.11A
  T('2.11A-save-dollars-easy', '2.11A', 'Save dollars each week', 'easy', 'integer', a211SaveDollars),
  T('2.11A-save-cents-easy', '2.11A', 'Save a coin each day', 'easy', 'integer', a211SaveCents),
  T('2.11A-weeks-to-goal-medium', '2.11A', 'How many weeks to save?', 'medium', 'integer', a211WeeksToGoal),
  T('2.11A-save-more-weeks-medium', '2.11A', 'Save for many weeks', 'medium', 'integer', a211SaveMoreWeeks),
  T('2.11A-start-plus-save-hard', '2.11A', 'Start with some, then save', 'hard', 'integer', a211StartPlusSave),
  T('2.11A-who-saved-more-hard', '2.11A', 'Who saved more?', 'hard', 'multiple-choice', a211WhoSavedMore),
  // 2.11B
  T('2.11B-save-or-spend-easy', '2.11B', 'Saving or spending?', 'easy', 'multiple-choice', b211SaveOrSpend),
  T('2.11B-saving-choice-easy', '2.11B', 'Which choice is saving?', 'easy', 'multiple-choice', b211SavingChoice),
  T('2.11B-save-the-rest-medium', '2.11B', 'Spend some, save the rest', 'medium', 'integer', b211SaveTheRest),
  T('2.11B-how-to-get-it-medium', '2.11B', 'Not enough yet: what to do?', 'medium', 'multiple-choice', b211HowToGetIt),
  T('2.11B-spend-two-save-rest-hard', '2.11B', 'Spend twice, save the rest', 'hard', 'integer', b211SpendTwoSaveRest),
  // 2.11C
  T('2.11C-deposit-or-withdrawal-easy', '2.11C', 'Deposit or withdrawal?', 'easy', 'multiple-choice', c211DepositOrWithdrawal),
  T('2.11C-which-one-easy', '2.11C', 'Which one is a deposit?', 'easy', 'multiple-choice', c211WhichOne),
  T('2.11C-balance-medium', '2.11C', 'Money in the bank now', 'medium', 'integer', c211Balance),
  T('2.11C-two-steps-hard', '2.11C', 'Deposit, then withdraw', 'hard', 'integer', c211TwoSteps),
  // 2.11D
  T('2.11D-who-borrows-easy', '2.11D', 'Who is borrowing?', 'easy', 'multiple-choice', d211WhoBorrows),
  T('2.11D-responsible-easy', '2.11D', 'Borrow the right way', 'easy', 'multiple-choice', d211Responsible),
  T('2.11D-responsible-or-not-medium', '2.11D', 'Responsible or not?', 'medium', 'multiple-choice', d211ResponsibleOrNot),
  T('2.11D-is-borrowing-medium', '2.11D', 'Which one is borrowing?', 'medium', 'multiple-choice', d211IsBorrowing),
  T('2.11D-pay-back-hard', '2.11D', 'Paying back what you borrow', 'hard', 'integer', d211PayBack),
  // 2.11E
  T('2.11E-who-lends-easy', '2.11E', 'Who is lending?', 'easy', 'multiple-choice', e211WhoLends),
  T('2.11E-benefit-or-cost-easy', '2.11E', 'Lending: benefit or cost?', 'easy', 'multiple-choice', e211BenefitOrCost),
  T('2.11E-who-to-lend-medium', '2.11E', 'Who should you lend to?', 'medium', 'multiple-choice', e211WhoToLend),
  T('2.11E-still-owes-cents-medium', '2.11E', 'How much is still owed?', 'medium', 'integer', e211StillOwesCents),
  T('2.11E-owes-after-weeks-hard', '2.11E', 'Paid back each week', 'hard', 'integer', e211OwesAfterWeeks),
  // 2.11F
  T('2.11F-producer-or-consumer-easy', '2.11F', 'Producer or consumer?', 'easy', 'multiple-choice', f211ProducerOrConsumer),
  T('2.11F-cost-two-parts-easy', '2.11F', 'Cost to make (2 parts)', 'easy', 'integer', () => costToMake(2, 10, 30)),
  T('2.11F-which-producer-medium', '2.11F', 'Which one is a producer?', 'medium', 'multiple-choice', f211WhichProducer),
  T('2.11F-cost-three-parts-medium', '2.11F', 'Cost to make (3 parts)', 'medium', 'integer', () => costToMake(3, 5, 40)),
  T('2.11F-cost-four-parts-hard', '2.11F', 'Cost to make (4 parts)', 'hard', 'integer', () => costToMake(4, 5, 60)),
]
