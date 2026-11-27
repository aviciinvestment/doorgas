export type FieldErrors = Record<string, string[]>;

export type ActionResult<T = undefined> = {
  ok: boolean;
  message?: string;
  fieldErrors?: FieldErrors;
  data?: T;
};

export function actionError(message: string, fieldErrors?: FieldErrors): ActionResult<never> {
  const result: ActionResult<never> = { ok: false, message };

  if (fieldErrors && Object.keys(fieldErrors).length > 0) {
    result.fieldErrors = fieldErrors;
  }

  return result;
}

export function actionSuccess<T>(data?: T): ActionResult<T> {
  if (data === undefined) return { ok: true };
  return { ok: true, data };
}
