import { NextResponse } from "next/server";

export type ApiMeta = Record<string, string | number | boolean | null>;

export type ApiSuccess<T> = {
  data: T;
  error: null;
  meta: ApiMeta;
};

export type ApiErrorBody = {
  data: null;
  error: string;
  meta: ApiMeta;
};

export type ApiBody<T> = ApiSuccess<T> | ApiErrorBody;

export function apiSuccess<T>(data: T, meta: ApiMeta = {}): ApiSuccess<T> {
  return {
    data,
    error: null,
    meta: { fetchedAt: new Date().toISOString(), ...meta },
  };
}

export function apiError(
  message: string,
  meta: ApiMeta = {},
): ApiErrorBody {
  return {
    data: null,
    error: message,
    meta: { fetchedAt: new Date().toISOString(), ...meta },
  };
}

export function jsonResponse<T>(body: ApiBody<T>, status = 200) {
  return NextResponse.json(body, { status });
}
