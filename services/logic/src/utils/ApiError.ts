export class ApiError extends Error {
  constructor(
    public statusCode: number,
    message: string,
    public code?: string
  ) {
    super(message)
    this.name = 'ApiError'
    Object.setPrototypeOf(this, ApiError.prototype)
  }

  static unauthorized(message = 'Требуется авторизация') {
    return new ApiError(401, message, 'UNAUTHORIZED')
  }

  static forbidden(message = 'Доступ запрещён') {
    return new ApiError(403, message, 'FORBIDDEN')
  }

  static notFound(message = 'Ресурс не найден') {
    return new ApiError(404, message, 'NOT_FOUND')
  }

  static badRequest(message: string, code?: string) {
    return new ApiError(400, message, code ?? 'BAD_REQUEST')
  }

  static conflict(message: string) {
    return new ApiError(409, message, 'CONFLICT')
  }

  static internal(message = 'Внутренняя ошибка сервера') {
    return new ApiError(500, message, 'INTERNAL_ERROR')
  }
}
