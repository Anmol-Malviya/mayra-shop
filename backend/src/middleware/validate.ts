import type { Request, Response, NextFunction } from "express";
import type { ZodObject, ZodRawShape } from "zod";

export function validate(schema: ZodObject<ZodRawShape>) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const parsed = schema.safeParse({
      body: req.body,
      query: req.query,
      params: req.params,
    });
    if (!parsed.success) {
      next(parsed.error);
      return;
    }
    const data = parsed.data as {
      body?: Request["body"];
      query?: Request["query"];
      params?: Request["params"];
    };
    req.body = data.body ?? req.body;
    req.query = data.query ?? req.query;
    req.params = data.params ?? req.params;
    next();
  };
}
