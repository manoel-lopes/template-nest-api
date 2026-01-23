import type { PaginatedItems } from '@/core/domain/application/paginated-items'
import type { PaginationParams } from '@/core/domain/application/pagination-params'
import type { BaseEntity } from '@/domain/enterprise/entities/base/base.entity'

export type FindManyItemsByParams<Item> = {
  where: {
    [key in keyof Item]?: Item[key]
  }
  params: PaginationParams
}

export abstract class BaseInMemoryRepository<Item extends BaseEntity> {
  protected items: Item[] = []

  async save (item: Item): Promise<void> {
    this.items.push(item)
  }

  async findById (id: string): Promise<Item | null> {
    return this.items.find((item) => item.id === id) ?? null
  }

  async delete (id: string | string[]): Promise<void> {
    const ids = Array.isArray(id) ? id : [id]
    this.items = this.items.filter((item) => !ids.includes(item.id))
  }

  protected async findManyItems ({
    page = 1,
    pageSize = 10,
    order = 'desc',
  }: PaginationParams): Promise<PaginatedItems<Item>> {
    const items = this.sortItems(this.items, order).slice((page - 1) * pageSize, page * pageSize)
    return this.paginate({ items, page, pageSize, order })
  }

  protected async findManyItemsBy ({ where, params }: FindManyItemsByParams<Item>): Promise<PaginatedItems<Item>> {
    const { page = 1, pageSize = 20, order = 'desc' } = params
    const filteredItems = this.filterItems(this.items, where)
    const sortedItems = this.sortItems(filteredItems, order)
    const paginatedItems = sortedItems.slice((page - 1) * pageSize, page * pageSize)
    const totalItems = filteredItems.length
    const totalPages = Math.ceil(totalItems / pageSize)
    return {
      page,
      pageSize,
      totalItems,
      totalPages,
      items: paginatedItems,
      order,
    }
  }

  protected paginate<T extends BaseEntity>({
    items,
    page = 1,
    pageSize = 10,
    order = 'desc',
  }: PaginationParams & { items: T[] }): PaginatedItems<T> {
    const totalItems = items.length
    const totalPages = Math.ceil(totalItems / pageSize)
    const paginatedItems = this.sortItems(items, order).slice((page - 1) * pageSize, page * pageSize)
    return {
      page,
      pageSize,
      totalItems,
      totalPages,
      items: paginatedItems,
      order,
    }
  }

  protected async findOneBy<Value>(key: keyof Item, value: Value): Promise<Item | null> {
    return this.items.find((item) => item[key] === value) ?? null
  }

  protected async deleteManyBy<Value>(key: keyof Item, value: Value | Value[]): Promise<void> {
    const values = Array.isArray(value) ? value : [value]
    this.items = this.items.filter((item) => !values.includes(item[key] as Value))
  }

  async updateOne (data: { id: string } & Record<string, unknown>): Promise<Item> {
    const { id, ...updateData } = data
    const index = this.items.findIndex((item) => item.id === id)
    const item = this.items[index]
    const cleanedData = this.cleanData(updateData)
    const updatedItem = { ...item, ...cleanedData, updatedAt: new Date() }
    this.items[index] = updatedItem
    return updatedItem
  }

  private filterItems (
    items: Item[],
    where: Partial<Item>
  ): Item[] {
    return items.filter((item) => {
      for (const key in where) {
        if (Object.prototype.hasOwnProperty.call(where, key) && item[key] !== where[key]) {
          return false
        }
      }
      return true
    })
  }

  private sortItems<T extends BaseEntity>(items: T[], order: 'asc' | 'desc'): T[] {
    return items.sort((a, b) =>
      order === 'asc' ? a.createdAt.getTime() - b.createdAt.getTime() : b.createdAt.getTime() - a.createdAt.getTime()
    )
  }

  private cleanData (data: Record<string, unknown>) {
    return Object.fromEntries(Object.entries(data).filter(([_, value]) => value))
  }
}
