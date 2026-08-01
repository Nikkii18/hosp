import test from 'node:test';
import assert from 'node:assert/strict';
import { initDatabase, getDatabase } from '../src/database.js';
import { createSqlModel } from '../src/models/base.model.js';

test('database initializes and supports basic CRUD operations', async () => {
  await initDatabase();
  const db = getDatabase();
  assert.ok(db);

  const User = createSqlModel('users');
  const created = await User.create({ name: 'Test User', email: 'test@example.com', password: 'secret', role: 'patient' });
  assert.ok(created.id);

  const fetched = await User.findById(created.id);
  assert.equal(fetched.email, 'test@example.com');
});
