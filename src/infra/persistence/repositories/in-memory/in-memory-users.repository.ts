import type { UsersRepository } from '@/domain/application/repositories/users.repository'
import { User, UserProps } from '@/domain/enterprise/entities/user/user.entity'
import { BaseInMemoryRepository as BaseRepository } from './base/base-in-memory.repository'

export class InMemoryUsersRepository extends BaseRepository<User> implements UsersRepository {
  async create (props: UserProps): Promise<User> {
    const user = User.create(props)
    await this.save(user)
    return user
  }

  async findByEmail (email: string): Promise<User | null> {
    return this.findOneBy('email', email)
  }
}
