import { Question } from '../types'

type Op = '+' | '-' | '*'

const rand = (min: number, max: number) =>
  Math.floor(Math.random() * (max - min + 1)) + min

const mkQuestion = (id: number): Question => {
  const op: Op = (['+', '-', '*'] as Op[])[rand(0, 2)]
  let a: number, b: number

  switch (op) {
    case '*':
      a = rand(2, 12)
      b = rand(2, 12)
      break
    case '-':
      a = rand(20, 99)
      b = rand(1, a - 1)
      break
    default:
      a = rand(10, 79)
      b = rand(10, 79)
  }

  const answer = op === '+' ? a + b : op === '-' ? a - b : a * b

  return { id, text: `${a} ${op} ${b}`, answer }
}

export const generateQuestions = (count = 10): Question[] =>
  Array.from({ length: count }, (_, i) => mkQuestion(i + 1))
