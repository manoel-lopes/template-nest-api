import { Inject, Injectable } from '@nestjs/common'
import { UsersRepository } from '@/domain/application/repositories/users.repository'
import { RedisCacheService } from '@/infra/cache/redis-cache.service'
import type { User, UserProps } from '@/domain/enterprise/entities/user/user.entity'
import { BaseCachedRepository } from './base/base-cached.repository'

export const TypeOrmUsersRepositoryToken = Symbol('TypeOrmUsersRepositoryToken')

@Injectable()
export class CachedUsersRepository extends BaseCachedRepository implements UsersRepository {
  private readonly userIdToEmail = new Map<string, string>()
  private readonly USER_TTL = 60 * 60

  constructor (
    protected readonly cacheService: RedisCacheService,
    @Inject(TypeOrmUsersRepositoryToken)
    private readonly usersRepository: UsersRepository
  ) {
    super(cacheService)
  }

  async create (props: UserProps): Promise<User> {
    const user = await this.usersRepository.create(props)
    this.userIdToEmail.set(user.id, user.email)
    await Promise.all([
      this.setCache(this.getUserCacheKey(user.id), user, this.USER_TTL),
      this.setCache(this.getUserByEmailCacheKey(user.email), user, this.USER_TTL),
      this.invalidateCachePattern(this.getUsersListCachePattern()),
    ])
    return user
  }

  async findById (userId: string): Promise<User | null> {
    const cacheKey = this.getUserCacheKey(userId)
    const cached = await this.getFromCache<User>(cacheKey)
    if (cached) {
      this.userIdToEmail.set(cached.id, cached.email)
      return cached
    }
    const user = await this.usersRepository.findById(userId)
    if (user) {
      this.userIdToEmail.set(user.id, user.email)
      await this.setCache(cacheKey, user, this.USER_TTL)
    }
    return user
  }

  async findByEmail (email: string): Promise<User | null> {
    const cacheKey = this.getUserByEmailCacheKey(email)
    const cached = await this.getFromCache<User>(cacheKey)
    if (cached) {
      this.userIdToEmail.set(cached.id, cached.email)
      return cached
    }
    const user = await this.usersRepository.findByEmail(email)
    if (user) {
      this.userIdToEmail.set(user.id, user.email)
      await this.setCache(cacheKey, user, this.USER_TTL)
    }
    return user
  }

  private getUserCacheKey (id: string): string {
    return `user:${id}`
  }

  private getUserByEmailCacheKey (email: string): string {
    return `user:email:${email}`
  }

  private getUsersListCachePattern (): string {
    return 'users:list:*'
  }
}
