/**
 * Error thrown for any failed API call. `message` is always safe to show to the user.
 */
export class ApiError extends Error {
  constructor(message, status = 0) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

/**
 * Turns FastAPI's `detail` field into one readable sentence.
 *  - string            -> returned as is (business-rule errors)
 *  - array of problems -> Pydantic 422 errors, joined as "field: message"
 */
export function messageFromDetail(detail) {
  if (typeof detail === 'string' && detail.trim()) return detail
  if (Array.isArray(detail) && detail.length > 0) {
    return detail
      .map((problem) => {
        // `loc` looks like ["body", "tickets"]; drop the leading "body"/"query".
        const field = Array.isArray(problem.loc) ? problem.loc.slice(1).join('.') : ''
        return field ? `${field}: ${problem.msg}` : problem.msg
      })
      .join('; ')
  }
  return 'Something went wrong. Please try again.'
}
