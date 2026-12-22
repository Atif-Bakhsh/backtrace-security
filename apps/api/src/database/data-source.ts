import { DataSource } from 'typeorm';
import { loadEnvironment } from '../config/environment';
import { databaseOptions } from './database.options';

/** Used by the TypeORM command line. */
export default new DataSource(databaseOptions(loadEnvironment().databaseUrl));
