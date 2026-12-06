/**
 * Structural checks aligned with `src/parsers/jsonSchema.ts` (`parseJsonSchemaWithQueries` /
 * `schemaFromJsonData`) so `POST /schema` rejects the same bad inputs as the app importer.
 * Optional `queries` and other top-level fields are left untouched in the stored text.
 */
function validateSchemaLikeApp(data: unknown): void {
  if (data == null || typeof data !== "object")
    throw new Error("Root must be an object");
  const o = data as { tables?: unknown };
  if (!Array.isArray(o.tables)) {
    throw new Error('Missing "tables" array');
  }

  o.tables.forEach((jt, i) => {
    if (jt == null || typeof jt !== "object") {
      throw new Error(`tables[${i}]: expected object`);
    }
    const t = jt as { name?: unknown; columns?: unknown };
    if (typeof t.name !== "string" || !t.name) {
      throw new Error(`tables[${i}]: missing name`);
    }
    if (!Array.isArray(t.columns)) {
      throw new Error(`tables[${i}]: columns must be an array`);
    }
    t.columns.forEach((jc, j) => {
      if (jc == null || typeof jc !== "object") {
        throw new Error(`tables[${i}].columns[${j}]: expected object`);
      }
      if (typeof (jc as { name?: unknown }).name !== "string") {
        throw new Error(`tables[${i}].columns[${j}]: missing name`);
      }
    });
  });
}

/**
 * @throws same class of errors as the in-app `parseJsonSchema` path for invalid `tables` / `columns`
 */
export function assertSchemaJsonText(raw: string): { text: string } {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    throw new Error("Invalid JSON");
  }
  validateSchemaLikeApp(data);
  return { text: raw };
}
