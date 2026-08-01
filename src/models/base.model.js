import { getDatabase } from '../database.js';

const toCamelCase = (value) => value.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
const toSnakeCase = (value) => value.replace(/([a-z0-9])([A-Z])/g, '$1_$2').toLowerCase();

const normalizeValue = (value) => {
  if (value instanceof Date) {
    return value.toISOString();
  }
  return value;
};

export const normalizeRow = (row) => {
  if (!row) {
    return null;
  }

  const normalized = {};
  Object.entries(row).forEach(([key, value]) => {
    normalized[toCamelCase(key)] = value;
  });

  if (normalized.id !== undefined) {
    normalized._id = normalized.id;
  }

  if (normalized.userId !== undefined) {
    normalized.user = normalized.userId;
  }

  if (normalized.departmentId !== undefined) {
    normalized.department = normalized.departmentId;
  }

  if (normalized.patientId !== undefined) {
    normalized.patient = normalized.patientId;
  }

  if (normalized.doctorId !== undefined) {
    normalized.doctor = normalized.doctorId;
  }

  return normalized;
};

const buildWhereClause = (query = {}, fieldMap = {}) => {
  const conditions = [];
  const values = [];

  const getColumnName = (key) => fieldMap[key] || toSnakeCase(key);

  Object.entries(query).forEach(([key, value]) => {
    if (value === undefined || value === null) {
      return;
    }

    if (value && typeof value === 'object' && !Array.isArray(value) && !(value instanceof Date)) {
      const entries = Object.entries(value);
      const operator = entries[0]?.[0];

      if (operator === '$in') {
        const placeholders = entries[0][1].map((_, index) => `$${values.length + index + 1}`).join(', ');
        conditions.push(`${getColumnName(key)} IN (${placeholders})`);
        values.push(...entries[0][1]);
        return;
      }

      if (operator === '$gte') {
        conditions.push(`${getColumnName(key)} >= $${values.length + 1}`);
        values.push(entries[0][1]);
        return;
      }

      if (operator === '$gt') {
        conditions.push(`${getColumnName(key)} > $${values.length + 1}`);
        values.push(entries[0][1]);
        return;
      }

      if (operator === '$lte') {
        conditions.push(`${getColumnName(key)} <= $${values.length + 1}`);
        values.push(entries[0][1]);
        return;
      }

      if (operator === '$lt') {
        conditions.push(`${getColumnName(key)} < $${values.length + 1}`);
        values.push(entries[0][1]);
        return;
      }

      if (operator === '$regex') {
        const pattern = String(entries[0][1]);
        const normalizedPattern = pattern.startsWith('%') || pattern.endsWith('%') ? pattern : `%${pattern}%`;
        conditions.push(`${getColumnName(key)} ILIKE $${values.length + 1}`);
        values.push(normalizedPattern);
        return;
      }
    }

    conditions.push(`${getColumnName(key)} = $${values.length + 1}`);
    values.push(normalizeValue(value));
  });

  return {
    text: conditions.length ? ` WHERE ${conditions.join(' AND ')}` : '',
    values,
  };
};

class SqlQueryBuilder {
  constructor(tableName, fieldMap, { query = {}, single = false } = {}) {
    this.tableName = tableName;
    this.fieldMap = fieldMap;
    this.query = query;
    this.single = single;
    this.populates = [];
    this.selectFields = null;
    this.limitRows = null;
    this.skipRows = null;
    this.sortOrder = null;
    this.leanMode = false;
  }

  populate(path, select) {
    this.populates.push({ path, select });
    return this;
  }

  select(fields) {
    this.selectFields = fields;
    return this;
  }

  lean() {
    this.leanMode = true;
    return this;
  }

  limit(limit) {
    this.limitRows = limit;
    return this;
  }

  skip(skip) {
    this.skipRows = skip;
    return this;
  }

  sort(sortObject) {
    this.sortOrder = sortObject;
    return this;
  }

  async execute() {
    const { text, values } = buildWhereClause(this.query, this.fieldMap);
    let sql = `SELECT * FROM ${this.tableName}${text}`;

    if (this.sortOrder) {
      const entries = Object.entries(this.sortOrder);
      if (entries.length) {
        const orderBy = entries.map(([key, direction]) => `${toSnakeCase(key)} ${direction === -1 ? 'DESC' : 'ASC'}`).join(', ');
        sql += ` ORDER BY ${orderBy}`;
      }
    }

    if (this.limitRows !== null) {
      sql += ` LIMIT ${this.limitRows}`;
    }

    if (this.skipRows !== null) {
      sql += ` OFFSET ${this.skipRows}`;
    }

    const db = getDatabase();
    if (!db) {
      throw new Error('Database not initialized');
    }

    const result = await db.query(sql, values);
    let rows = result.rows.map(normalizeRow);

    if (this.selectFields) {
      rows = rows.map((row) => this.applySelection(row));
    }

    if (this.populates.length) {
      rows = await this.applyPopulates(rows);
    }

    if (this.single) {
      return rows[0] || null;
    }

    return rows;
  }

  applySelection(row) {
    if (!row) {
      return row;
    }

    if (typeof this.selectFields === 'string') {
      if (this.selectFields.startsWith('-')) {
        const excluded = this.selectFields.slice(1).split(/\s+/).filter(Boolean);
        const nextRow = { ...row };
        excluded.forEach((field) => delete nextRow[field]);
        return nextRow;
      }

      const included = this.selectFields.split(/\s+/).filter(Boolean);
      const nextRow = {};
      included.forEach((field) => {
        if (row[field] !== undefined) {
          nextRow[field] = row[field];
        }
      });
      return nextRow;
    }

    return row;
  }

  async applyPopulates(rows) {
    const populated = [];
    for (const row of rows) {
      const nextRow = { ...row };
      for (const populate of this.populates) {
        const relationId = nextRow[populate.path + 'Id'] || nextRow[populate.path] || nextRow[`${populate.path}Id`];
        const relationTable = populate.path === 'user' ? 'users' : populate.path === 'department' ? 'departments' : populate.path === 'patient' ? 'patients' : populate.path === 'doctor' ? 'doctors' : null;
        if (relationId && relationTable) {
          const relatedResult = await getDatabase().query(`SELECT * FROM ${relationTable} WHERE id = $1 LIMIT 1`, [relationId]);
          const relatedRow = normalizeRow(relatedResult.rows[0]);
          if (relatedRow) {
            nextRow[populate.path] = relatedRow;
          }
        }
      }
      populated.push(nextRow);
    }
    return populated;
  }

  then(resolve, reject) {
    return this.execute().then(resolve, reject);
  }

  catch(reject) {
    return this.execute().catch(reject);
  }
}

export const createSqlModel = (tableName, fieldMap = {}) => {
  const createInstance = (method, query = {}, options = {}) => new SqlQueryBuilder(tableName, fieldMap, { query, single: method === 'findById' || method === 'findOne', ...options });

  return {
    async create(payload = {}) {
      const entries = Object.entries(payload).filter(([, value]) => value !== undefined);
      if (!entries.length) {
        return null;
      }

      const columns = entries.map(([key]) => fieldMap[key] || toSnakeCase(key)).join(', ');
      const placeholders = entries.map((_, index) => `$${index + 1}`).join(', ');
      const values = entries.map(([, value]) => normalizeValue(value));

      const db = getDatabase();
      const result = await db.query(`INSERT INTO ${tableName} (${columns}) VALUES (${placeholders}) RETURNING *`, values);
      return normalizeRow(result.rows[0]);
    },

    findById(id) {
      return createInstance('findById', { id });
    },

    findOne(query = {}) {
      return createInstance('findOne', query);
    },

    find(query = {}) {
      return createInstance('find', query);
    },

    async update(id, payload = {}) {
      const entries = Object.entries(payload).filter(([, value]) => value !== undefined);
      if (!entries.length) {
        return this.findById(id);
      }

      const assignments = entries.map(([key], index) => `${fieldMap[key] || toSnakeCase(key)} = $${index + 2}`).join(', ');
      const values = entries.map(([, value]) => normalizeValue(value));
      const db = getDatabase();
      const result = await db.query(`UPDATE ${tableName} SET ${assignments} WHERE id = $1 RETURNING *`, [id, ...values]);
      return normalizeRow(result.rows[0]);
    },
  };
};
