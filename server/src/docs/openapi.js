export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'EXAMLY API',
    version: '1.1.0',
    description:
      'Security-hardened, auditable REST API for the EXAMLY Online Examination Platform. Uses HttpOnly JWT session cookies paired with double-submit CSRF tokens and strict Origin validation.',
  },
  servers: [
    {
      url: '/',
      description: 'Current server origin (same-origin / Vite proxy)',
    },
  ],
  tags: [
    { name: 'Health', description: 'Service and database readiness checks' },
    { name: 'Authentication', description: 'Registration, login, logout, session, and CSRF token' },
    { name: 'Examinations', description: 'Server-authoritative timed examination lifecycle' },
    { name: 'History & Student Analytics', description: 'Student attempt history and topic insights' },
    { name: 'Admin Questions', description: 'Administrator question bank management' },
    { name: 'Admin Analytics', description: 'Database-backed examination and category analytics' },
    { name: 'Admin Audit', description: 'Append-only security and operational audit trail' },
  ],
  components: {
    securitySchemes: {
      cookieAuth: {
        type: 'apiKey',
        in: 'cookie',
        name: 'examly_token',
        description: 'HttpOnly JWT session cookie issued on login or registration.',
      },
      csrfHeader: {
        type: 'apiKey',
        in: 'header',
        name: 'X-CSRF-Token',
        description:
          'Double-submit CSRF token matching the examly_csrf cookie for browser state-changing requests.',
      },
    },
    schemas: {
      ErrorResponse: {
        type: 'object',
        required: ['status', 'message'],
        properties: {
          status: { type: 'string', example: 'error' },
          message: { type: 'string', example: 'Validation failed' },
          requestId: { type: 'string', example: '9e2a4b6c-1234-4abc-8def-0123456789ab' },
          details: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                field: { type: 'string', example: 'email' },
                message: { type: 'string', example: 'Please provide a valid email address' },
              },
            },
          },
        },
      },
      User: {
        type: 'object',
        required: ['id', 'name', 'email', 'role'],
        properties: {
          id: { type: 'string', example: '65f1a2b3c4d5e6f7a8b9c0d1' },
          name: { type: 'string', example: 'Jane Doe' },
          email: { type: 'string', format: 'email', example: 'student@example.com' },
          role: { type: 'string', enum: ['student', 'admin'], example: 'student' },
          createdAt: { type: 'string', format: 'date-time' },
        },
      },
      RegisterRequest: {
        type: 'object',
        required: ['name', 'email', 'password'],
        properties: {
          name: { type: 'string', minLength: 2, maxLength: 80, example: 'Jane Doe' },
          email: { type: 'string', format: 'email', maxLength: 254, example: 'jane@example.com' },
          password: { type: 'string', minLength: 6, maxLength: 100, example: 'StrongPass123!' },
        },
      },
      LoginRequest: {
        type: 'object',
        required: ['email', 'password'],
        properties: {
          email: { type: 'string', format: 'email', maxLength: 254, example: 'jane@example.com' },
          password: { type: 'string', minLength: 1, maxLength: 128, example: 'StrongPass123!' },
        },
      },
      ActiveExamQuestion: {
        type: 'object',
        description: 'Pre-submission question view with answer keys and explanations stripped.',
        properties: {
          questionNumber: { type: 'integer', example: 1 },
          questionId: { type: 'string', example: '65f1a2b3c4d5e6f7a8b9c0d2' },
          questionText: { type: 'string' },
          options: {
            type: 'array',
            minItems: 4,
            maxItems: 4,
            items: { type: 'string' },
          },
          selectedOptionIndex: { type: 'integer', nullable: true, minimum: 0, maximum: 3 },
        },
      },
      ActiveAttempt: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          status: { type: 'string', enum: ['in_progress'] },
          startedAt: { type: 'string', format: 'date-time' },
          expiresAt: { type: 'string', format: 'date-time' },
          serverTime: { type: 'string', format: 'date-time' },
          totalQuestions: { type: 'integer', example: 10 },
          answeredCount: { type: 'integer', example: 3 },
          questions: {
            type: 'array',
            items: { $ref: '#/components/schemas/ActiveExamQuestion' },
          },
        },
      },
      SaveAnswerRequest: {
        type: 'object',
        required: ['questionId', 'selectedOptionIndex'],
        properties: {
          questionId: { type: 'string', example: '65f1a2b3c4d5e6f7a8b9c0d2' },
          selectedOptionIndex: { type: 'integer', minimum: 0, maximum: 3, example: 1 },
        },
      },
      ResultQuestion: {
        type: 'object',
        properties: {
          questionNumber: { type: 'integer' },
          questionId: { type: 'string' },
          questionText: { type: 'string' },
          options: { type: 'array', items: { type: 'string' } },
          selectedOptionIndex: { type: 'integer', nullable: true },
          correctOptionIndex: { type: 'integer', minimum: 0, maximum: 3 },
          isCorrect: { type: 'boolean' },
          isUnanswered: { type: 'boolean' },
          explanation: { type: 'string' },
        },
      },
      AttemptResult: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          status: { type: 'string', enum: ['submitted'] },
          startedAt: { type: 'string', format: 'date-time' },
          expiresAt: { type: 'string', format: 'date-time' },
          submittedAt: { type: 'string', format: 'date-time' },
          totalQuestions: { type: 'integer', example: 10 },
          score: { type: 'integer', example: 8 },
          correctCount: { type: 'integer', example: 8 },
          wrongCount: { type: 'integer', example: 2 },
          unansweredCount: { type: 'integer', example: 0 },
          percentage: { type: 'integer', example: 80 },
          timeTakenSeconds: { type: 'integer', example: 245 },
          questions: {
            type: 'array',
            items: { $ref: '#/components/schemas/ResultQuestion' },
          },
        },
      },
      HistoryItem: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          status: { type: 'string', enum: ['in_progress', 'submitted'] },
          startedAt: { type: 'string', format: 'date-time' },
          expiresAt: { type: 'string', format: 'date-time' },
          submittedAt: { type: 'string', format: 'date-time', nullable: true },
          totalQuestions: { type: 'integer' },
          score: { type: 'integer' },
          correctCount: { type: 'integer' },
          wrongCount: { type: 'integer' },
          unansweredCount: { type: 'integer' },
          percentage: { type: 'integer' },
          timeTakenSeconds: { type: 'integer' },
          createdAt: { type: 'string', format: 'date-time' },
        },
      },
      Pagination: {
        type: 'object',
        properties: {
          page: { type: 'integer', example: 1 },
          limit: { type: 'integer', example: 10 },
          total: { type: 'integer', example: 25 },
          totalPages: { type: 'integer', example: 3 },
        },
      },
      AdminQuestion: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          questionText: { type: 'string' },
          options: { type: 'array', minItems: 4, maxItems: 4, items: { type: 'string' } },
          correctOptionIndex: { type: 'integer', minimum: 0, maximum: 3 },
          explanation: { type: 'string' },
          category: { type: 'string' },
          difficulty: { type: 'string', enum: ['easy', 'medium', 'hard'] },
          isActive: { type: 'boolean' },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      CreateQuestionRequest: {
        type: 'object',
        required: ['questionText', 'options', 'correctOptionIndex', 'explanation', 'category'],
        properties: {
          questionText: { type: 'string', minLength: 5, maxLength: 2000 },
          options: {
            type: 'array',
            minItems: 4,
            maxItems: 4,
            items: { type: 'string', minLength: 1, maxLength: 500 },
          },
          correctOptionIndex: { type: 'integer', minimum: 0, maximum: 3 },
          explanation: { type: 'string', minLength: 3, maxLength: 2000 },
          category: { type: 'string', minLength: 2, maxLength: 60 },
          difficulty: { type: 'string', enum: ['easy', 'medium', 'hard'], default: 'medium' },
          isActive: { type: 'boolean', default: true },
        },
      },
      UpdateQuestionRequest: {
        type: 'object',
        minProperties: 1,
        properties: {
          questionText: { type: 'string', minLength: 5, maxLength: 2000 },
          options: {
            type: 'array',
            minItems: 4,
            maxItems: 4,
            items: { type: 'string', minLength: 1, maxLength: 500 },
          },
          correctOptionIndex: { type: 'integer', minimum: 0, maximum: 3 },
          explanation: { type: 'string', minLength: 3, maxLength: 2000 },
          category: { type: 'string', minLength: 2, maxLength: 60 },
          difficulty: { type: 'string', enum: ['easy', 'medium', 'hard'] },
          isActive: { type: 'boolean' },
        },
      },
      AuditLogEntry: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          actorId: { type: 'string', nullable: true },
          actor: {
            type: 'object',
            nullable: true,
            properties: {
              id: { type: 'string' },
              name: { type: 'string' },
              email: { type: 'string' },
              role: { type: 'string' },
            },
          },
          eventType: {
            type: 'string',
            enum: [
              'USER_REGISTERED',
              'LOGIN_SUCCESS',
              'LOGIN_FAILURE',
              'LOGOUT',
              'ADMIN_QUESTION_CREATED',
              'ADMIN_QUESTION_UPDATED',
              'ADMIN_QUESTION_DELETED',
              'EXAM_STARTED',
              'EXAM_SUBMITTED',
              'EXAM_AUTO_SUBMITTED',
              'ACCESS_DENIED',
              'SECURITY_VALIDATION_FAILURE',
            ],
          },
          action: { type: 'string', example: 'exam.submit' },
          resourceType: { type: 'string', example: 'exam_attempt' },
          resourceId: { type: 'string', nullable: true },
          outcome: { type: 'string', enum: ['success', 'failure', 'denied'] },
          requestId: { type: 'string' },
          timestamp: { type: 'string', format: 'date-time' },
          metadata: { type: 'object', additionalProperties: true },
        },
      },
    },
    responses: {
      ValidationError: {
        description: 'Request validation failed (Zod or invalid ObjectId).',
        content: {
          'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } },
        },
      },
      UnauthorizedError: {
        description: 'Authentication cookie is missing, invalid, or expired.',
        content: {
          'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } },
        },
      },
      ForbiddenError: {
        description: 'Insufficient privileges, resource ownership mismatch, or CSRF policy violation.',
        content: {
          'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } },
        },
      },
      RateLimitError: {
        description: 'Rate limit exceeded (HTTP 429 Too Many Requests with RateLimit headers).',
        content: {
          'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } },
        },
      },
    },
  },
  paths: {
    '/api/health': {
      get: {
        tags: ['Health'],
        summary: 'Health and database readiness probe',
        responses: {
          200: {
            description: 'Service is healthy (or running degraded in non-production)',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    status: { type: 'string', enum: ['ok', 'degraded'] },
                    service: { type: 'string', example: 'examly-api' },
                    environment: { type: 'string', example: 'production' },
                    database: {
                      type: 'string',
                      enum: ['connected', 'connecting', 'disconnected', 'disconnecting', 'unconfigured'],
                    },
                    uptimeSeconds: { type: 'integer' },
                    timestamp: { type: 'string', format: 'date-time' },
                  },
                },
              },
            },
          },
          503: { description: 'Database disconnected in production environment' },
        },
      },
    },
    '/api/auth/csrf': {
      get: {
        tags: ['Authentication'],
        summary: 'Issue or retrieve CSRF double-submit token cookie',
        responses: {
          200: {
            description: 'CSRF token issued in examly_csrf cookie and body',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: { csrfToken: { type: 'string' } },
                },
              },
            },
          },
        },
      },
    },
    '/api/auth/register': {
      post: {
        tags: ['Authentication'],
        summary: 'Register a new student account',
        description: 'Always assigns role="student". Rate limited to 20 requests/hour per IP.',
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/RegisterRequest' } },
          },
        },
        responses: {
          201: {
            description: 'Student registered and session cookie set',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: { user: { $ref: '#/components/schemas/User' } },
                },
              },
            },
          },
          400: { $ref: '#/components/responses/ValidationError' },
          403: { $ref: '#/components/responses/ForbiddenError' },
          409: { description: 'Email already exists' },
          429: { $ref: '#/components/responses/RateLimitError' },
        },
      },
    },
    '/api/auth/login': {
      post: {
        tags: ['Authentication'],
        summary: 'Authenticate user and issue session cookies',
        description: 'Rate limited to 15 failed attempts per 15 minutes.',
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/LoginRequest' } },
          },
        },
        responses: {
          200: {
            description: 'Authenticated successfully',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: { user: { $ref: '#/components/schemas/User' } },
                },
              },
            },
          },
          400: { $ref: '#/components/responses/ValidationError' },
          401: { description: 'Generic invalid email or password error' },
          403: { $ref: '#/components/responses/ForbiddenError' },
          429: { $ref: '#/components/responses/RateLimitError' },
        },
      },
    },
    '/api/auth/logout': {
      post: {
        tags: ['Authentication'],
        summary: 'Clear session and CSRF cookies',
        responses: {
          200: {
            description: 'Logged out',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: { message: { type: 'string', example: 'Logged out successfully' } },
                },
              },
            },
          },
          403: { $ref: '#/components/responses/ForbiddenError' },
        },
      },
    },
    '/api/auth/me': {
      get: {
        tags: ['Authentication'],
        summary: 'Restore current authenticated user profile',
        security: [{ cookieAuth: [] }],
        responses: {
          200: {
            description: 'Authenticated user profile',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: { user: { $ref: '#/components/schemas/User' } },
                },
              },
            },
          },
          401: { $ref: '#/components/responses/UnauthorizedError' },
        },
      },
    },
    '/api/exams/start': {
      post: {
        tags: ['Examinations'],
        summary: 'Start a new 10-question timed exam or resume an active one',
        description: 'Rate limited to 20 requests per 15 minutes per user.',
        security: [{ cookieAuth: [], csrfHeader: [] }],
        responses: {
          200: {
            description: 'Resumed existing active attempt',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    resumed: { type: 'boolean', example: true },
                    attempt: { $ref: '#/components/schemas/ActiveAttempt' },
                  },
                },
              },
            },
          },
          201: {
            description: 'Created a new active attempt',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    resumed: { type: 'boolean', example: false },
                    attempt: { $ref: '#/components/schemas/ActiveAttempt' },
                  },
                },
              },
            },
          },
          400: { description: 'Insufficient active questions in bank' },
          401: { $ref: '#/components/responses/UnauthorizedError' },
          403: { $ref: '#/components/responses/ForbiddenError' },
          429: { $ref: '#/components/responses/RateLimitError' },
        },
      },
    },
    '/api/exams/active': {
      get: {
        tags: ['Examinations'],
        summary: 'Fetch active in-progress exam (auto-finalizes if expired)',
        security: [{ cookieAuth: [] }],
        responses: {
          200: {
            description: 'Active attempt or auto-submitted notification',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    activeAttempt: {
                      allOf: [{ $ref: '#/components/schemas/ActiveAttempt' }],
                      nullable: true,
                    },
                    autoSubmittedAttemptId: { type: 'string', nullable: true },
                    serverTime: { type: 'string', format: 'date-time' },
                  },
                },
              },
            },
          },
          401: { $ref: '#/components/responses/UnauthorizedError' },
        },
      },
    },
    '/api/exams/{attemptId}': {
      get: {
        tags: ['Examinations'],
        summary: 'Fetch exam attempt state (without answer keys while in progress)',
        security: [{ cookieAuth: [] }],
        parameters: [
          {
            name: 'attemptId',
            in: 'path',
            required: true,
            schema: { type: 'string' },
          },
        ],
        responses: {
          200: { description: 'Attempt state or redirectToResult indicator' },
          400: { $ref: '#/components/responses/ValidationError' },
          401: { $ref: '#/components/responses/UnauthorizedError' },
          403: { $ref: '#/components/responses/ForbiddenError' },
          404: { description: 'Attempt not found' },
        },
      },
    },
    '/api/exams/{attemptId}/answers': {
      patch: {
        tags: ['Examinations'],
        summary: 'Save or update a selected option atomically before deadline',
        description: 'Rate limited to 180 updates per 10 minutes per user.',
        security: [{ cookieAuth: [], csrfHeader: [] }],
        parameters: [
          {
            name: 'attemptId',
            in: 'path',
            required: true,
            schema: { type: 'string' },
          },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/SaveAnswerRequest' } },
          },
        },
        responses: {
          200: {
            description: 'Answer persisted',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    attemptId: { type: 'string' },
                    questionId: { type: 'string' },
                    selectedOptionIndex: { type: 'integer' },
                    serverTime: { type: 'string', format: 'date-time' },
                  },
                },
              },
            },
          },
          400: { $ref: '#/components/responses/ValidationError' },
          401: { $ref: '#/components/responses/UnauthorizedError' },
          403: { $ref: '#/components/responses/ForbiddenError' },
          404: { description: 'Attempt not found' },
          409: { description: 'Attempt already submitted or expired' },
          429: { $ref: '#/components/responses/RateLimitError' },
        },
      },
    },
    '/api/exams/{attemptId}/submit': {
      post: {
        tags: ['Examinations'],
        summary: 'Finalize an active attempt atomically and grade server-side',
        description: 'Rate limited to 15 submissions per 15 minutes per user.',
        security: [{ cookieAuth: [], csrfHeader: [] }],
        parameters: [
          {
            name: 'attemptId',
            in: 'path',
            required: true,
            schema: { type: 'string' },
          },
        ],
        responses: {
          200: {
            description: 'Attempt submitted and scored',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: { result: { $ref: '#/components/schemas/AttemptResult' } },
                },
              },
            },
          },
          400: { $ref: '#/components/responses/ValidationError' },
          401: { $ref: '#/components/responses/UnauthorizedError' },
          403: { $ref: '#/components/responses/ForbiddenError' },
          404: { description: 'Attempt not found' },
          409: { description: 'Already submitted or concurrent finalization conflict' },
          429: { $ref: '#/components/responses/RateLimitError' },
        },
      },
    },
    '/api/exams/{attemptId}/result': {
      get: {
        tags: ['Examinations'],
        summary: 'Retrieve post-submission scored review with explanations',
        security: [{ cookieAuth: [] }],
        parameters: [
          {
            name: 'attemptId',
            in: 'path',
            required: true,
            schema: { type: 'string' },
          },
        ],
        responses: {
          200: {
            description: 'Attempt result and question review',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: { result: { $ref: '#/components/schemas/AttemptResult' } },
                },
              },
            },
          },
          400: { $ref: '#/components/responses/ValidationError' },
          401: { $ref: '#/components/responses/UnauthorizedError' },
          403: { $ref: '#/components/responses/ForbiddenError' },
          404: { description: 'Attempt not found' },
        },
      },
    },
    '/api/history': {
      get: {
        tags: ['History & Student Analytics'],
        summary: 'Get paginated exam attempt history and summary stats for the current student',
        security: [{ cookieAuth: [] }],
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 50, default: 10 } },
        ],
        responses: {
          200: {
            description: 'Paginated attempts and summary metrics',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    attempts: {
                      type: 'array',
                      items: { $ref: '#/components/schemas/HistoryItem' },
                    },
                    pagination: { $ref: '#/components/schemas/Pagination' },
                    stats: {
                      type: 'object',
                      properties: {
                        totalAttempts: { type: 'integer' },
                        bestScore: { type: 'integer' },
                        bestPercentage: { type: 'integer' },
                        averageScore: { type: 'number' },
                        averagePercentage: { type: 'integer' },
                        lastAttemptAt: { type: 'string', format: 'date-time', nullable: true },
                      },
                    },
                  },
                },
              },
            },
          },
          401: { $ref: '#/components/responses/UnauthorizedError' },
        },
      },
    },
    '/api/history/analytics': {
      get: {
        tags: ['History & Student Analytics'],
        summary: 'Get personal score history, topic strengths/weaknesses, and completion stats',
        security: [{ cookieAuth: [] }],
        responses: {
          200: { description: 'Student-scoped performance analytics' },
          401: { $ref: '#/components/responses/UnauthorizedError' },
        },
      },
    },
    '/api/admin/dashboard': {
      get: {
        tags: ['Admin Analytics'],
        summary: 'Administrator dashboard summary metrics and recent submissions',
        security: [{ cookieAuth: [] }],
        responses: {
          200: { description: 'Dashboard metrics and recent submitted attempts' },
          401: { $ref: '#/components/responses/UnauthorizedError' },
          403: { $ref: '#/components/responses/ForbiddenError' },
        },
      },
    },
    '/api/admin/analytics/overview': {
      get: {
        tags: ['Admin Analytics'],
        summary: 'Platform-wide exam overview, score distribution, and difficulty breakdown',
        security: [{ cookieAuth: [] }],
        responses: {
          200: { description: 'Aggregated admin analytics overview' },
          401: { $ref: '#/components/responses/UnauthorizedError' },
          403: { $ref: '#/components/responses/ForbiddenError' },
        },
      },
    },
    '/api/admin/analytics/categories': {
      get: {
        tags: ['Admin Analytics'],
        summary: 'Question pool coverage and historical accuracy per category',
        security: [{ cookieAuth: [] }],
        responses: {
          200: { description: 'Category-wise analytics' },
          401: { $ref: '#/components/responses/UnauthorizedError' },
          403: { $ref: '#/components/responses/ForbiddenError' },
        },
      },
    },
    '/api/admin/analytics/attempts': {
      get: {
        tags: ['Admin Analytics'],
        summary: 'Paginated attempt activity and 14-day submission trend',
        security: [{ cookieAuth: [] }],
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 50, default: 20 } },
          { name: 'status', in: 'query', schema: { type: 'string', enum: ['all', 'submitted', 'in_progress'] } },
        ],
        responses: {
          200: { description: 'Recent attempts and daily submission trend' },
          401: { $ref: '#/components/responses/UnauthorizedError' },
          403: { $ref: '#/components/responses/ForbiddenError' },
        },
      },
    },
    '/api/admin/questions': {
      get: {
        tags: ['Admin Questions'],
        summary: 'List and filter questions in the bank',
        security: [{ cookieAuth: [] }],
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100, default: 50 } },
          { name: 'category', in: 'query', schema: { type: 'string' } },
          { name: 'difficulty', in: 'query', schema: { type: 'string', enum: ['all', 'easy', 'medium', 'hard'] } },
          { name: 'isActive', in: 'query', schema: { type: 'string', enum: ['all', 'true', 'false'] } },
          { name: 'search', in: 'query', schema: { type: 'string', maxLength: 200 } },
        ],
        responses: {
          200: {
            description: 'Paginated questions',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    questions: {
                      type: 'array',
                      items: { $ref: '#/components/schemas/AdminQuestion' },
                    },
                    pagination: { $ref: '#/components/schemas/Pagination' },
                  },
                },
              },
            },
          },
          401: { $ref: '#/components/responses/UnauthorizedError' },
          403: { $ref: '#/components/responses/ForbiddenError' },
        },
      },
      post: {
        tags: ['Admin Questions'],
        summary: 'Create a new question',
        description: 'Rate limited to 60 admin mutations per 15 minutes.',
        security: [{ cookieAuth: [], csrfHeader: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/CreateQuestionRequest' } },
          },
        },
        responses: {
          201: {
            description: 'Question created',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: { question: { $ref: '#/components/schemas/AdminQuestion' } },
                },
              },
            },
          },
          400: { $ref: '#/components/responses/ValidationError' },
          401: { $ref: '#/components/responses/UnauthorizedError' },
          403: { $ref: '#/components/responses/ForbiddenError' },
          429: { $ref: '#/components/responses/RateLimitError' },
        },
      },
    },
    '/api/admin/questions/{id}': {
      patch: {
        tags: ['Admin Questions'],
        summary: 'Update an existing question without mutating past attempt snapshots',
        security: [{ cookieAuth: [], csrfHeader: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/UpdateQuestionRequest' } },
          },
        },
        responses: {
          200: {
            description: 'Question updated',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: { question: { $ref: '#/components/schemas/AdminQuestion' } },
                },
              },
            },
          },
          400: { $ref: '#/components/responses/ValidationError' },
          401: { $ref: '#/components/responses/UnauthorizedError' },
          403: { $ref: '#/components/responses/ForbiddenError' },
          404: { description: 'Question not found' },
          429: { $ref: '#/components/responses/RateLimitError' },
        },
      },
      delete: {
        tags: ['Admin Questions'],
        summary: 'Delete a question from the bank',
        security: [{ cookieAuth: [], csrfHeader: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: {
          200: { description: 'Question deleted' },
          400: { $ref: '#/components/responses/ValidationError' },
          401: { $ref: '#/components/responses/UnauthorizedError' },
          403: { $ref: '#/components/responses/ForbiddenError' },
          404: { description: 'Question not found' },
          429: { $ref: '#/components/responses/RateLimitError' },
        },
      },
    },
    '/api/admin/audit-logs': {
      get: {
        tags: ['Admin Audit'],
        summary: 'Query append-only security and operational audit logs',
        security: [{ cookieAuth: [] }],
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100, default: 25 } },
          { name: 'eventType', in: 'query', schema: { type: 'string' } },
          { name: 'action', in: 'query', schema: { type: 'string' } },
          { name: 'outcome', in: 'query', schema: { type: 'string', enum: ['success', 'failure', 'denied'] } },
          { name: 'from', in: 'query', schema: { type: 'string', format: 'date-time' } },
          { name: 'to', in: 'query', schema: { type: 'string', format: 'date-time' } },
        ],
        responses: {
          200: {
            description: 'Paginated audit log entries',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    logs: {
                      type: 'array',
                      items: { $ref: '#/components/schemas/AuditLogEntry' },
                    },
                    pagination: { $ref: '#/components/schemas/Pagination' },
                  },
                },
              },
            },
          },
          401: { $ref: '#/components/responses/UnauthorizedError' },
          403: { $ref: '#/components/responses/ForbiddenError' },
        },
      },
    },
  },
};
