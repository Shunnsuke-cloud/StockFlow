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

type InventoryLogRow = {
  id: string
  product_id: string
  product_name: string
  sku: string
  type: 'in' | 'out'
  quantity: number
  stock_before: number
  stock_after: number
  note: string
  created_at: string
}

type ProductInput = {
  name?: string
  sku?: string
  category?: string
  stockQuantity?: number
  minimumStock?: number
}

type InventoryLogInput = {
  productId?: string
  type?: 'in' | 'out'
  quantity?: number
  note?: string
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

const LOG_COLUMNS = `
  id,
  product_id,
  product_name,
  sku,
  type,
  quantity,
  stock_before,
  stock_after,
  note,
  created_at
`

const toProduct = (row: ProductRow) => ({
  id: row.id,
  name: row.name,
  sku: row.sku,
  category: row.category,
  stockQuantity: row.stock_quantity,
  minimumStock: row.minimum_stock,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
})

const toInventoryLog = (row: InventoryLogRow) => ({
  id: row.id,
  productId: row.product_id,
  productName: row.product_name,
  sku: row.sku,
  type: row.type,
  quantity: row.quantity,
  stockBefore: row.stock_before,
  stockAfter: row.stock_after,
  note: row.note,
  createdAt: row.created_at,
})

const isNonNegativeInteger = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0

const isPositiveInteger = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value > 0

const isUniqueConstraintError = (error: unknown) =>
  error instanceof Error && error.message.toLowerCase().includes('unique')

const readProductInput = (body: ProductInput) => {
  const name = body.name?.trim()
  const sku = body.sku?.trim()
  const category = body.category?.trim()

  if (!name || !sku || !category) {
    return { error: '商品名、SKU、カテゴリは必須です。', status: 400 } as const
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
    .prepare(`SELECT ${PRODUCT_COLUMNS} FROM products WHERE id = ?`)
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
    .prepare(`SELECT ${PRODUCT_COLUMNS} FROM products ORDER BY created_at DESC`)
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
      return c.json({ message: '同じSKUの商品がすでに登録されています。' }, 409)
    }

    console.error(error)
    return c.json({ message: '商品登録中にエラーが発生しました。' }, 500)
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
      return c.json({ message: '同じSKUの商品がすでに登録されています。' }, 409)
    }

    console.error(error)
    return c.json({ message: '商品更新中にエラーが発生しました。' }, 500)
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

app.get('/api/inventory-logs', async (c) => {
  const result = await c.env.stockflow_db
    .prepare(
      `
      SELECT ${LOG_COLUMNS}
      FROM inventory_logs
      ORDER BY created_at DESC
      LIMIT 50
      `,
    )
    .all<InventoryLogRow>()

  return c.json(result.results.map(toInventoryLog))
})

app.post('/api/inventory-logs', async (c) => {
  const body = await c.req.json<InventoryLogInput>()
  const productId = body.productId?.trim()
  const type = body.type
  const note = body.note?.trim() ?? ''

  if (!productId || (type !== 'in' && type !== 'out')) {
    return c.json({ message: '商品と種別は必須です。' }, 400)
  }

  if (!isPositiveInteger(body.quantity)) {
    return c.json({ message: '数量は1以上の整数で入力してください。' }, 400)
  }

  const product = await c.env.stockflow_db
    .prepare(`SELECT ${PRODUCT_COLUMNS} FROM products WHERE id = ?`)
    .bind(productId)
    .first<ProductRow>()

  if (!product) {
    return c.json({ message: '商品が見つかりません。' }, 404)
  }

  const stockBefore = product.stock_quantity
  const signedQuantity = type === 'in' ? body.quantity : -body.quantity
  const stockAfter = stockBefore + signedQuantity

  if (stockAfter < 0) {
    return c.json({ message: '在庫数をマイナスにはできません。' }, 400)
  }

  const id = crypto.randomUUID()

  await c.env.stockflow_db.batch([
    c.env.stockflow_db
      .prepare(
        `
        UPDATE products
        SET stock_quantity = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
        `,
      )
      .bind(stockAfter, product.id),
    c.env.stockflow_db
      .prepare(
        `
        INSERT INTO inventory_logs (
          id,
          product_id,
          product_name,
          sku,
          type,
          quantity,
          stock_before,
          stock_after,
          note
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
      )
      .bind(
        id,
        product.id,
        product.name,
        product.sku,
        type,
        body.quantity,
        stockBefore,
        stockAfter,
        note,
      ),
  ])

  const row = await c.env.stockflow_db
    .prepare(`SELECT ${LOG_COLUMNS} FROM inventory_logs WHERE id = ?`)
    .bind(id)
    .first<InventoryLogRow>()

  return c.json(
    {
      log: row ? toInventoryLog(row) : null,
      product: await getProductById(c.env.stockflow_db, product.id),
    },
    201,
  )
})

export default app
