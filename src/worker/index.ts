import { Hono } from 'hono'

const app = new Hono()

const products = [
  {
    id: 1,
    name: 'コーヒー豆 ブレンド',
    sku: 'COF-001',
    stockQuantity: 12,
    minimumStock: 5,
    category: '食品',
  },
  {
    id: 2,
    name: '紙コップ 250ml',
    sku: 'CUP-001',
    stockQuantity: 3,
    minimumStock: 10,
    category: '消耗品',
  },
  {
    id: 3,
    name: 'チョコレートシロップ',
    sku: 'SYP-001',
    stockQuantity: 8,
    minimumStock: 4,
    category: '食品',
  },
]

app.get('/api/health', (c) => {
  return c.json({
    message: 'StockFlow API is running',
    status: 'ok',
  })
})

app.get('/api/products', (c) => {
  return c.json(products)
})

export default app