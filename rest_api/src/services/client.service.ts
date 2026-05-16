import * as clientRepo from '../repositories/client.repository.js'
import type { Client } from '../types/api.types.js'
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
