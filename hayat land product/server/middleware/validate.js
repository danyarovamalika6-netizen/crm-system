import { ApiError } from "../utils/ApiError.js";

/**
 * Validates req.body / req.query / req.params against the given Zod schemas
 * and replaces them with the parsed (coerced) values on success.
 * Usage: validate({ body: createStudentSchema })
 */
export function validate(schemas) {
  return (req, _res, next) => {
    try {
      if (schemas.body) req.body = schemas.body.parse(req.body);
      if (schemas.query) req.query = schemas.query.parse(req.query);
      if (schemas.params) req.params = schemas.params.parse(req.params);
      next();
    } catch (err) {
      const details = err?.errors?.map((e) => ({ path: e.path.join("."), message: e.message })) || err;
      next(ApiError.badRequest("Ma'lumotlar noto'g'ri", details));
    }
  };
}
