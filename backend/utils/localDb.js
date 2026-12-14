import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';

function getStorePath() {
  return path.resolve(process.cwd(), process.env.LOCAL_DB_PATH || '.local-db.json');
}

let memoryStore = null;

/**
 * Clears cached in-memory local store state (useful in isolated tests).
 */
export function resetLocalStoreCache() {
  memoryStore = null;
}

/**
 * Returns true when running locally without a MongoDB connection URI.
 */
export function isUsingLocalDb() {
  const uri = (process.env.MONGO_URI || '').trim();
  return !uri || uri.toLowerCase() === 'local' || !uri.startsWith('mongodb');
}

function generateObjectId() {
  return crypto.randomBytes(12).toString('hex');
}

function loadStore() {
  if (memoryStore) return memoryStore;
  const storePath = getStorePath();
  if (fs.existsSync(storePath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(storePath, 'utf8'));
      memoryStore = {
        users: Array.isArray(parsed.users) ? parsed.users : [],
        products: Array.isArray(parsed.products) ? parsed.products : [],
        orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      };
      return memoryStore;
    } catch {
      // Fall through to empty initialized store on parse failure.
    }
  }
  memoryStore = { users: [], products: [], orders: [] };
  flushStore();
  return memoryStore;
}

function flushStore() {
  fs.writeFileSync(getStorePath(), JSON.stringify(memoryStore, null, 2), 'utf8');
}

function getByPath(obj, dotPath) {
  return dotPath.split('.').reduce((acc, part) => (acc == null ? undefined : acc[part]), obj);
}

function matchesFilter(doc, filter = {}) {
  for (const [key, condition] of Object.entries(filter)) {
    if (condition === undefined) continue;
    if (key === '$or' && Array.isArray(condition)) {
      const anyMatch = condition.some((subFilter) => matchesFilter(doc, subFilter));
      if (!anyMatch) return false;
      continue;
    }
    const value = getByPath(doc, key);

    if (condition && typeof condition === 'object' && !Array.isArray(condition)) {
      if ('$in' in condition) {
        const list = (condition.$in || []).map((v) => String(v));
        if (!list.includes(String(value))) return false;
        continue;
      }
      if ('$regex' in condition) {
        const flags = condition.$options || '';
        const regex =
          condition.$regex instanceof RegExp
            ? condition.$regex
            : new RegExp(condition.$regex, flags);
        if (!regex.test(String(value || ''))) return false;
        continue;
      }
    }

    if (String(value) !== String(condition)) {
      return false;
    }
  }
  return true;
}

async function normalizeUserPassword(doc, previousHash) {
  if (!doc.password) return doc;
  const looksHashed = /^\$2[aby]\$\d{2}\$/.test(String(doc.password));
  if (looksHashed && doc.password === previousHash) {
    return doc;
  }
  if (!looksHashed) {
    const salt = await bcrypt.genSalt(10);
    doc.password = await bcrypt.hash(String(doc.password), salt);
  }
  return doc;
}

function projectRecord(rawRecord, { selectSpec, populateSpecs }) {
  const clone = structuredClone(rawRecord);

  if (populateSpecs && populateSpecs.length > 0) {
    const store = loadStore();
    for (const { field, fields } of populateSpecs) {
      if (field === 'user' && clone.user) {
        const refUser = store.users.find((u) => String(u._id) === String(clone.user));
        if (refUser) {
          const picked = { _id: refUser._id };
          const tokens = (fields || '').split(/\s+/).filter(Boolean);
          for (const token of tokens) {
            if (token !== 'id' && token !== '_id' && refUser[token] !== undefined) {
              picked[token] = refUser[token];
            }
          }
          clone.user = picked;
        }
      }
    }
  }

  if (selectSpec) {
    const tokens = selectSpec.split(/\s+/).filter(Boolean);
    for (const token of tokens) {
      if (token.startsWith('-')) {
        delete clone[token.slice(1)];
      }
    }
  }

  return clone;
}

class LocalQuery {
  constructor(executor, isSingle = false) {
    this._executor = executor;
    this._isSingle = isSingle;
    this._limit = null;
    this._skip = 0;
    this._sortSpec = null;
    this._selectSpec = null;
    this._populateSpecs = [];
  }

  limit(n) {
    const num = Number(n);
    this._limit = Number.isFinite(num) && num > 0 ? num : null;
    return this;
  }

  skip(n) {
    const num = Number(n);
    this._skip = Number.isFinite(num) && num > 0 ? num : 0;
    return this;
  }

  sort(spec) {
    this._sortSpec = spec;
    return this;
  }

  select(fields) {
    this._selectSpec = fields;
    return this;
  }

  populate(field, fields) {
    this._populateSpecs.push({ field, fields });
    return this;
  }

  async exec() {
    return this._executor({
      limit: this._limit,
      skip: this._skip,
      sortSpec: this._sortSpec,
      selectSpec: this._selectSpec,
      populateSpecs: this._populateSpecs,
      isSingle: this._isSingle,
    });
  }

  then(resolve, reject) {
    return this.exec().then(resolve, reject);
  }
}

function createLocalModel(collectionName, defaults = {}) {
  const wrapDocument = (rawDoc, options = {}) => {
    const view = projectRecord(rawDoc, options);
    const store = loadStore();

    if (collectionName === 'users') {
      view.matchPassword = async function matchPassword(enteredPassword) {
        const current = store.users.find((u) => String(u._id) === String(rawDoc._id)) || rawDoc;
        return bcrypt.compare(String(enteredPassword), String(current.password || ''));
      };
    }

    view.save = async function save() {
      const now = new Date().toISOString();
      const targetList = store[collectionName];
      const existingIndex = targetList.findIndex((item) => String(item._id) === String(this._id));

      const dataToSave = { ...this };
      delete dataToSave.save;
      delete dataToSave.matchPassword;

      if (!dataToSave._id) {
        dataToSave._id = generateObjectId();
      }
      if (!dataToSave.createdAt) {
        dataToSave.createdAt = now;
      }
      dataToSave.updatedAt = now;

      if (collectionName === 'orders' && dataToSave.user && typeof dataToSave.user === 'object') {
        dataToSave.user = dataToSave.user._id || dataToSave.user;
      }

      if (collectionName === 'users') {
        const prevHash = existingIndex >= 0 ? targetList[existingIndex].password : undefined;
        await normalizeUserPassword(dataToSave, prevHash);
      }

      if (collectionName === 'products' && Array.isArray(dataToSave.reviews)) {
        dataToSave.reviews = dataToSave.reviews.map((rev) => ({
          _id: rev._id || generateObjectId(),
          createdAt: rev.createdAt || now,
          updatedAt: rev.updatedAt || now,
          ...rev,
        }));
      }

      const plain = structuredClone(dataToSave);
      if (existingIndex >= 0) {
        targetList[existingIndex] = { ...targetList[existingIndex], ...plain };
      } else {
        targetList.push(plain);
      }
      flushStore();
      return wrapDocument(
        existingIndex >= 0 ? targetList[existingIndex] : plain,
        options
      );
    };

    return view;
  };

  return class LocalModel {
    constructor(data = {}) {
      const now = new Date().toISOString();
      Object.assign(
        this,
        structuredClone(defaults),
        structuredClone(data),
        { _id: data._id || generateObjectId(), createdAt: now, updatedAt: now }
      );
      return wrapDocument(this);
    }

    static find(filter = {}) {
      return new LocalQuery(async ({ limit, skip, sortSpec, selectSpec, populateSpecs }) => {
        const store = loadStore();
        let rows = store[collectionName].filter((doc) => matchesFilter(doc, filter));

        if (sortSpec && typeof sortSpec === 'object') {
          const entries = Object.entries(sortSpec);
          rows = [...rows].sort((a, b) => {
            for (const [field, dir] of entries) {
              const av = a[field] ?? 0;
              const bv = b[field] ?? 0;
              if (av !== bv) {
                return dir < 0 ? (bv > av ? 1 : -1) : (av > bv ? 1 : -1);
              }
            }
            return 0;
          });
        }

        if (skip > 0) rows = rows.slice(skip);
        if (limit !== null) rows = rows.slice(0, limit);

        return rows.map((row) => wrapDocument(row, { selectSpec, populateSpecs }));
      }, false);
    }

    static findOne(filter = {}) {
      return new LocalQuery(async ({ selectSpec, populateSpecs }) => {
        const store = loadStore();
        const found = store[collectionName].find((doc) => matchesFilter(doc, filter));
        return found ? wrapDocument(found, { selectSpec, populateSpecs }) : null;
      }, true);
    }

    static findById(id) {
      return LocalModel.findOne({ _id: id });
    }

    static async countDocuments(filter = {}) {
      const store = loadStore();
      return store[collectionName].filter((doc) => matchesFilter(doc, filter)).length;
    }

    static async create(data) {
      const doc = new LocalModel(data);
      return doc.save();
    }

    static async insertMany(items = []) {
      const store = loadStore();
      const now = new Date().toISOString();
      const inserted = items.map((item) => {
        const record = {
          ...structuredClone(defaults),
          ...structuredClone(item),
          _id: item._id || generateObjectId(),
          createdAt: item.createdAt || now,
          updatedAt: item.updatedAt || now,
        };
        store[collectionName].push(record);
        return wrapDocument(record);
      });
      flushStore();
      return inserted;
    }

    static async deleteOne(filter = {}) {
      const store = loadStore();
      const idx = store[collectionName].findIndex((doc) => matchesFilter(doc, filter));
      if (idx >= 0) {
        store[collectionName].splice(idx, 1);
        flushStore();
        return { deletedCount: 1 };
      }
      return { deletedCount: 0 };
    }

    static async deleteMany(filter = {}) {
      const store = loadStore();
      const before = store[collectionName].length;
      if (Object.keys(filter).length === 0) {
        store[collectionName] = [];
      } else {
        store[collectionName] = store[collectionName].filter((doc) => !matchesFilter(doc, filter));
      }
      flushStore();
      return { deletedCount: before - store[collectionName].length };
    }
  };
}

/**
 * Seeds sample users and products into the local JSON store if empty.
 */
export async function ensureLocalDbSeeded(usersData, productsData) {
  const store = loadStore();
  if (store.users.length > 0 && store.products.length > 0) return;

  const now = new Date().toISOString();
  if (store.users.length === 0) {
    store.users = usersData.map((u) => ({
      isAdmin: false,
      ...structuredClone(u),
      _id: generateObjectId(),
      createdAt: now,
      updatedAt: now,
    }));
  }

  const adminUserId = store.users[0]._id;
  if (store.products.length === 0) {
    store.products = productsData.map((p) => ({
      reviews: [],
      rating: 0,
      numReviews: 0,
      ...structuredClone(p),
      user: adminUserId,
      _id: generateObjectId(),
      createdAt: now,
      updatedAt: now,
    }));
  }

  flushStore();
}

/**
 * Returns a model proxy that delegates to local JSON storage without MongoDB
 * or to the Mongoose model once a mongodb:// / mongodb+srv:// URI is provided.
 */
export function createSwitchableModel(modelName, schema, collectionName, defaults = {}) {
  let realModel = null;
  let localModel = null;

  const getTarget = () => {
    if (isUsingLocalDb()) {
      if (!localModel) localModel = createLocalModel(collectionName, defaults);
      return localModel;
    }
    if (!realModel) {
      realModel = mongoose.models[modelName] || mongoose.model(modelName, schema);
    }
    return realModel;
  };

  function ModelDispatcher(...args) {
    const Target = getTarget();
    return new Target(...args);
  }

  return new Proxy(ModelDispatcher, {
    construct(_, args) {
      const Target = getTarget();
      return new Target(...args);
    },
    get(_, prop) {
      const Target = getTarget();
      const value = Target[prop];
      return typeof value === 'function' ? value.bind(Target) : value;
    },
  });
}
