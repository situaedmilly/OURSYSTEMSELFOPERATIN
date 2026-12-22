const SUPPORTED_SCHEMA_KEYWORDS = new Set([
  "$id", "$schema", "additionalProperties", "const", "enum", "format",
  "items", "minLength", "pattern", "properties", "required", "title", "type"
]);

function inspectSchema(schema, path, errors) {
  for (const key of Object.keys(schema)) {
    if (!SUPPORTED_SCHEMA_KEYWORDS.has(key)) errors.push("SCHEMA_KEYWORD_UNSUPPORTED:" + path + ":" + key);
  }
  for (const [key, child] of Object.entries(schema.properties ?? {})) {
    inspectSchema(child, path + "." + key, errors);
  }
  if (schema.items) inspectSchema(schema.items, path + "[]", errors);
}

function canonical(value) {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return "[" + value.map(canonical).join(",") + "]";
  return "{" + Object.keys(value).sort().map(key => JSON.stringify(key) + ":" + canonical(value[key])).join(",") + "}";
}

function matchesType(value, type) {
  switch (type) {
    case "null": return value === null;
    case "object": return value !== null && typeof value === "object" && !Array.isArray(value);
    case "array": return Array.isArray(value);
    case "string": return typeof value === "string";
    case "boolean": return typeof value === "boolean";
    case "integer": return Number.isInteger(value);
    case "number": return typeof value === "number" && Number.isFinite(value);
    default: return false;
  }
}

function validFormat(value, format) {
  if (format === "date-time") {
    if (typeof value !== "string") return false;
    const match = value.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d+)?(Z|([+-])(\d{2}):(\d{2}))$/);
    if (!match) return false;
    const [, yearText, monthText, dayText, hourText, minuteText, secondText, , , offsetHourText, offsetMinuteText] = match;
    const year = Number(yearText);
    const month = Number(monthText);
    const day = Number(dayText);
    const hour = Number(hourText);
    const minute = Number(minuteText);
    const second = Number(secondText);
    const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
    const monthDays = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    const offsetHour = offsetHourText === undefined ? 0 : Number(offsetHourText);
    const offsetMinute = offsetMinuteText === undefined ? 0 : Number(offsetMinuteText);
    return month >= 1 && month <= 12 && day >= 1 && day <= monthDays[month - 1] &&
      hour <= 23 && minute <= 59 && second <= 59 &&
      offsetHour <= 23 && offsetMinute <= 59 && Number.isFinite(Date.parse(value));
  }
  if (format === "uuid") {
    return typeof value === "string" &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
  }
  return true;
}

function validateNode(value, schema, path, errors) {
  if (Object.hasOwn(schema, "const") && canonical(value) !== canonical(schema.const)) {
    errors.push("SCHEMA:" + path + ":CONST");
  }
  if (Array.isArray(schema.enum) && !schema.enum.some(item => canonical(item) === canonical(value))) {
    errors.push("SCHEMA:" + path + ":ENUM");
  }

  if (schema.type) {
    const types = Array.isArray(schema.type) ? schema.type : [schema.type];
    if (!types.some(type => matchesType(value, type))) {
      errors.push("SCHEMA:" + path + ":TYPE:" + types.join("|"));
      return;
    }
  }

  if (typeof value === "string") {
    if (Number.isInteger(schema.minLength) && value.length < schema.minLength) {
      errors.push("SCHEMA:" + path + ":MIN_LENGTH");
    }
    if (schema.pattern && !new RegExp(schema.pattern).test(value)) {
      errors.push("SCHEMA:" + path + ":PATTERN");
    }
    if (schema.format && !validFormat(value, schema.format)) {
      errors.push("SCHEMA:" + path + ":FORMAT:" + schema.format);
    }
  }

  if (typeof value === "number") {
    if (Number.isFinite(schema.minimum) && value < schema.minimum) {
      errors.push("SCHEMA:" + path + ":MINIMUM");
    }
  }

  if (Array.isArray(value)) {
    if (Number.isInteger(schema.minItems) && value.length < schema.minItems) {
      errors.push("SCHEMA:" + path + ":MIN_ITEMS");
    }
    if (schema.uniqueItems === true) {
      const values = value.map(canonical);
      if (new Set(values).size !== values.length) errors.push("SCHEMA:" + path + ":UNIQUE_ITEMS");
    }
    if (schema.items) value.forEach((item, index) => validateNode(item, schema.items, path + "[" + index + "]", errors));
  }

  if (value !== null && typeof value === "object" && !Array.isArray(value)) {
    for (const key of schema.required ?? []) {
      if (!Object.hasOwn(value, key)) errors.push("SCHEMA:" + path + ":REQUIRED:" + key);
    }
    const properties = schema.properties ?? {};
    for (const [key, childSchema] of Object.entries(properties)) {
      if (Object.hasOwn(value, key)) validateNode(value[key], childSchema, path + "." + key, errors);
    }
    if (schema.additionalProperties === false) {
      for (const key of Object.keys(value)) {
        if (!Object.hasOwn(properties, key)) errors.push("SCHEMA:" + path + ":UNKNOWN_PROPERTY:" + key);
      }
    }
  }
}

export function validateJsonSchema(value, schema) {
  const errors = [];
  inspectSchema(schema, "$", errors);
  if (errors.length) return errors;
  validateNode(value, schema, "$", errors);
  return errors;
}
