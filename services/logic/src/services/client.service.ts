import * as clientRepo from '../repositories/client.repository.js'
import { pool } from '../config/database.js'
import type { Client, Order } from '../types/api.types.js'
import type { ListClientsFilters } from '../repositories/client.repository.js'

export async function listClients(filters: ListClientsFilters): Promise<Client[]> {
  return clientRepo.list(filters)
}

export async function getClientById(id: number): Promise<Client | null> {
  return clientRepo.findById(id)
}

export async function createClient(
  data: clientRepo.CreateClientInput
): Promise<Client> {
  return clientRepo.create(data)
}

export async function updateClient(
  id: number,
  data: clientRepo.UpdateClientInput
): Promise<Client | null> {
  return clientRepo.update(id, data)
}

export async function deleteClient(id: number): Promise<boolean> {
  return clientRepo.remove(id)
}

export async function getClientOrders(clientId: number, limit = 50, offset = 0): Promise<Order[]> {
  const result = await pool.query(
    `SELECT id, pharmacy_id, client_id, user_id, total, status, created_at, updated_at
     FROM orders WHERE client_id = $1
     ORDER BY created_at DESC LIMIT $2 OFFSET $3`,
    [clientId, limit, offset]
  )
  return result.rows.map((row: Record<string, unknown>) => ({
    id: Number(row.id),
    pharmacy_id: Number(row.pharmacy_id),
    client_id: row.client_id != null ? Number(row.client_id) : null,
    user_id: row.user_id != null ? Number(row.user_id) : null,
    total: String(row.total),
    status: String(row.status),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  }))
}
