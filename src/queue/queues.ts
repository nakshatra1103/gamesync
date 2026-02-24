import { Queue } from 'bullmq'
import { rdb } from '../cache/client'
import type { PostMatchJob } from '../types'

const connection = rdb

export const postMatchQueue = new Queue<PostMatchJob>('postmatch', {
  connection,
  defaultJobOptions: {
    attempts: 4,
    backoff: { type: 'exponential', delay: 2000 },
    removeOnComplete: { count: 200 },
    removeOnFail: { count: 50 },
  },
})
