import {sqliteTable,text,integer} from 'drizzle-orm/sqlite-core'
export const records=sqliteTable('records',{owner:text().primaryKey(),rev:integer().notNull(),payload:text().notNull()})
