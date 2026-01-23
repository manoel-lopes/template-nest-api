import { Global, Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { EntityClassOrSchema } from '@nestjs/typeorm/dist/interfaces/entity-class-or-schema.type'
import { UsersRepository } from '@/domain/application/repositories/users.repository'
import { CacheModule } from '@/infra/cache/cache.module'
import {
  CachedUsersRepository,
  TypeOrmUsersRepositoryToken,
} from '@/infra/cache/repositories/cached-users.repository'
import { EnvService } from '@/infra/env/env.service'
import { User } from '@/domain/enterprise/entities/user/user.entity'
import { TypeOrmUsersRepository } from './typeorm/typeorm-users.repository'

const entities: EntityClassOrSchema[] = [User]
const isCacheEnabled = (envService: EnvService) => envService.get('NODE_ENV') !== 'test'
const extractSchemaFromUrl = (url: string) => new URL(url).searchParams.get('schema') || ''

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
    { provide: TypeOrmUsersRepositoryToken, useClass: TypeOrmUsersRepository },
    TypeOrmUsersRepository,
    CachedUsersRepository,
    {
      provide: UsersRepository,
      useFactory: (envService: EnvService, cached: CachedUsersRepository, typeorm: TypeOrmUsersRepository) =>
        isCacheEnabled(envService) ? cached : typeorm,
      inject: [EnvService, CachedUsersRepository, TypeOrmUsersRepository],
    },
  ],
  exports: [UsersRepository],
})
export class RepositoriesModule {}
