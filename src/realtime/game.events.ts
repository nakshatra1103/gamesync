import { Server, Socket } from 'socket.io'
import * as roomSvc from '../modules/rooms/rooms.service'
import { generateQuestions } from '../utils/questions'
import { postMatchQueue } from '../queue/queues'
import type { GameState, PlayerResult, Question } from '../types'

const activeGames = new Map<string, {
  state: GameState
  questions: Question[]
  timer: NodeJS.Timeout
  playerData: Map<string, { username: string; elo: number; score: number; correct: number; wrong: number }>
}>()

const GAME_DURATION_MS = 90_000
const POINTS_CORRECT = 10
const POINTS_WRONG = -2
const TOTAL_QUESTIONS = 10

export const registerGameEvents = (io: Server, socket: Socket) => {
  const user = socket.data.user

  socket.on('game:start', async (roomId: string, ack?: Function) => {
    try {
      const { matchId, players } = await roomSvc.startMatch(roomId, user.id)
      const questions = generateQuestions(TOTAL_QUESTIONS)

      const playerMap = new Map(
        players.map(p => [p.id, { username: p.username, elo: p.elo, score: 0, correct: 0, wrong: 0 }])
      )

      const state: GameState = {
        matchId,
        roomId,
        question: { id: questions[0].id, text: questions[0].text },
        questionIndex: 0,
        totalQuestions: TOTAL_QUESTIONS,
        scores: Object.fromEntries([...playerMap.entries()].map(([id]) => [id, 0])),
        endsAt: Date.now() + GAME_DURATION_MS,
      }

      const timer = setTimeout(() => endGame(io, roomId), GAME_DURATION_MS)
      activeGames.set(roomId, { state, questions, timer, playerData: playerMap })

      io.to(roomId).emit('game:started', state)
      ack?.({ ok: true })
    } catch (err: unknown) {
      ack?.({ ok: false, error: (err as Error).message })
    }
  })

  socket.on('game:answer', (roomId: string, answer: number) => {
    const game = activeGames.get(roomId)
    if (!game) return
    if (typeof answer !== 'number') return

    const { state, questions, playerData } = game
    const q = questions[state.questionIndex]
    const pdata = playerData.get(user.id)
    if (!pdata) return

    const correct = answer === q.answer

    if (correct) {
      pdata.score += POINTS_CORRECT
      pdata.correct++
    } else {
      pdata.score = Math.max(0, pdata.score + POINTS_WRONG)
      pdata.wrong++
    }

    state.scores[user.id] = pdata.score

    io.to(roomId).emit('game:score_update', {
      userId: user.id,
      score: pdata.score,
      correct,
    })

    if (correct) {
      const next = state.questionIndex + 1
      if (next >= TOTAL_QUESTIONS) {
        endGame(io, roomId)
      } else {
        state.questionIndex = next
        state.question = { id: questions[next].id, text: questions[next].text }
        io.to(roomId).emit('game:next_question', {
          question: state.question,
          questionIndex: next,
          solvedBy: user.username,
        })
      }
    }
  })
}

const endGame = async (io: Server, roomId: string) => {
  const game = activeGames.get(roomId)
  if (!game) return

  clearTimeout(game.timer)
  activeGames.delete(roomId)

  const { state, playerData } = game

  const results: PlayerResult[] = [...playerData.entries()].map(([userId, pd]) => ({
    userId,
    username: pd.username,
    score: pd.score,
    correct: pd.correct,
    wrong: pd.wrong,
    eloBefore: pd.elo,
    eloDelta: 0,
  }))

  io.to(roomId).emit('game:ended', {
    matchId: state.matchId,
    results: results.map(r => ({
      userId: r.userId,
      username: r.username,
      score: r.score,
      correct: r.correct,
      wrong: r.wrong,
    })),
  })

  await postMatchQueue.add('process', {
    matchId: state.matchId,
    roomId,
    results,
  })
}
