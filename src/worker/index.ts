import { Hono } from 'hono'

const app = new Hono()

app.get('/api/health', (c) => {
  return c.json({
    message: 'StockFlow API is running',
    status: 'ok',
  })
})

export default app