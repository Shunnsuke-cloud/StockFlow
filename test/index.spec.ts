import { env, createExecutionContext, waitOnExecutionContext } from 'cloudflare:test'
import { describe, expect, it, beforeEach } from 'vitest'
import worker from '../src'

const resetProductsTable = async () => {
  await env.stockflow_db.batch([
    env.stockflow_db.prepare('DROP TABLE IF EXISTS products'),
    env.stockflow_db.prepare(`
      CREATE TABLE products (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      sku TEXT NOT NULL UNIQUE,
      category TEXT NOT NULL,
      stock_quantity INTEGER NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
      minimum_stock INTEGER NOT NULL DEFAULT 0 CHECK (minimum_stock >= 0),
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `),
    env.stockflow_db.prepare('CREATE INDEX idx_products_sku ON products(sku)'),
    env.stockflow_db.prepare(
      'CREATE INDEX idx_products_category ON products(category)',
    ),
  ])
}

const fetchWorker = async (path: string, init?: RequestInit) => {
  const request = new Request(`http://example.com${path}`, init)
  const ctx = createExecutionContext()
  const response = await worker.fetch(request, env, ctx)
  await waitOnExecutionContext(ctx)
  return response
}

describe('StockFlow API', () => {
  beforeEach(async () => {
    await resetProductsTable()
  })

  it('responds to health checks', async () => {
    const response = await fetchWorker('/api/health')
    const body = await response.json<{ status: string }>()

    expect(response.status).toBe(200)
    expect(body.status).toBe('ok')
  })

  it('creates, lists, updates, and deletes products', async () => {
    const createResponse = await fetchWorker('/api/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Test Product',
        sku: 'TEST-001',
        category: 'Other',
        stockQuantity: 3,
        minimumStock: 5,
      }),
    })
    const created = await createResponse.json<{ id: string; name: string }>()

    expect(createResponse.status).toBe(201)
    expect(created.name).toBe('Test Product')

    const listResponse = await fetchWorker('/api/products')
    const products = await listResponse.json<Array<{ id: string }>>()

    expect(products).toHaveLength(1)
    expect(products[0].id).toBe(created.id)

    const updateResponse = await fetchWorker(`/api/products/${created.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Updated Product',
        sku: 'TEST-001',
        category: 'Other',
        stockQuantity: 8,
        minimumStock: 4,
      }),
    })
    const updated = await updateResponse.json<{
      name: string
      stockQuantity: number
    }>()

    expect(updateResponse.status).toBe(200)
    expect(updated.name).toBe('Updated Product')
    expect(updated.stockQuantity).toBe(8)

    const deleteResponse = await fetchWorker(`/api/products/${created.id}`, {
      method: 'DELETE',
    })

    expect(deleteResponse.status).toBe(204)

    const emptyListResponse = await fetchWorker('/api/products')
    const emptyProducts = await emptyListResponse.json<unknown[]>()

    expect(emptyProducts).toHaveLength(0)
  })
})
