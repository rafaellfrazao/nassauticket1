// Camada de persistência simples (arquivo JSON). Isolada para ser trocada por MySQL 8.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data.json');
let db = { senhas: [], auditoria: [] };
try { db = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch { /* primeira execução */ }

export const getDb = () => db;
export const save = () => fs.writeFileSync(FILE, JSON.stringify(db, null, 2));
