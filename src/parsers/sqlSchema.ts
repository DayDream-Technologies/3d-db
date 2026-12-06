import { Parser } from "node-sql-parser";
import type { Column, Schema, Table } from "@/model/schema";

type CreateTableAst = {
  type: "create";
  keyword: string;
  table: Array<{ db?: string; table: string }>;
  create_definitions?: unknown[];
};

function isCreateTable(stmt: unknown): stmt is CreateTableAst {
  if (!stmt || typeof stmt !== "object") return false;
  const s = stmt as { type?: string; keyword?: string };
  return s.type === "create" && s.keyword === "table";
}

function getTableName(ast: CreateTableAst): string {
  const t = ast.table?.[0];
  if (!t?.table) throw new Error("CREATE TABLE missing table name");
  return t.table;
}

/** node-sql-parser nests names as column.expr.column or column.column.expr.value. */
function readColumnName(node: unknown): string | null {
  if (typeof node === "string") {
    const trimmed = node.trim();
    return trimmed || null;
  }
  if (!node || typeof node !== "object") return null;
  const n = node as { column?: unknown; expr?: unknown; value?: unknown };
  if (typeof n.value === "string" && n.value.trim()) return n.value.trim();
  if (typeof n.column === "string" && n.column.trim()) return n.column.trim();
  if (n.expr && typeof n.expr === "object") {
    const fromExpr = readColumnName(n.expr);
    if (fromExpr) return fromExpr;
  }
  if (n.column && typeof n.column === "object") {
    const fromColumn = readColumnName(n.column);
    if (fromColumn) return fromColumn;
  }
  return null;
}

function parseColumnDefinition(def: unknown): Column | null {
  if (!def || typeof def !== "object") return null;
  const d = def as {
    resource?: string;
    column?: unknown;
    definition?: { dataType?: string; length?: number };
    primary_key?: unknown;
    reference_definition?: {
      table: Array<{ table: string }>;
      definition: unknown[];
    };
    nullable?: { value: string };
    unique?: boolean;
    key?: string;
    constraint_type?: string;
  };

  if (d.resource !== "column") return null;
  const name = readColumnName(d.column);
  if (!name) return null;
  const dataType = d.definition?.dataType ?? "unknown";
  const length = d.definition?.length;
  const typeStr = (
    length != null ? `${String(dataType)}(${length})` : String(dataType)
  ).toLowerCase();

  const col: Column = {
    name,
    type: typeStr,
    nullable: d.nullable?.value !== "not null",
  };

  if (d.primary_key || d.key === "primary key") {
    col.primaryKey = true;
    col.nullable = false;
  }

  const ref = d.reference_definition;
  const refTable = ref?.table?.[0]?.table;
  const refColumn = ref?.definition?.[0]
    ? readColumnName(ref.definition[0])
    : null;
  if (refTable && refColumn) {
    col.foreignKey = {
      table: refTable,
      column: refColumn,
    };
  }

  return col;
}

function extractColumns(ast: CreateTableAst): Column[] {
  const defs = ast.create_definitions;
  if (!Array.isArray(defs)) return [];

  const columns: Column[] = [];
  const pkColumns = new Set<string>();

  for (const def of defs) {
    if (!def || typeof def !== "object") continue;
    const d = def as { constraint_type?: string; definition?: unknown[] };
    if (d.constraint_type === "primary key" && Array.isArray(d.definition)) {
      for (const pk of d.definition) {
        const pkName = readColumnName(pk);
        if (pkName) pkColumns.add(pkName);
      }
    }
  }

  for (const def of defs) {
    const col = parseColumnDefinition(def);
    if (col) {
      if (col.primaryKey || pkColumns.has(col.name)) {
        col.primaryKey = true;
        col.nullable = false;
      }
      columns.push(col);
    }
  }

  return columns;
}

export function parseSqlSchema(sql: string): Schema {
  const parser = new Parser();
  const ast = parser.astify(sql, { database: "postgresql" });
  const statements = Array.isArray(ast) ? ast : [ast];

  const tables: Table[] = [];

  for (const stmt of statements) {
    if (!isCreateTable(stmt)) continue;
    const name = getTableName(stmt);
    const columns = extractColumns(stmt);
    tables.push({ name, columns });
  }

  if (tables.length === 0) {
    throw new Error("No CREATE TABLE statements found (try PostgreSQL-style DDL)");
  }

  return {
    name: "SQL import",
    tables,
  };
}
