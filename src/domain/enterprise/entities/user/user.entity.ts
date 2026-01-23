import { Column, Entity } from 'typeorm'
import { Props } from '@/shared/types/props'
import { BaseEntity } from '../base/base.entity'

export type UserProps = Props<User>

@Entity('users')
export class User extends BaseEntity {
  @Column({ type: 'text' })
  readonly name: string

  @Column({ type: 'text', unique: true })
  readonly email: string

  @Column({ type: 'text' })
  readonly password: string

  private constructor (props: UserProps) {
    super()
    Object.assign(this, props)
  }

  static create (props: UserProps): User {
    return new User(props)
  }
}
