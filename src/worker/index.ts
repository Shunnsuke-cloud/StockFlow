import { Hono } from 'hono'

type ProductRow = {
  id: string
  name: string
  sku: string
  category: string
  stock_quantity: number
  minimum_stock: number
  created_at: string
  updated_at: string
}

type Product = {
  id: string
  name: string
  sku: string
  category: string
  stockQuantity: number
  minimumStock: number
  createdAt: string
  updatedAt: string
}

type ProductInput = {
  name?: string
  sku?: string
  category?: string
  stockQuantity?: number
  minimumStock?: number
}

const app = new Hono<{ Bindings: Env }>()

const PRODUCT_COLUMNS = `
  id,
  name,
  sku,
  category,
  stock_quantity,
  minimum_stock,
  created_at,
  updated_at
`

const toProduct = (row: ProductRow): Product => ({
  id: row.id,
  name: row.name,
  sku: row.sku,
  category: row.category,
  stockQuantity: row.stock_quantity,
  minimumStock: row.minimum_stock,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
})

const isNonNegativeInteger = (value: unknown): value is number => {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0
}

const isUniqueConstraintError = (error: unknown) => {
  return (
    error instanceof Error &&
    error.message.toLowerCase().includes('unique')
  )
}

const readProductInput = (body: ProductInput) => {
  const name = body.name?.trim()
  const sku = body.sku?.trim()
  const category = body.category?.trim()

  if (!name || !sku || !category) {
    return {
      error: '商品名、SKU、カテゴリは必須です。',
      status: 400,
    } as const
  }

  if (
    !isNonNegativeInteger(body.stockQuantity) ||
    !isNonNegativeInteger(body.minimumStock)
  ) {
    return {
      error: '在庫数と在庫不足基準は0以上の整数で入力してください。',
      status: 400,
    } as const
  }

  return {
    value: {
      name,
      sku,
      category,
      stockQuantity: body.stockQuantity,
      minimumStock: body.minimumStock,
    },
  } as const
}

const getProductById = async (db: D1Database, id: string) => {
  const row = await db
    .prepare(
      `
      SELECT ${PRODUCT_COLUMNS}
      FROM products
      WHERE id = ?
      `,
    )
    .bind(id)
    .first<ProductRow>()

  return row ? toProduct(row) : null
}

app.get('/api/health', (c) => {
  return c.json({
    message: 'StockFlow API is running',
    status: 'ok',
  })
})

app.get('/api/products', async (c) => {
  const result = await c.env.stockflow_db
    .prepare(
      `
      SELECT ${PRODUCT_COLUMNS}
      FROM products
      ORDER BY created_at DESC
      `,
    )
    .all<ProductRow>()

  return c.json(result.results.map(toProduct))
})

app.get('/api/products/:id', async (c) => {
  const product = await getProductById(c.env.stockflow_db, c.req.param('id'))

  if (!product) {
    return c.json({ message: '商品が見つかりません。' }, 404)
  }

  return c.json(product)
})

app.post('/api/products', async (c) => {
  const parsed = readProductInput(await c.req.json<ProductInput>())

  if ('error' in parsed) {
    return c.json({ message: parsed.error }, parsed.status)
  }

  const id = crypto.randomUUID()
  const product = parsed.value

  try {
    await c.env.stockflow_db
      .prepare(
        `
        INSERT INTO products (
          id,
          name,
          sku,
          category,
          stock_quantity,
          minimum_stock
        )
        VALUES (?, ?, ?, ?, ?, ?)
        `,
      )
      .bind(
        id,
        product.name,
        product.sku,
        product.category,
        product.stockQuantity,
        product.minimumStock,
      )
      .run()
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return c.json(
        { message: '同じSKUの商品がすでに登録されています。' },
        409,
      )
    }

    console.error(error)

    return c.json(
      { message: '商品登録中にエラーが発生しました。' },
      500,
    )
  }

  return c.json(await getProductById(c.env.stockflow_db, id), 201)
})

app.put('/api/products/:id', async (c) => {
  const id = c.req.param('id')
  const parsed = readProductInput(await c.req.json<ProductInput>())

  if ('error' in parsed) {
    return c.json({ message: parsed.error }, parsed.status)
  }

  const product = parsed.value

  try {
    const result = await c.env.stockflow_db
      .prepare(
        `
        UPDATE products
        SET
          name = ?,
          sku = ?,
          category = ?,
          stock_quantity = ?,
          minimum_stock = ?,
          updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
        `,
      )
      .bind(
        product.name,
        product.sku,
        product.category,
        product.stockQuantity,
        product.minimumStock,
        id,
      )
      .run()

    if (result.meta.changes === 0) {
      return c.json({ message: '商品が見つかりません。' }, 404)
    }
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return c.json(
        { message: '同じSKUの商品がすでに登録されています。' },
        409,
      )
    }

    console.error(error)

    return c.json(
      { message: '商品更新中にエラーが発生しました。' },
      500,
    )
  }

  return c.json(await getProductById(c.env.stockflow_db, id))
})

app.delete('/api/products/:id', async (c) => {
  const result = await c.env.stockflow_db
    .prepare('DELETE FROM products WHERE id = ?')
    .bind(c.req.param('id'))
    .run()

  if (result.meta.changes === 0) {
    return c.json({ message: '商品が見つかりません。' }, 404)
  }

  return c.body(null, 204)
})

export default app
