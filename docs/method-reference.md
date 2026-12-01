# FocusSpot method reference

This reference lists named application methods and functions in the NestJS and React source, including service helpers, route handlers, resolvers, hooks, components and named reducer functions. Parameter and return types are taken from the application’s TypeScript declarations. Inline callbacks and framework-generated methods are covered by their enclosing functions.

A question mark marks an optional or defaulted argument. `Promise<T>` resolves to a value of type `T`. `void` means there is no application return value. Use the [API guide](backend-api.md) for HTTP and GraphQL access rules, example requests, and errors. See the [data model](backend-data-model.md) for DTO fields and persistence details.

## Backend

### `backend/src/admin/admin-users.controller.ts`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`AdminUsersController.findAll`](../backend/src/admin/admin-users.controller.ts#L36) | <code>query: ListUsersDto</code> | <code>Promise&lt;{ items: UserResponseDto[]; total: number; page: number; limit: number; }&gt;</code> |
| [`AdminUsersController.findOne`](../backend/src/admin/admin-users.controller.ts#L47) | <code>id: number</code> | <code>Promise&lt;UserResponseDto&gt;</code> |
| [`AdminUsersController.changeRole`](../backend/src/admin/admin-users.controller.ts#L59) | <code>request: AuthenticatedRequest, id: number, dto: UpdateUserRoleDto</code> | <code>Promise&lt;UserResponseDto&gt;</code> |

### `backend/src/admin/admin-users.service.ts`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`AdminUsersService.findAll`](../backend/src/admin/admin-users.service.ts#L31) | <code>query: ListUsersDto</code> | <code>Promise&lt;{ items: UserResponseDto[]; total: number; page: number; limit: number; }&gt;</code> |
| [`AdminUsersService.changeRole`](../backend/src/admin/admin-users.service.ts#L46) | <code>adminId: number, userId: number, role: UserRole</code> | <code>Promise&lt;UserResponseDto&gt;</code> |
| [`AdminUsersService.createInitialAdmin`](../backend/src/admin/admin-users.service.ts#L83) | <code>dto: CreateUserDto</code> | <code>Promise&lt;UserResponseDto&gt;</code> |

### `backend/src/app.controller.ts`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`AppController.health`](../backend/src/app.controller.ts#L9) | None | <code>{ status: string; application: string; }</code> |

### `backend/src/app.setup.ts`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`configureApp`](../backend/src/app.setup.ts#L5) | <code>app: INestApplication</code> | <code>void</code> |

### `backend/src/auth/auth.config.ts`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`jwtOptions`](../backend/src/auth/auth.config.ts#L6) | <code>config: ConfigService</code> | <code>JwtModuleOptions</code> |

### `backend/src/auth/auth.controller.ts`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`AuthController.login`](../backend/src/auth/auth.controller.ts#L24) | <code>dto: LoginDto</code> | <code>Promise&lt;LoginResponseDto&gt;</code> |
| [`AuthController.loginWithGoogle`](../backend/src/auth/auth.controller.ts#L42) | <code>dto: GoogleLoginDto</code> | <code>Promise&lt;LoginResponseDto&gt;</code> |

### `backend/src/auth/auth.service.ts`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`AuthService.login`](../backend/src/auth/auth.service.ts#L24) | <code>dto: LoginDto</code> | <code>Promise&lt;LoginResponseDto&gt;</code> |
| [`AuthService.loginWithGoogle`](../backend/src/auth/auth.service.ts#L36) | <code>credential: string</code> | <code>Promise&lt;LoginResponseDto&gt;</code> |
| [`AuthService.issueSession`](../backend/src/auth/auth.service.ts#L41) | <code>user: User</code> | <code>Promise&lt;LoginResponseDto&gt;</code> |

### `backend/src/auth/google-identity.service.ts`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`GoogleIdentityService.verify`](../backend/src/auth/google-identity.service.ts#L17) | <code>credential: string</code> | <code>Promise&lt;{ subject: string; email: string &#124; null; name: string; }&gt;</code> |

### `backend/src/auth/jwt-auth.guard.ts`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`JwtAuthGuard.canActivate`](../backend/src/auth/jwt-auth.guard.ts#L21) | <code>context: ExecutionContext</code> | <code>Promise&lt;boolean&gt;</code> |

### `backend/src/auth/roles.decorator.ts`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`Roles`](../backend/src/auth/roles.decorator.ts#L5) | <code>...roles: UserRole[]</code> | <code>import("@nestjs/common").CustomDecorator&lt;string&gt;</code> |

### `backend/src/auth/roles.guard.ts`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`RolesGuard.canActivate`](../backend/src/auth/roles.guard.ts#L12) | <code>context: ExecutionContext</code> | <code>boolean</code> |

### `backend/src/bootstrap-admin.ts`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`bootstrapAdmin`](../backend/src/bootstrap-admin.ts#L9) | None | <code>Promise&lt;void&gt;</code> |

### `backend/src/common/condition-freshness.ts`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`getConditionFreshness`](../backend/src/common/condition-freshness.ts#L5) | <code>confirmedAt: Date &#124; null &#124; undefined, now?: Date</code> | <code>ConditionFreshness</code> |

### `backend/src/common/persistence.ts`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`isId`](../backend/src/common/persistence.ts#L11) | <code>id: unknown</code> | <code>id is number</code> |
| [`requireId`](../backend/src/common/persistence.ts#L15) | <code>id: number</code> | <code>void</code> |
| [`handleDuplicate`](../backend/src/common/persistence.ts#L19) | <code>error: unknown, message: string</code> | <code>never</code> |
| [`lockActor`](../backend/src/common/persistence.ts#L30) | <code>manager: EntityManager, id: number, role?: UserRole</code> | <code>Promise&lt;User&gt;</code> |
| [`lockRoleChanges`](../backend/src/common/persistence.ts#L45) | <code>manager: EntityManager</code> | <code>Promise&lt;void&gt;</code> |

### `backend/src/common/venue-details.ts`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`newVenueDetails`](../backend/src/common/venue-details.ts#L18) | <code>dto: CreateVenueSuggestionDto</code> | <code>VenueDetails</code> |
| [`venueDetailsPatch`](../backend/src/common/venue-details.ts#L31) | <code>dto: UpdateVenueSuggestionDto</code> | <code>Partial&lt;VenueDetails&gt;</code> |
| [`unconfirmedConditions`](../backend/src/common/venue-details.ts#L49) | None | <code>{ noiseLevel: null; crowdingLevel: null; availability: null; notes: null; confirmedById: null; confirmedAt: null; }</code> |

### `backend/src/conditions/conditions.controller.ts`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`ConditionsController.update`](../backend/src/conditions/conditions.controller.ts#L28) | <code>request: AuthenticatedRequest, id: number, dto: UpdateVenueConditionsDto</code> | <code>Promise&lt;VenueConditionsResponseDto&gt;</code> |

### `backend/src/conditions/conditions.service.ts`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`ConditionsService.update`](../backend/src/conditions/conditions.service.ts#L19) | <code>staffId: number, venueId: number, dto: UpdateVenueConditionsDto</code> | <code>Promise&lt;VenueConditionsResponseDto&gt;</code> |

### `backend/src/dtos/common/transforms.ts`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`Trim`](../backend/src/dtos/common/transforms.ts#L3) | None | <code>PropertyDecorator</code> |
| [`NormalizeEmail`](../backend/src/dtos/common/transforms.ts#L10) | None | <code>PropertyDecorator</code> |
| [`QueryBoolean`](../backend/src/dtos/common/transforms.ts#L18) | None | <code>PropertyDecorator</code> |
| [`QueryNumber`](../backend/src/dtos/common/transforms.ts#L28) | None | <code>PropertyDecorator</code> |

### `backend/src/dtos/conditions/venue-conditions-response.dto.ts`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`VenueConditionsResponseDto.fromVenue`](../backend/src/dtos/conditions/venue-conditions-response.dto.ts#L18) | <code>venue: Venue, now?: Date</code> | <code>VenueConditionsResponseDto</code> |

### `backend/src/dtos/favorites/favorite-response.dto.ts`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`FavoriteResponseDto.fromEntity`](../backend/src/dtos/favorites/favorite-response.dto.ts#L9) | <code>favorite: Favorite</code> | <code>FavoriteResponseDto</code> |

### `backend/src/dtos/staff-assignments/staff-assignment-response.dto.ts`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`StaffAssignmentResponseDto.fromEntity`](../backend/src/dtos/staff-assignments/staff-assignment-response.dto.ts#L12) | <code>assignment: StaffAssignment</code> | <code>StaffAssignmentResponseDto</code> |

### `backend/src/dtos/suggestions/venue-suggestion-response.dto.ts`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`VenueSuggestionResponseDto.fromEntity`](../backend/src/dtos/suggestions/venue-suggestion-response.dto.ts#L23) | <code>suggestion: VenueSuggestion</code> | <code>VenueSuggestionResponseDto</code> |

### `backend/src/dtos/users/user-response.dto.ts`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`UserResponseDto.fromEntity`](../backend/src/dtos/users/user-response.dto.ts#L15) | <code>user: User</code> | <code>UserResponseDto</code> |

### `backend/src/dtos/venues/venue-response.dto.ts`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`VenueResponseDto.fromEntity`](../backend/src/dtos/venues/venue-response.dto.ts#L20) | <code>venue: Venue</code> | <code>VenueResponseDto</code> |

### `backend/src/favorites/favorites.controller.ts`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`FavoritesController.findMine`](../backend/src/favorites/favorites.controller.ts#L30) | <code>request: AuthenticatedRequest, query: PaginationDto</code> | <code>Promise&lt;{ items: FavoriteResponseDto[]; total: number; page: number; limit: number; }&gt;</code> |
| [`FavoritesController.create`](../backend/src/favorites/favorites.controller.ts#L44) | <code>request: AuthenticatedRequest, dto: CreateFavoriteDto</code> | <code>Promise&lt;FavoriteResponseDto&gt;</code> |
| [`FavoritesController.remove`](../backend/src/favorites/favorites.controller.ts#L60) | <code>request: AuthenticatedRequest, venueId: number</code> | <code>Promise&lt;void&gt;</code> |

### `backend/src/favorites/favorites.resolver.ts`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`FavoritesResolver.favorites`](../backend/src/favorites/favorites.resolver.ts#L13) | <code>req: AuthenticatedRequest, pagination: PaginationDto</code> | <code>Promise&lt;{ items: import("../dtos/index.ts").FavoriteResponseDto[]; total: number; page: number; limit: number; }&gt;</code> |
| [`FavoritesResolver.addFavorite`](../backend/src/favorites/favorites.resolver.ts#L18) | <code>req: AuthenticatedRequest, venueId: number</code> | <code>Promise&lt;import("../dtos/index.ts").FavoriteResponseDto&gt;</code> |
| [`FavoritesResolver.removeFavorite`](../backend/src/favorites/favorites.resolver.ts#L23) | <code>req: AuthenticatedRequest, venueId: number</code> | <code>Promise&lt;boolean&gt;</code> |

### `backend/src/favorites/favorites.service.ts`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`FavoritesService.findMine`](../backend/src/favorites/favorites.service.ts#L18) | <code>userId: number, query: PaginationDto</code> | <code>Promise&lt;{ items: FavoriteResponseDto[]; total: number; page: number; limit: number; }&gt;</code> |
| [`FavoritesService.create`](../backend/src/favorites/favorites.service.ts#L35) | <code>userId: number, venueId: number</code> | <code>Promise&lt;FavoriteResponseDto&gt;</code> |
| [`FavoritesService.remove`](../backend/src/favorites/favorites.service.ts#L51) | <code>userId: number, venueId: number</code> | <code>Promise&lt;void&gt;</code> |

### `backend/src/main.ts`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`bootstrap`](../backend/src/main.ts#L8) | None | <code>Promise&lt;void&gt;</code> |

### `backend/src/migrations/1795910400000-add-venue-condition-observations.ts`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`AddVenueConditionObservations1795910400000.up`](../backend/src/migrations/1795910400000-add-venue-condition-observations.ts#L5) | <code>queryRunner: QueryRunner</code> | <code>Promise&lt;void&gt;</code> |
| [`AddVenueConditionObservations1795910400000.down`](../backend/src/migrations/1795910400000-add-venue-condition-observations.ts#L68) | <code>queryRunner: QueryRunner</code> | <code>Promise&lt;void&gt;</code> |

### `backend/src/migrations/1795910500000-add-condition-noise-sample.ts`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`AddConditionNoiseSample1795910500000.up`](../backend/src/migrations/1795910500000-add-condition-noise-sample.ts#L5) | <code>queryRunner: QueryRunner</code> | <code>Promise&lt;void&gt;</code> |
| [`AddConditionNoiseSample1795910500000.down`](../backend/src/migrations/1795910500000-add-condition-noise-sample.ts#L12) | <code>queryRunner: QueryRunner</code> | <code>Promise&lt;void&gt;</code> |

### `backend/src/migrations/1796083200000-add-google-accounts.ts`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`AddGoogleAccounts1796083200000.up`](../backend/src/migrations/1796083200000-add-google-accounts.ts#L4) | <code>queryRunner: QueryRunner</code> | <code>Promise&lt;void&gt;</code> |
| [`AddGoogleAccounts1796083200000.down`](../backend/src/migrations/1796083200000-add-google-accounts.ts#L13) | <code>queryRunner: QueryRunner</code> | <code>Promise&lt;void&gt;</code> |

### `backend/src/openapi/api-endpoint.ts`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`ApiEndpoint`](../backend/src/openapi/api-endpoint.ts#L36) | <code>props: EndpointOptions</code> | <code>&lt;TFunction extends Function, Y&gt;(target: TFunction &#124; object, propertyKey?: string &#124; symbol, descriptor?: TypedPropertyDescriptor&lt;Y&gt;) =&gt; void</code> |

### `backend/src/openapi/swagger.ts`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`configureSwagger`](../backend/src/openapi/swagger.ts#L4) | <code>app: INestApplication</code> | <code>void</code> |

### `backend/src/staff-assignments/staff-assignments.controller.ts`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`StaffAssignmentsController.findMine`](../backend/src/staff-assignments/staff-assignments.controller.ts#L33) | <code>request: AuthenticatedRequest, query: PaginationDto</code> | <code>Promise&lt;{ items: StaffAssignmentResponseDto[]; total: number; page: number; limit: number; }&gt;</code> |
| [`StaffAssignmentsController.findAll`](../backend/src/staff-assignments/staff-assignments.controller.ts#L48) | <code>query: PaginationDto</code> | <code>Promise&lt;{ items: StaffAssignmentResponseDto[]; total: number; page: number; limit: number; }&gt;</code> |
| [`StaffAssignmentsController.create`](../backend/src/staff-assignments/staff-assignments.controller.ts#L60) | <code>request: AuthenticatedRequest, dto: CreateStaffAssignmentDto</code> | <code>Promise&lt;StaffAssignmentResponseDto&gt;</code> |
| [`StaffAssignmentsController.remove`](../backend/src/staff-assignments/staff-assignments.controller.ts#L80) | <code>request: AuthenticatedRequest, id: number</code> | <code>Promise&lt;void&gt;</code> |

### `backend/src/staff-assignments/staff-assignments.service.ts`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`StaffAssignmentsService.findAll`](../backend/src/staff-assignments/staff-assignments.service.ts#L30) | <code>query: PaginationDto, staffId?: number</code> | <code>Promise&lt;{ items: StaffAssignmentResponseDto[]; total: number; page: number; limit: number; }&gt;</code> |
| [`StaffAssignmentsService.create`](../backend/src/staff-assignments/staff-assignments.service.ts#L47) | <code>adminId: number, dto: CreateStaffAssignmentDto</code> | <code>Promise&lt;StaffAssignmentResponseDto&gt;</code> |
| [`StaffAssignmentsService.remove`](../backend/src/staff-assignments/staff-assignments.service.ts#L90) | <code>adminId: number, id: number</code> | <code>Promise&lt;void&gt;</code> |

### `backend/src/suggestions/suggestions.controller.ts`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`SuggestionsController.findMine`](../backend/src/suggestions/suggestions.controller.ts#L36) | <code>request: AuthenticatedRequest, query: ListVenueSuggestionsDto</code> | <code>Promise&lt;{ items: VenueSuggestionResponseDto[]; total: number; page: number; limit: number; }&gt;</code> |
| [`SuggestionsController.manage`](../backend/src/suggestions/suggestions.controller.ts#L50) | <code>query: ListVenueSuggestionsDto</code> | <code>Promise&lt;{ items: VenueSuggestionResponseDto[]; total: number; page: number; limit: number; }&gt;</code> |
| [`SuggestionsController.manageOne`](../backend/src/suggestions/suggestions.controller.ts#L63) | <code>id: number</code> | <code>Promise&lt;VenueSuggestionResponseDto&gt;</code> |
| [`SuggestionsController.findOne`](../backend/src/suggestions/suggestions.controller.ts#L77) | <code>request: AuthenticatedRequest, id: number</code> | <code>Promise&lt;VenueSuggestionResponseDto&gt;</code> |
| [`SuggestionsController.create`](../backend/src/suggestions/suggestions.controller.ts#L92) | <code>request: AuthenticatedRequest, dto: CreateVenueSuggestionDto</code> | <code>Promise&lt;VenueSuggestionResponseDto&gt;</code> |
| [`SuggestionsController.update`](../backend/src/suggestions/suggestions.controller.ts#L107) | <code>request: AuthenticatedRequest, id: number, dto: UpdateVenueSuggestionDto</code> | <code>Promise&lt;VenueSuggestionResponseDto&gt;</code> |
| [`SuggestionsController.remove`](../backend/src/suggestions/suggestions.controller.ts#L127) | <code>request: AuthenticatedRequest, id: number</code> | <code>Promise&lt;void&gt;</code> |
| [`SuggestionsController.review`](../backend/src/suggestions/suggestions.controller.ts#L145) | <code>request: AuthenticatedRequest, id: number, dto: ReviewVenueSuggestionDto</code> | <code>Promise&lt;VenueSuggestionResponseDto&gt;</code> |

### `backend/src/suggestions/suggestions.resolver.ts`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`SuggestionsResolver.mySuggestions`](../backend/src/suggestions/suggestions.resolver.ts#L15) | <code>req: AuthenticatedRequest, filters: ListVenueSuggestionsDto</code> | <code>Promise&lt;{ items: import("../dtos/index.ts").VenueSuggestionResponseDto[]; total: number; page: number; limit: number; }&gt;</code> |
| [`SuggestionsResolver.mySuggestion`](../backend/src/suggestions/suggestions.resolver.ts#L20) | <code>req: AuthenticatedRequest, id: number</code> | <code>Promise&lt;import("../dtos/index.ts").VenueSuggestionResponseDto&gt;</code> |
| [`SuggestionsResolver.submitSuggestion`](../backend/src/suggestions/suggestions.resolver.ts#L25) | <code>req: AuthenticatedRequest, input: CreateVenueSuggestionDto</code> | <code>Promise&lt;import("../dtos/index.ts").VenueSuggestionResponseDto&gt;</code> |
| [`SuggestionsResolver.updateMySuggestion`](../backend/src/suggestions/suggestions.resolver.ts#L30) | <code>req: AuthenticatedRequest, id: number, input: UpdateVenueSuggestionDto</code> | <code>Promise&lt;import("../dtos/index.ts").VenueSuggestionResponseDto&gt;</code> |
| [`SuggestionsResolver.withdrawMySuggestion`](../backend/src/suggestions/suggestions.resolver.ts#L39) | <code>req: AuthenticatedRequest, id: number</code> | <code>Promise&lt;boolean&gt;</code> |

### `backend/src/suggestions/suggestions.service.ts`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`SuggestionsService.findAll`](../backend/src/suggestions/suggestions.service.ts#L32) | <code>query: ListVenueSuggestionsDto, ownerId?: number</code> | <code>Promise&lt;{ items: VenueSuggestionResponseDto[]; total: number; page: number; limit: number; }&gt;</code> |
| [`SuggestionsService.findOne`](../backend/src/suggestions/suggestions.service.ts#L53) | <code>id: number, ownerId?: number</code> | <code>Promise&lt;VenueSuggestionResponseDto&gt;</code> |
| [`SuggestionsService.create`](../backend/src/suggestions/suggestions.service.ts#L68) | <code>ownerId: number, dto: CreateVenueSuggestionDto</code> | <code>Promise&lt;VenueSuggestionResponseDto&gt;</code> |
| [`SuggestionsService.update`](../backend/src/suggestions/suggestions.service.ts#L87) | <code>ownerId: number, id: number, dto: UpdateVenueSuggestionDto</code> | <code>Promise&lt;VenueSuggestionResponseDto&gt;</code> |
| [`SuggestionsService.remove`](../backend/src/suggestions/suggestions.service.ts#L106) | <code>ownerId: number, id: number</code> | <code>Promise&lt;void&gt;</code> |
| [`SuggestionsService.review`](../backend/src/suggestions/suggestions.service.ts#L117) | <code>adminId: number, id: number, dto: ReviewVenueSuggestionDto</code> | <code>Promise&lt;VenueSuggestionResponseDto&gt;</code> |
| [`SuggestionsService.lockPending`](../backend/src/suggestions/suggestions.service.ts#L152) | <code>manager: EntityManager, id: number, ownerId?: number</code> | <code>Promise&lt;VenueSuggestion&gt;</code> |
| [`SuggestionsService.readResponse`](../backend/src/suggestions/suggestions.service.ts#L171) | <code>manager: EntityManager, id: number</code> | <code>Promise&lt;VenueSuggestionResponseDto&gt;</code> |

### `backend/src/users/password.service.ts`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`PasswordService.hash`](../backend/src/users/password.service.ts#L12) | <code>password: string</code> | <code>Promise&lt;string&gt;</code> |
| [`PasswordService.verify`](../backend/src/users/password.service.ts#L18) | <code>password: string, storedHash: string</code> | <code>Promise&lt;boolean&gt;</code> |
| [`PasswordService.deriveKey`](../backend/src/users/password.service.ts#L37) | <code>password: string, salt: Buffer</code> | <code>Promise&lt;Buffer&gt;</code> |

### `backend/src/users/users.controller.ts`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`UsersController.register`](../backend/src/users/users.controller.ts#L30) | <code>dto: CreateUserDto</code> | <code>Promise&lt;UserResponseDto&gt;</code> |
| [`UsersController.getProfile`](../backend/src/users/users.controller.ts#L48) | <code>request: AuthenticatedRequest</code> | <code>UserResponseDto</code> |
| [`UsersController.updateProfile`](../backend/src/users/users.controller.ts#L60) | <code>request: AuthenticatedRequest, dto: UpdateUserDto</code> | <code>Promise&lt;UserResponseDto&gt;</code> |
| [`UsersController.changePassword`](../backend/src/users/users.controller.ts#L86) | <code>request: AuthenticatedRequest, dto: ChangePasswordDto</code> | <code>Promise&lt;void&gt;</code> |

### `backend/src/users/users.service.ts`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`UsersService.create`](../backend/src/users/users.service.ts#L28) | <code>dto: CreateUserDto</code> | <code>Promise&lt;UserResponseDto&gt;</code> |
| [`UsersService.findById`](../backend/src/users/users.service.ts#L52) | <code>id: number</code> | <code>Promise&lt;UserResponseDto&gt;</code> |
| [`UsersService.findByEmail`](../backend/src/users/users.service.ts#L59) | <code>email: string</code> | <code>Promise&lt;UserResponseDto &#124; null&gt;</code> |
| [`UsersService.findForAuthentication`](../backend/src/users/users.service.ts#L67) | <code>email: string</code> | <code>Promise&lt;User &#124; null&gt;</code> |
| [`UsersService.findOrCreateGoogleAccount`](../backend/src/users/users.service.ts#L75) | <code>identity: { subject: string; email: string &#124; null; name: string }</code> | <code>Promise&lt;User&gt;</code> |
| [`UsersService.changePassword`](../backend/src/users/users.service.ts#L101) | <code>userId: number, dto: ChangePasswordDto</code> | <code>Promise&lt;void&gt;</code> |
| [`UsersService.updateProfile`](../backend/src/users/users.service.ts#L126) | <code>userId: number, dto: UpdateUserDto</code> | <code>Promise&lt;UserResponseDto&gt;</code> |
| [`UsersService.normalizeEmail`](../backend/src/users/users.service.ts#L150) | <code>email: string</code> | <code>string</code> |
| [`UsersService.requireUserId`](../backend/src/users/users.service.ts#L154) | <code>id: number</code> | <code>void</code> |
| [`UsersService.handleWriteError`](../backend/src/users/users.service.ts#L160) | <code>error: unknown</code> | <code>never</code> |

### `backend/src/venues/venues.controller.ts`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`VenuesController.findAll`](../backend/src/venues/venues.controller.ts#L31) | <code>query: ListVenuesDto</code> | <code>Promise&lt;import("../dtos/venues/venue-response.dto.ts").VenueListResponseDto&gt;</code> |
| [`VenuesController.manage`](../backend/src/venues/venues.controller.ts#L41) | <code>query: ListVenuesDto</code> | <code>Promise&lt;import("../dtos/venues/venue-response.dto.ts").VenueListResponseDto&gt;</code> |
| [`VenuesController.findOne`](../backend/src/venues/venues.controller.ts#L54) | <code>id: number</code> | <code>Promise&lt;VenueResponseDto&gt;</code> |
| [`VenuesController.getBusyTimes`](../backend/src/venues/venues.controller.ts#L65) | <code>id: number</code> | <code>Promise&lt;BusyTimesResponseDto&gt;</code> |
| [`VenuesController.create`](../backend/src/venues/venues.controller.ts#L76) | <code>dto: CreateVenueDto</code> | <code>Promise&lt;VenueResponseDto&gt;</code> |
| [`VenuesController.update`](../backend/src/venues/venues.controller.ts#L90) | <code>id: number, dto: UpdateVenueDto</code> | <code>Promise&lt;VenueResponseDto&gt;</code> |

### `backend/src/venues/venues.resolver.ts`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`VenuesResolver.venues`](../backend/src/venues/venues.resolver.ts#L9) | <code>filters: ListVenuesDto</code> | <code>Promise&lt;import("../dtos/index.ts").VenueListResponseDto&gt;</code> |
| [`VenuesResolver.venue`](../backend/src/venues/venues.resolver.ts#L14) | <code>id: number</code> | <code>Promise&lt;import("../dtos/index.ts").VenueResponseDto&gt;</code> |
| [`VenuesResolver.busyTimes`](../backend/src/venues/venues.resolver.ts#L19) | <code>venueId: number</code> | <code>Promise&lt;import("../dtos/venues/busy-times-response.dto.ts").BusyTimesResponseDto&gt;</code> |

### `backend/src/venues/venues.service.ts`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`VenuesService.findAll`](../backend/src/venues/venues.service.ts#L36) | <code>query: ListVenuesDto, includeInactive?: boolean</code> | <code>Promise&lt;VenueListResponseDto&gt;</code> |
| [`VenuesService.findOne`](../backend/src/venues/venues.service.ts#L69) | <code>id: number</code> | <code>Promise&lt;VenueResponseDto&gt;</code> |
| [`VenuesService.getBusyTimes`](../backend/src/venues/venues.service.ts#L76) | <code>id: number</code> | <code>Promise&lt;BusyTimesResponseDto&gt;</code> |
| [`VenuesService.create`](../backend/src/venues/venues.service.ts#L107) | <code>dto: CreateVenueDto</code> | <code>Promise&lt;VenueResponseDto&gt;</code> |
| [`VenuesService.update`](../backend/src/venues/venues.service.ts#L129) | <code>id: number, dto: UpdateVenueDto</code> | <code>Promise&lt;VenueResponseDto&gt;</code> |
| [`VenuesService.requireVenueId`](../backend/src/venues/venues.service.ts#L168) | <code>id: number</code> | <code>void</code> |
| [`VenuesService.escapePattern`](../backend/src/venues/venues.service.ts#L172) | <code>value: string</code> | <code>string</code> |

### `backend/scripts/busy-times-demo.mjs`

| Function | Parameters | Returns |
| --- | --- | --- |
| [`selectVenues`](../backend/scripts/busy-times-demo.mjs#L37) | Venue repository and observation repository | Promise resolving to the venues selected or created for simulated history |
| [`ensureDatabase`](../backend/scripts/busy-times-demo.mjs#L93) | None | Promise that resolves after confirming the dedicated demo database exists |
| [`seed`](../backend/scripts/busy-times-demo.mjs#L116) | None. Reads the command-line mode and database settings. | Promise that resolves after persisting simulated observations and closing the connection |

## Frontend

### `frontend/src/App.tsx`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`App`](../frontend/src/App.tsx#L24) | None | <code>import("react").JSX.Element</code> |
| [`AppShell`](../frontend/src/App.tsx#L28) | None | <code>import("react").JSX.Element</code> |
| [`NavLink`](../frontend/src/App.tsx#L68) | <code>props: { route: string; path: string; children: ReactNode; active?: boolean }</code> | <code>import("react").JSX.Element</code> |
| [`AlreadySignedIn`](../frontend/src/App.tsx#L71) | None | <code>import("react").JSX.Element</code> |
| [`RequireAccess`](../frontend/src/App.tsx#L72) | <code>props: { children: ReactNode; role?: Role }</code> | <code>string &#124; number &#124; bigint &#124; boolean &#124; import("react").JSX.Element &#124; Iterable&lt;ReactNode&gt; &#124; Promise&lt;string &#124; number &#124; bigint &#124; boolean &#124; import("react").ReactPortal &#124; import("react").ReactElement&lt;unknown, string &#124; import("react").JSXElementConstructor&lt;any&gt;&gt; &#124; Iterable&lt;ReactNode&gt; &#124; null &#124; undefined&gt; &#124; null &#124; undefined</code> |

### `frontend/src/components/ConfirmDialog.tsx`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`ConfirmDialog`](../frontend/src/components/ConfirmDialog.tsx#L10) | <code>props: { title: string; children: ReactNode; confirmLabel: string; onConfirm: () =&gt; Promise&lt;void&gt;; onClose: () =&gt; void }</code> | <code>import("react").JSX.Element</code> |

### `frontend/src/components/FormField.tsx`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`Field`](../frontend/src/components/FormField.tsx#L4) | <code>props: InputHTMLAttributes&lt;HTMLInputElement&gt; &amp; { label: string; hint?: string }</code> | <code>import("react").JSX.Element</code> |
| [`SelectField`](../frontend/src/components/FormField.tsx#L9) | <code>props: SelectHTMLAttributes&lt;HTMLSelectElement&gt; &amp; { label: string; options: { value: string; label: string }[] }</code> | <code>import("react").JSX.Element</code> |
| [`TextArea`](../frontend/src/components/FormField.tsx#L14) | <code>props: TextareaHTMLAttributes&lt;HTMLTextAreaElement&gt; &amp; { label: string }</code> | <code>import("react").JSX.Element</code> |

### `frontend/src/components/Icon.tsx`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`Icon`](../frontend/src/components/Icon.tsx#L16) | <code>props: { name: IconName; className?: string }</code> | <code>import("react").JSX.Element</code> |

### `frontend/src/components/PlaceForm.tsx`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`PlaceForm`](../frontend/src/components/PlaceForm.tsx#L11) | <code>props: { initial?: PlaceInput; submitLabel: string; onSave: (value: PlaceInput &amp; { isActive?: boolean }) =&gt; Promise&lt;void&gt;; admin?: boolean; isActive?: boolean }</code> | <code>import("react").JSX.Element</code> |
| [`PlaceForm.submit`](../frontend/src/components/PlaceForm.tsx#L14) | <code>event: FormEvent&lt;HTMLFormElement&gt;</code> | <code>Promise&lt;void&gt;</code> |

### `frontend/src/components/Workspace.tsx`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`PageHeading`](../frontend/src/components/Workspace.tsx#L8) | <code>props: { title: string; description: string; action?: ReactNode }</code> | <code>import("react").JSX.Element</code> |
| [`Feedback`](../frontend/src/components/Workspace.tsx#L11) | <code>props: { error?: string; success?: string }</code> | <code>import("react").JSX.Element</code> |
| [`ResourceState`](../frontend/src/components/Workspace.tsx#L14) | <code>props: { loading: boolean; error?: string; retry: () =&gt; void }</code> | <code>import("react").JSX.Element</code> |
| [`EmptyState`](../frontend/src/components/Workspace.tsx#L17) | <code>props: { title: string; children: ReactNode; action?: ReactNode }</code> | <code>import("react").JSX.Element</code> |
| [`PageControls`](../frontend/src/components/Workspace.tsx#L20) | <code>props: { data?: Page&lt;unknown&gt;; page: number; onChange: (page: number) =&gt; void }</code> | <code>import("react").JSX.Element &#124; null</code> |

### `frontend/src/features/admin/AssignmentsPage.tsx`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`loadChoices`](../frontend/src/features/admin/AssignmentsPage.tsx#L10) | <code>signal: AbortSignal</code> | <code>Promise&lt;{ people: User[]; venues: ManagedVenue[]; }&gt;</code> |
| [`AssignmentsPage`](../frontend/src/features/admin/AssignmentsPage.tsx#L14) | None | <code>import("react").JSX.Element</code> |

### `frontend/src/features/admin/UsersPage.tsx`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`UsersPage`](../frontend/src/features/admin/UsersPage.tsx#L12) | None | <code>import("react").JSX.Element</code> |
| [`UserRow`](../frontend/src/features/admin/UsersPage.tsx#L27) | <code>props: { person: User; own: boolean; onChange: (role: Role) =&gt; void }</code> | <code>import("react").JSX.Element</code> |

### `frontend/src/features/admin/VenuesPage.tsx`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`VenuesPage`](../frontend/src/features/admin/VenuesPage.tsx#L18) | None | <code>import("react").JSX.Element</code> |
| [`VenuesPage.change`](../frontend/src/features/admin/VenuesPage.tsx#L28) | <code>patch: Partial&lt;Filters&gt;</code> | <code>void</code> |

### `frontend/src/features/auth/AccountPage.tsx`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`AccountPage`](../frontend/src/features/auth/AccountPage.tsx#L11) | None | <code>import("react").JSX.Element &#124; null</code> |
| [`AccountPage.saveProfile`](../frontend/src/features/auth/AccountPage.tsx#L17) | <code>event: FormEvent&lt;HTMLFormElement&gt;</code> | <code>Promise&lt;void&gt;</code> |
| [`AccountPage.changePassword`](../frontend/src/features/auth/AccountPage.tsx#L29) | <code>event: FormEvent&lt;HTMLFormElement&gt;</code> | <code>Promise&lt;void&gt;</code> |

### `frontend/src/features/auth/AuthContext.ts`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`useAuth`](../frontend/src/features/auth/AuthContext.ts#L12) | None | <code>AuthState</code> |

### `frontend/src/features/auth/AuthPage.tsx`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`AuthPage`](../frontend/src/features/auth/AuthPage.tsx#L15) | <code>props: { register?: boolean }</code> | <code>import("react").JSX.Element</code> |
| [`AuthPage.submit`](../frontend/src/features/auth/AuthPage.tsx#L34) | <code>event: FormEvent&lt;HTMLFormElement&gt;</code> | <code>Promise&lt;void&gt;</code> |
| [`AuthPage.completeGoogleSignIn`](../frontend/src/features/auth/AuthPage.tsx#L54) | <code>credential?: string</code> | <code>void</code> |

### `frontend/src/features/auth/AuthProvider.tsx`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`AuthProvider`](../frontend/src/features/auth/AuthProvider.tsx#L11) | <code>props: { children: ReactNode }</code> | <code>import("react").JSX.Element</code> |
| [`AuthProvider.check`](../frontend/src/features/auth/AuthProvider.tsx#L34) | None | <code>void</code> |
| [`AuthProvider.expired`](../frontend/src/features/auth/AuthProvider.tsx#L35) | None | <code>void</code> |
| [`AuthProvider.startSession`](../frontend/src/features/auth/AuthProvider.tsx#L42) | <code>data: LoginResponse</code> | <code>void</code> |
| [`AuthProvider.signIn`](../frontend/src/features/auth/AuthProvider.tsx#L48) | <code>email: string, password: string</code> | <code>Promise&lt;void&gt;</code> |
| [`AuthProvider.signInWithGoogle`](../frontend/src/features/auth/AuthProvider.tsx#L53) | <code>credential: string</code> | <code>Promise&lt;void&gt;</code> |

### `frontend/src/features/favorites/api.ts`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`listFavorites`](../frontend/src/features/favorites/api.ts#L5) | <code>page: number, limit: number, signal: AbortSignal</code> | <code>Promise&lt;Page&lt;Favorite&gt;&gt;</code> |
| [`loadFavoriteVenueIds`](../frontend/src/features/favorites/api.ts#L16) | <code>signal: AbortSignal</code> | <code>Promise&lt;number[]&gt;</code> |
| [`addFavorite`](../frontend/src/features/favorites/api.ts#L30) | <code>venueId: number</code> | <code>Promise&lt;unknown&gt;</code> |
| [`removeFavorite`](../frontend/src/features/favorites/api.ts#L34) | <code>venueId: number</code> | <code>Promise&lt;unknown&gt;</code> |

### `frontend/src/features/favorites/FavoriteButton.tsx`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`FavoriteButton`](../frontend/src/features/favorites/FavoriteButton.tsx#L11) | <code>props: { venueId: number; onChanged?: () =&gt; void }</code> | <code>import("react").JSX.Element</code> |
| [`FavoriteButton.reload`](../frontend/src/features/favorites/FavoriteButton.tsx#L22) | None | <code>void</code> |
| [`FavoriteButton.toggle`](../frontend/src/features/favorites/FavoriteButton.tsx#L26) | None | <code>Promise&lt;void&gt;</code> |

### `frontend/src/features/favorites/FavoritesPage.tsx`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`FavoritesPage`](../frontend/src/features/favorites/FavoritesPage.tsx#L11) | None | <code>import("react").JSX.Element</code> |

### `frontend/src/features/favorites/favoritesSlice.ts`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`favoritesCleared`](../frontend/src/features/favorites/favoritesSlice.ts#L29) | None | <code>FavoritesState</code> |

### `frontend/src/features/favorites/FavoritesSync.tsx`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`FavoritesSync`](../frontend/src/features/favorites/FavoritesSync.tsx#L6) | None | <code>null</code> |

### `frontend/src/features/staff/measureNoise.ts`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`measureNoise`](../frontend/src/features/staff/measureNoise.ts#L10) | <code>signal: AbortSignal</code> | <code>Promise&lt;NoiseReading&gt;</code> |
| [`measureNoise.cleanup`](../frontend/src/features/staff/measureNoise.ts#L57) | None | <code>void</code> |
| [`measureNoise.abort`](../frontend/src/features/staff/measureNoise.ts#L61) | None | <code>void</code> |

### `frontend/src/features/staff/StaffPage.tsx`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`StaffPage`](../frontend/src/features/staff/StaffPage.tsx#L20) | None | <code>import("react").JSX.Element</code> |
| [`ConditionEditor`](../frontend/src/features/staff/StaffPage.tsx#L36) | <code>props: { venue: Venue; onClose: () =&gt; void; onSaved: () =&gt; void }</code> | <code>import("react").JSX.Element</code> |
| [`ConditionEditor.sampleNoise`](../frontend/src/features/staff/StaffPage.tsx#L46) | None | <code>Promise&lt;void&gt;</code> |
| [`ConditionEditor.cancelMeasurement`](../frontend/src/features/staff/StaffPage.tsx#L70) | None | <code>void</code> |

### `frontend/src/features/suggestions/api.ts`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`listMySuggestions`](../frontend/src/features/suggestions/api.ts#L9) | <code>page: number, status: string, signal: AbortSignal</code> | <code>Promise&lt;Page&lt;Suggestion&gt;&gt;</code> |
| [`getMySuggestion`](../frontend/src/features/suggestions/api.ts#L18) | <code>id: number, signal: AbortSignal</code> | <code>Promise&lt;Suggestion&gt;</code> |
| [`submitSuggestion`](../frontend/src/features/suggestions/api.ts#L25) | <code>input: PlaceInput</code> | <code>Promise&lt;unknown&gt;</code> |
| [`updateMySuggestion`](../frontend/src/features/suggestions/api.ts#L29) | <code>id: number, input: Partial&lt;PlaceInput&gt;</code> | <code>Promise&lt;unknown&gt;</code> |
| [`withdrawMySuggestion`](../frontend/src/features/suggestions/api.ts#L37) | <code>id: number</code> | <code>Promise&lt;{ withdrawMySuggestion: boolean; }&gt;</code> |

### `frontend/src/features/suggestions/SuggestionsPage.tsx`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`SuggestionsPage`](../frontend/src/features/suggestions/SuggestionsPage.tsx#L18) | <code>props: { manage?: boolean }</code> | <code>import("react").JSX.Element</code> |
| [`MySuggestionDetails`](../frontend/src/features/suggestions/SuggestionsPage.tsx#L47) | <code>props: { id: number; onClose: () =&gt; void }</code> | <code>import("react").JSX.Element</code> |
| [`SuggestionDetails`](../frontend/src/features/suggestions/SuggestionsPage.tsx#L58) | <code>props: { suggestion: Suggestion; manage?: boolean; onClose: () =&gt; void; onReviewed?: () =&gt; void }</code> | <code>import("react").JSX.Element</code> |

### `frontend/src/features/venues/api.ts`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`listVenues`](../frontend/src/features/venues/api.ts#L10) | <code>filters: VenueFilters, signal: AbortSignal</code> | <code>Promise&lt;VenueList&gt;</code> |
| [`getVenue`](../frontend/src/features/venues/api.ts#L32) | <code>id: number, signal: AbortSignal</code> | <code>Promise&lt;Venue&gt;</code> |
| [`venueError`](../frontend/src/features/venues/api.ts#L39) | <code>error: unknown</code> | <code>string</code> |

### `frontend/src/features/venues/BusyTimes.tsx`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`hourLabel`](../frontend/src/features/venues/BusyTimes.tsx#L17) | <code>hour: number</code> | <code>string</code> |
| [`BusyTimes`](../frontend/src/features/venues/BusyTimes.tsx#L21) | <code>props: { venueId: number }</code> | <code>import("react").JSX.Element</code> |

### `frontend/src/features/venues/conditions.ts`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`getFreshness`](../frontend/src/features/venues/conditions.ts#L5) | <code>conditions: VenueConditions, now: number</code> | <code>Freshness</code> |
| [`confirmationLabel`](../frontend/src/features/venues/conditions.ts#L13) | <code>confirmedAt: string &#124; null, now: number</code> | <code>string</code> |
| [`conditionValues`](../frontend/src/features/venues/conditions.ts#L23) | <code>conditions: VenueConditions, freshness: Freshness</code> | <code>{ noise: string; crowding: string; seats: string; }</code> |

### `frontend/src/features/venues/ExplorePage.tsx`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`ExplorePage`](../frontend/src/features/venues/ExplorePage.tsx#L16) | None | <code>import("react").JSX.Element</code> |
| [`ExplorePage.updateFilters`](../frontend/src/features/venues/ExplorePage.tsx#L25) | <code>patch: Partial&lt;Filters&gt;</code> | <code>void</code> |
| [`ExplorePage.reset`](../frontend/src/features/venues/ExplorePage.tsx#L28) | None | <code>void</code> |

### `frontend/src/features/venues/exploreSlice.ts`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`filtersChanged`](../frontend/src/features/venues/exploreSlice.ts#L21) | <code>state: import("@reduxjs/toolkit").WritableNonArrayDraft&lt;VenueFilters&gt;, action: PayloadAction&lt;Partial&lt;Omit&lt;VenueFilters, 'page'&gt;&gt;&gt;</code> | <code>{ page: number; search: string; city: string; type: import("./types.ts").VenueType &#124; ""; noiseLevel: import("./types.ts").NoiseLevel &#124; ""; crowdingLevel: import("./types.ts").CrowdingLevel &#124; ""; availability: import("./types.ts").Availability &#124; ""; hasWifi: boolean; hasPowerOutlets: boolean; }</code> |
| [`pageChanged`](../frontend/src/features/venues/exploreSlice.ts#L24) | <code>state: import("@reduxjs/toolkit").WritableNonArrayDraft&lt;VenueFilters&gt;, action: PayloadAction&lt;number&gt;</code> | <code>void</code> |
| [`filtersCleared`](../frontend/src/features/venues/exploreSlice.ts#L27) | None | <code>VenueFilters</code> |

### `frontend/src/features/venues/useVenues.ts`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`useVenues`](../frontend/src/features/venues/useVenues.ts#L7) | <code>filters: VenueFilters</code> | <code>{ data: VenueList &#124; undefined; error: string &#124; undefined; loading: boolean; retry: () =&gt; void; }</code> |
| [`useVenues.load`](../frontend/src/features/venues/useVenues.ts#L14) | None | <code>Promise&lt;void&gt;</code> |
| [`useVenue`](../frontend/src/features/venues/useVenues.ts#L34) | <code>id: number &#124; null</code> | <code>{ data: Venue &#124; undefined; error: string &#124; undefined; loading: boolean; retry: () =&gt; void; }</code> |
| [`useVenue.load`](../frontend/src/features/venues/useVenues.ts#L41) | <code>venueId: number</code> | <code>Promise&lt;void&gt;</code> |
| [`useConditionClock`](../frontend/src/features/venues/useVenues.ts#L60) | <code>venues: Venue[]</code> | <code>number</code> |

### `frontend/src/features/venues/VenueCard.tsx`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`VenueImage`](../frontend/src/features/venues/VenueCard.tsx#L8) | <code>props: { venue: Venue }</code> | <code>import("react").JSX.Element</code> |
| [`VenueAmenities`](../frontend/src/features/venues/VenueCard.tsx#L23) | <code>props: { venue: Venue; compact?: boolean }</code> | <code>import("react").JSX.Element</code> |
| [`VenueConditions`](../frontend/src/features/venues/VenueCard.tsx#L30) | <code>props: { venue: Venue; now: number; compact?: boolean }</code> | <code>import("react").JSX.Element</code> |
| [`VenueCard`](../frontend/src/features/venues/VenueCard.tsx#L50) | <code>props: { venue: Venue; now: number; onOpen: (id: number) =&gt; void }</code> | <code>import("react").JSX.Element</code> |

### `frontend/src/features/venues/VenueDetails.tsx`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`VenueDetails`](../frontend/src/features/venues/VenueDetails.tsx#L19) | <code>props: { id: number &#124; null; onClose: () =&gt; void }</code> | <code>import("react").JSX.Element</code> |

### `frontend/src/features/venues/VenueFilters.tsx`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`SearchForm`](../frontend/src/features/venues/VenueFilters.tsx#L14) | <code>props: { filters: Filters; onChange: (patch: Partial&lt;Filters&gt;) =&gt; void }</code> | <code>import("react").JSX.Element</code> |
| [`SearchForm.submit`](../frontend/src/features/venues/VenueFilters.tsx#L17) | <code>event: FormEvent&lt;HTMLFormElement&gt;</code> | <code>void</code> |
| [`VenueFilters`](../frontend/src/features/venues/VenueFilters.tsx#L32) | <code>props: { filters: Filters; onChange: (patch: Partial&lt;Filters&gt;) =&gt; void }</code> | <code>import("react").JSX.Element</code> |

### `frontend/src/lib/api-error.ts`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`errorMessage`](../frontend/src/lib/api-error.ts#L12) | <code>error: unknown</code> | <code>string</code> |

### `frontend/src/lib/forms.ts`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`validatePasswordPair`](../frontend/src/lib/forms.ts#L1) | <code>form: HTMLFormElement, passwordName: string</code> | <code>void</code> |

### `frontend/src/lib/graphql.ts`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`queryGraphQL`](../frontend/src/lib/graphql.ts#L10) | <code>query: string, variables: object, signal?: AbortSignal, authenticated?: boolean</code> | <code>Promise&lt;T&gt;</code> |

### `frontend/src/lib/hooks.ts`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`subscribeRoute`](../frontend/src/lib/hooks.ts#L4) | <code>callback: () =&gt; void</code> | <code>() =&gt; void</code> |
| [`useRoute`](../frontend/src/lib/hooks.ts#L5) | None | <code>string</code> |
| [`navigate`](../frontend/src/lib/hooks.ts#L6) | <code>path: string</code> | <code>void</code> |
| [`useResource`](../frontend/src/lib/hooks.ts#L8) | <code>path: string &#124; null, loader?: (signal: AbortSignal) =&gt; Promise&lt;T&gt;</code> | <code>{ data: T &#124; undefined; error: string &#124; undefined; loading: boolean; reload: () =&gt; void; }</code> |
| [`useResource.load`](../frontend/src/lib/hooks.ts#L15) | None | <code>Promise&lt;void&gt;</code> |
| [`useAction`](../frontend/src/lib/hooks.ts#L29) | None | <code>{ busy: boolean; error: string; success: string; run: (task: () =&gt; Promise&lt;void&gt;, message?: string) =&gt; Promise&lt;boolean&gt;; }</code> |
| [`useAction.run`](../frontend/src/lib/hooks.ts#L34) | <code>task: () =&gt; Promise&lt;void&gt;, message?: string</code> | <code>Promise&lt;boolean&gt;</code> |

### `frontend/src/lib/http.ts`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`setAccessToken`](../frontend/src/lib/http.ts#L8) | <code>value: string &#124; null</code> | <code>void</code> |
| [`getAccessToken`](../frontend/src/lib/http.ts#L9) | None | <code>string &#124; null</code> |
| [`allPages`](../frontend/src/lib/http.ts#L22) | <code>path: string, signal: AbortSignal</code> | <code>Promise&lt;T[]&gt;</code> |

### `frontend/src/lib/session.ts`

| Method or function | Parameters | Returns |
| --- | --- | --- |
| [`readSession`](../frontend/src/lib/session.ts#L4) | None | <code>Session &#124; null</code> |
| [`storeSession`](../frontend/src/lib/session.ts#L13) | <code>value: Session &#124; null</code> | <code>void</code> |
