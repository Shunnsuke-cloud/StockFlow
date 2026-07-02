import { Hono } from 'hono'

type Product = {
  id: string
  name: string
  sku: string
  stockQuantity: number
  minimumStock: number
  category: string
}

const app = new Hono()

let products: Product[] = [
  {
    id: '1',
    name: 'Coffee Beans Blend',
    sku: 'COF-001',
    stockQuantity: 12,
    minimumStock: 5,
    category: 'Food',
  },
  {
    id: '2',
    name: 'Paper Cup 250ml',
    sku: 'CUP-001',
    stockQuantity: 3,
    minimumStock: 10,
    category: 'Supplies',
  },
  {
    id: '3',
    name: 'Chocolate Syrup',
    sku: 'SYP-001',
    stockQuantity: 8,
    minimumStock: 4,
    category: 'Food',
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

app.post('/api/products', async (c) => {
  const body = await c.req.json<{
    name?: string
    sku?: string
    stockQuantity?: number
    minimumStock?: number
    category?: string
  }>()

  const name = body.name?.trim()
  const sku = body.sku?.trim()
  const category = body.category?.trim()

  if (!name || !sku || !category) {
    return c.json(
      { message: 'Name, SKU, and category are required.' },
      400,
    )
  }

  if (
    typeof body.stockQuantity !== 'number' ||
    typeof body.minimumStock !== 'number' ||
    body.stockQuantity < 0 ||
    body.minimumStock < 0
  ) {
    return c.json(
      { message: 'Stock values must be 0 or greater.' },
      400,
    )
  }

  const duplicateSku = products.some((product) => product.sku === sku)

  if (duplicateSku) {
    return c.json(
      { message: 'This SKU is already registered.' },
      409,
    )
  }

  const newProduct: Product = {
    id: crypto.randomUUID(),
    name,
    sku,
    stockQuantity: body.stockQuantity,
    minimumStock: body.minimumStock,
    category,
  }

  products = [...products, newProduct]

  return c.json(newProduct, 201)
})

export default app