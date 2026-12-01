import { DataSource } from 'typeorm';
import { User } from '../users/entities/user.entity.js';
import { Course } from '../courses/entities/course.entity.js';
import { Student } from '../students/entities/student.entity.js';
import { Enrollment } from '../enrollments/entities/enrollment.entity.js';
import { InitialSchema1740000000000 } from './migrations/1740000000000-InitialSchema.js';

export const AppDataSource = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST ?? 'localhost',
  port: Number(process.env.DB_PORT ?? 5432),
  username: process.env.DB_USER ?? 'postgres',
  password: process.env.DB_PASSWORD ?? '',
  database: process.env.DB_NAME ?? 'coursehub',
  entities: [User, Course, Student, Enrollment],
  migrations: [InitialSchema1740000000000],
  synchronize: false,
});
