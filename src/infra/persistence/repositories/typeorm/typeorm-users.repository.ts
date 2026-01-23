import { Repository } from 'typeorm'
import { Injectable } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { UsersRepository } from '@/domain/application/repositories/users.repository'
import { User, UserProps } from '@/domain/enterprise/entities/user/user.entity'
import { BaseTypeOrmRepository } from './base/base-typeorm.repository'

@Injectable()
export class TypeOrmUsersRepository extends BaseTypeOrmRepository<User> implements UsersRepository {
  constructor (@InjectRepository(User) repository: Repository<User>) {
    super(repository)
  }

  async create (props: UserProps): Promise<User> {
    const user = User.create(props)
    await this.save(user)
    return user
  }

  async findByEmail (email: string): Promise<User | null> {
    return this.findOne({ where: { email } })
  }
}
