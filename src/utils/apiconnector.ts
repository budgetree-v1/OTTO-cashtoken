import axios, { type AxiosRequestConfig, type AxiosResponse, type Method } from "axios";


export const axiosInstance = axios.create({});

export const apiconnector = async <T>(
  method: Method,
  url: string,
  bodyData?: Record<string, unknown> | FormData, 
  headers?: Record<string, string>,
  params?: Record<string, string | number | boolean>
): Promise<AxiosResponse<T>> => {
  const config: AxiosRequestConfig = {
    method,
    url,
    data: bodyData || undefined,
    headers: headers || undefined,
    params: params || undefined
  };

  return axiosInstance(config);
};
