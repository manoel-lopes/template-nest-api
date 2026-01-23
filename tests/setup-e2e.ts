import { execSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { Logger } from '@nestjs/common'
import { config } from 'dotenv'
import { DataSource } from 'typeorm'
import { User } from '@/domain/enterprise/entities/user/user.entity'

Logger.overrideLogger(false)

config({ path: '.env', override: true })
config({ path: '.env.test', override: true })

process.on('unhandledRejection', (reason) => {
  if (reason instanceof Error && reason.message === 'Connection is closed.') {
    return
  }
  throw reason
})

function getBaseDatabaseUrl (): string {
  const databaseUrl = process.env.DATABASE_URL
  if (databaseUrl?.startsWith('postgresql://')) {
    return databaseUrl
  }
  const dbUser = process.env.DB_USER
  const dbPassword = process.env.DB_PASSWORD
  const dbHost = process.env.DB_HOST ?? 'localhost'
  const dbPort = process.env.DB_PORT ?? '5432'
  const dbName = process.env.DB_NAME
  return `postgresql://${dbUser}:${dbPassword}@${dbHost}:${dbPort}/${dbName}?schema=public`
}

function generateUniqueDatabaseURL (schemaId: string) {
  const baseDatabaseURL = getBaseDatabaseUrl()
  const url = new URL(baseDatabaseURL)
  url.searchParams.set('schema', schemaId)
  return url.toString()
}

function createDataSource (connectionString: string, schema: string): DataSource {
  return new DataSource({
    type: 'postgres',
    url: connectionString,
    schema,
    entities: [User],
    synchronize: false,
    logging: false,
  })
}

let schemaId: string
let dataSource: DataSource

beforeAll(async () => {
  schemaId = randomUUID()
  const baseDatabaseURL = getBaseDatabaseUrl()
  const databaseURL = generateUniqueDatabaseURL(schemaId)
  process.env.DATABASE_URL = databaseURL

  const tempDataSource = new DataSource({
    type: 'postgres',
    url: baseDatabaseURL.replace(/\?schema=.*$/, ''),
    synchronize: false,
  })
  await tempDataSource.initialize()
  await tempDataSource.query(`CREATE SCHEMA IF NOT EXISTS "${schemaId}"`)
  await tempDataSource.destroy()

  execSync(`DATABASE_URL="${databaseURL}" pnpm typeorm migration:run`, { stdio: 'pipe' })
  dataSource = createDataSource(databaseURL, schemaId)
  await dataSource.initialize()
})

afterAll(async () => {
  await dataSource.query(`DROP SCHEMA IF EXISTS "${schemaId}" CASCADE`)
  await dataSource.destroy()
})
