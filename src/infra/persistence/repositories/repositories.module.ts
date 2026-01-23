import { Global, Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { EntityClassOrSchema } from '@nestjs/typeorm/dist/interfaces/entity-class-or-schema.type'
import { UsersRepository } from '@/domain/application/repositories/users.repository'
import { CacheModule } from '@/infra/cache/cache.module'
import { EnvService } from '@/infra/env/env.service'
import { User } from '@/domain/enterprise/entities/user/user.entity'
import { TypeOrmUsersRepository } from './typeorm/typeorm-users.repository'

const extractSchemaFromUrl = (url: string) => new URL(url).searchParams.get('schema') || ''
const entities: EntityClassOrSchema[] = [User]

@Global()
@Module({
  imports: [
    CacheModule,
    TypeOrmModule.forRootAsync({
      inject: [EnvService],
      useFactory: (envService: EnvService) => {
        const url = envService.getDatabaseUrl()
        const schema = extractSchemaFromUrl(url)
        return {
          type: 'postgres',
          url,
          schema,
          entities,
          synchronize: false,
          logging: envService.get('NODE_ENV') === 'development',
        }
      },
    }),
    TypeOrmModule.forFeature(entities),
  ],
  providers: [
    { provide: UsersRepository, useClass: TypeOrmUsersRepository },
  ],
  exports: [UsersRepository],
})
export class RepositoriesModule {}
