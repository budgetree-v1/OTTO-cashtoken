import axios, { type Method } from "axios";
import Cookies from "js-cookie";
import { apiconnector } from "./apiconnector";

type Options = {
  body?: Record<string, unknown> | FormData;
  params?: Record<string, string | number | boolean>;
};

/** Calls the API as the signed-in user and returns the answer's data. */
export const api = async <T,>(method: Method, url: string, { body, params }: Options = {}) => {
  const response = await apiconnector<{ data: T }>(
    method,
    url,
    body,
    { Authorization: `Bearer ${Cookies.get("access_token")}` },
    params
  );
  return response.data.data;
};

/** What the server said went wrong, or the fallback. */
export const errorMessage = (error: unknown, fallback: string): string => {
  const message = axios.isAxiosError(error) ? error.response?.data?.message : undefined;
  if (Array.isArray(message)) return message[0] ?? fallback;
  return message || fallback;
};

/** Drops empty filters and trims the rest, for a query string. */
export const cleanParams = (filters: Record<string, string>) =>
  Object.fromEntries(
    Object.entries(filters)
      .map(([key, value]) => [key, value.trim()])
      .filter(([, value]) => value)
  );

/** Window event: the wallet balance is no longer what the header shows. */
export const BALANCE_CHANGED = "balance-changed";
