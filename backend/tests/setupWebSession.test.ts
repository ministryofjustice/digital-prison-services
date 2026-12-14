/**
 * @jest-environment node
 */
import { AsyncLocalStorage, AsyncResource } from 'node:async_hooks'
import express from 'express'
import type { ErrorRequestHandler } from 'express'
import session from 'express-session'
import request from 'supertest'
import setupWebSession from '../setupWebSession'

jest.mock('../config', () => ({
  __esModule: true,
  default: {
    app: { production: false },
    redis: { enabled: false },
    hmppsCookie: { name: 'test-session', sessionSecret: 'test-secret', expiryMinutes: 5 },
  },
}))

describe('Session request context', () => {
  const context = new AsyncLocalStorage<string>()
  // Redis 3 invokes callbacks in the context of its shared socket, not the request.
  const storeContext = new AsyncResource('session-store')
  const originalGet = session.MemoryStore.prototype.get

  const createApp = () => {
    const app = express()
    app.use((req, res, next) => context.run(req.path, next))
    app.use(setupWebSession())
    app.get('/seed', (req, res) => {
      req.session.userDetails = { activeCaseLoadId: 'MDI', staffId: '1' }
      res.sendStatus(200)
    })
    app.get('/requests/:id', (req, res) => {
      res.json({ context: context.getStore(), userDetails: req.session.userDetails })
    })
    const errorHandler: ErrorRequestHandler = (error, req, res, next) => {
      res.status(503).json({ context: context.getStore(), message: error.message })
    }
    app.use(errorHandler)
    return app
  }

  afterEach(() => jest.restoreAllMocks())
  afterAll(() => {
    storeContext.emitDestroy()
    context.disable()
  })

  it('preserves independent request contexts after session-store callbacks', async () => {
    jest.spyOn(session.MemoryStore.prototype, 'get').mockImplementation(function get(sid, callback) {
      originalGet.call(this, sid, (error, data) => {
        storeContext.runInAsyncScope(callback, undefined, error, data)
      })
    })
    const agent = request.agent(createApp())
    await agent.get('/seed').expect(200)

    await Promise.all(
      ['first', 'second'].map(id =>
        agent
          .get(`/requests/${id}`)
          .expect(200)
          .expect({
            context: `/requests/${id}`,
            userDetails: { activeCaseLoadId: 'MDI', staffId: '1' },
          }),
      ),
    )
  })

  it('preserves request context and propagates session-store errors', async () => {
    jest.spyOn(session.MemoryStore.prototype, 'get').mockImplementation((sid, callback) => {
      storeContext.runInAsyncScope(callback, undefined, new Error('Session store unavailable'))
    })
    const agent = request.agent(createApp())
    await agent.get('/seed').expect(200)

    await agent
      .get('/requests/failed')
      .expect(503)
      .expect({ context: '/requests/failed', message: 'Session store unavailable' })
  })
})
