export class BlogPersistenceError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly latestUpdatedAt?: string;
  public readonly latestRevision?: number;

  constructor(
    message: string,
    statusCode = 500,
    code = 'persistence_error',
    meta?: { latestUpdatedAt?: string; latestRevision?: number }
  ) {
    super(message);
    this.name = 'BlogPersistenceError';
    this.statusCode = statusCode;
    this.code = code;
    this.latestUpdatedAt = meta?.latestUpdatedAt;
    this.latestRevision = meta?.latestRevision;
  }
}

export class BlogPersistenceUnavailableError extends BlogPersistenceError {
  constructor(message: string, code = 'persistence_unavailable') {
    super(message, 503, code);
    this.name = 'BlogPersistenceUnavailableError';
  }
}

export class BlogConflictError extends BlogPersistenceError {
  constructor(
    message: string,
    meta?: { latestUpdatedAt?: string; latestRevision?: number }
  ) {
    super(message, 409, 'conflict', meta);
    this.name = 'BlogConflictError';
  }
}

export class BlogValidationError extends BlogPersistenceError {
  constructor(message: string, statusCode = 400, code = 'validation_error') {
    super(message, statusCode, code);
    this.name = 'BlogValidationError';
  }
}
