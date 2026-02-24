import { Server, Socket } from 'socket.io'
import * as roomSvc from '../modules/rooms/rooms.service'
import { rdb, KEYS } from '../cache/client'

export const registerRoomEvents = (io: Server, socket: Socket) => {
  const user = socket.data.user

  socket.on('room:join', async (roomId: string, ack?: Function) => {
    try {
      await roomSvc.joinRoom(roomId, user.id)
      socket.join(roomId)
      await rdb.setex(KEYS.presence(user.id), 120, roomId)

      const players = await getPresence(io, roomId)
      io.to(roomId).emit('room:players', players)
      ack?.({ ok: true })
    } catch (err: unknown) {
      ack?.({ ok: false, error: (err as Error).message })
    }
  })

  socket.on('room:leave', async (roomId: string) => {
    socket.leave(roomId)
    await roomSvc.leaveRoom(roomId, user.id)
    await rdb.del(KEYS.presence(user.id))

    const players = await getPresence(io, roomId)
    io.to(roomId).emit('room:players', players)
  })

  socket.on('room:ready', (roomId: string) => {
    io.to(roomId).emit('room:player_ready', { userId: user.id })
  })

  socket.on('room:chat', (roomId: string, text: string) => {
    if (typeof text !== 'string' || text.trim().length === 0) return
    const safe = text.slice(0, 200).trim()
    io.to(roomId).emit('room:chat', {
      userId: user.id,
      username: user.username,
      text: safe,
      ts: Date.now(),
    })
  })
}

const getPresence = async (io: Server, roomId: string) => {
  const sockets = await io.in(roomId).fetchSockets()
  return sockets.map(s => ({
    id: s.data.user.id,
    username: s.data.user.username,
    elo: s.data.user.elo,
  }))
}
