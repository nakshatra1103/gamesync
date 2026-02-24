export class AppError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
    public readonly code?: string
  ) {
    super(message);
    this.name = 'AppError';
    Error.captureStackTrace(this, this.constructor);
  }
}

export const notFound = (what: string) => new AppError(404, `${what} not found`);
export const forbidden = (msg = 'Access denied') => new AppError(403, msg);
export const badRequest = (msg: string) => new AppError(400, msg);
export const conflict = (msg: string) => new AppError(409, msg);
export const unauthorized = () => new AppError(401, 'Authentication required');
