package com.cx.session.adapter.in.rest;

import com.cx.session.application.command.CreateCustomerSessionCommand;
import com.cx.session.application.command.JoinSessionCommand;
import com.cx.session.application.port.in.CreateCustomerSessionUseCase;
import com.cx.session.application.port.in.GetEngagementSessionUseCase;
import com.cx.session.application.port.in.JoinEngagementSessionUseCase;
import com.cx.session.domain.EngagementSession;
import com.cx.session.domain.ParticipantRole;
import com.cx.session.domain.SessionId;
import com.cx.session.domain.SessionType;
import com.cx.shared.kernel.TenantContext;
import com.cx.shared.kernel.TenantId;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.enums.ParameterIn;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/sessions")
@Tag(name = "Sessions", description = "Customer Engagement Session Lifecycle Management APIs")
public class SessionController {

    private final CreateCustomerSessionUseCase createCustomerSessionUseCase;
    private final GetEngagementSessionUseCase getEngagementSessionUseCase;
    private final JoinEngagementSessionUseCase joinEngagementSessionUseCase;
    private final com.cx.session.application.port.in.GenerateJitsiJoinInfoUseCase generateJitsiJoinInfoUseCase;

    public SessionController(
            CreateCustomerSessionUseCase createCustomerSessionUseCase,
            GetEngagementSessionUseCase getEngagementSessionUseCase,
            JoinEngagementSessionUseCase joinEngagementSessionUseCase,
            com.cx.session.application.port.in.GenerateJitsiJoinInfoUseCase generateJitsiJoinInfoUseCase) {
        this.createCustomerSessionUseCase = createCustomerSessionUseCase;
        this.getEngagementSessionUseCase = getEngagementSessionUseCase;
        this.joinEngagementSessionUseCase = joinEngagementSessionUseCase;
        this.generateJitsiJoinInfoUseCase = generateJitsiJoinInfoUseCase;
    }

    @PostMapping
    @Operation(
            summary = "Create customer engagement session",
            description = "Creates a new customer voice or video engagement session and allocates Jitsi room configurations. Guarantees safety via Idempotency-Key header.",
            parameters = {
                @Parameter(name = "X-Tenant-Id", in = ParameterIn.HEADER, required = true, description = "UUID identifying the tenant organization context"),
                @Parameter(name = "Idempotency-Key", in = ParameterIn.HEADER, required = true, description = "Unique transactional UUID to prevent double execution")
            },
            responses = {
                @ApiResponse(responseCode = "201", description = "Session established successfully",
                        content = @Content(schema = @Schema(implementation = SessionResponse.class))),
                @ApiResponse(responseCode = "400", description = "Input request parameter validation failure"),
                @ApiResponse(responseCode = "401", description = "Authentication context missing or malformed tenant token")
            }
    )
    public ResponseEntity<SessionResponse> createSession(
            @RequestHeader(value = "Idempotency-Key") String idempotencyKey,
            @Valid @RequestBody CreateSessionRequest request) {

        // Retrieve validated context tenant
        TenantId tenantId = TenantContext.requireTenantId();

        CreateCustomerSessionCommand command = new CreateCustomerSessionCommand(
                tenantId,
                request.customerId(),
                request.sessionType(),
                request.channel(),
                idempotencyKey
        );

        EngagementSession session = createCustomerSessionUseCase.createSession(command);
        return ResponseEntity.status(HttpStatus.CREATED).body(mapToResponse(session));
    }

    @GetMapping("/{id}")
    @Operation(
            summary = "Get engagement session by ID",
            description = "Retrieves the details of an existing engagement session by ID. Strictly scoped to the authenticated tenant context.",
            parameters = {
                @Parameter(name = "X-Tenant-Id", in = ParameterIn.HEADER, required = true, description = "UUID identifying the tenant organization context"),
                @Parameter(name = "id", in = ParameterIn.PATH, required = true, description = "UUID identifying the engagement session")
            },
            responses = {
                @ApiResponse(responseCode = "200", description = "Session retrieved successfully",
                        content = @Content(schema = @Schema(implementation = SessionResponse.class))),
                @ApiResponse(responseCode = "404", description = "Engagement session not found in current tenant context")
            }
    )
    public ResponseEntity<SessionResponse> getSession(@PathVariable(name = "id") UUID id) {
        TenantId tenantId = TenantContext.requireTenantId();
        EngagementSession session = getEngagementSessionUseCase.getSession(tenantId, new SessionId(id));
        return ResponseEntity.ok(mapToResponse(session));
    }

    @PostMapping("/{id}/join")
    @Operation(
            summary = "Join participant to engagement session",
            description = "Registers a customer, agent, or AI participant to the specified engagement session and automatically moves the session status according to context logic.",
            parameters = {
                @Parameter(name = "X-Tenant-Id", in = ParameterIn.HEADER, required = true, description = "UUID identifying the tenant organization context"),
                @Parameter(name = "id", in = ParameterIn.PATH, required = true, description = "UUID identifying the engagement session")
            },
            responses = {
                @ApiResponse(responseCode = "200", description = "Participant successfully joined and tracked",
                        content = @Content(schema = @Schema(implementation = SessionResponse.class))),
                @ApiResponse(responseCode = "404", description = "Session not found"),
                @ApiResponse(responseCode = "400", description = "Participant cannot join due to current session state")
            }
    )
    public ResponseEntity<SessionResponse> joinSession(
            @PathVariable(name = "id") UUID id,
            @Valid @RequestBody JoinSessionRequest request) {

        TenantId tenantId = TenantContext.requireTenantId();

        JoinSessionCommand command = new JoinSessionCommand(
                tenantId,
                new SessionId(id),
                request.participantId(),
                request.role(),
                "operator-" + request.role() // Operator logging context
        );

        EngagementSession session = joinEngagementSessionUseCase.joinSession(command);
        return ResponseEntity.ok(mapToResponse(session));
    }

    @PostMapping("/{id}/jitsi/join-info")
    @Operation(
            summary = "Generate Jitsi join credentials",
            description = "Signs a secure, tenant-isolated Jitsi token and returns connection details for a participant.",
            parameters = {
                @Parameter(name = "X-Tenant-Id", in = ParameterIn.HEADER, required = true, description = "UUID identifying the tenant organization context"),
                @Parameter(name = "id", in = ParameterIn.PATH, required = true, description = "UUID identifying the engagement session")
            },
            responses = {
                @ApiResponse(responseCode = "200", description = "Credentials successfully generated",
                        content = @Content(schema = @Schema(implementation = com.cx.session.application.port.in.JitsiJoinInfoResponse.class))),
                @ApiResponse(responseCode = "404", description = "Session not found"),
                @ApiResponse(responseCode = "400", description = "Invalid request or validation failure")
            }
    )
    public ResponseEntity<com.cx.session.application.port.in.JitsiJoinInfoResponse> generateJitsiJoinInfo(
            @PathVariable(name = "id") UUID id,
            @Valid @RequestBody GenerateJitsiJoinInfoRequest request) {

        TenantId tenantId = TenantContext.requireTenantId();

        com.cx.session.application.command.GenerateJitsiJoinInfoCommand command = 
                new com.cx.session.application.command.GenerateJitsiJoinInfoCommand(
                        tenantId,
                        new SessionId(id),
                        request.participantId(),
                        request.role(),
                        request.displayName()
                );

        com.cx.session.application.port.in.JitsiJoinInfoResponse response = 
                generateJitsiJoinInfoUseCase.generateJoinInfo(command);
        return ResponseEntity.ok(response);
    }

    private SessionResponse mapToResponse(EngagementSession session) {
        List<ParticipantResponse> participants = session.getParticipants().stream()
                .map(p -> new ParticipantResponse(
                        p.getId(),
                        p.getParticipantId(),
                        p.getRole().name(),
                        p.getJoinedAt(),
                        p.getLeftAt()
                ))
                .collect(Collectors.toList());

        return new SessionResponse(
                session.getId().value(),
                session.getTenantId().value(),
                session.getCustomerId(),
                session.getSessionType().name(),
                session.getRoomId(),
                session.getStatus().name(),
                session.getChannel(),
                session.getJitsiRoomName(),
                participants,
                session.getCreatedAt(),
                session.getUpdatedAt(),
                session.getCreatedBy(),
                session.getUpdatedBy(),
                session.getCorrelationId()
        );
    }

    // --- Request and Response DTO Records ---

    public record CreateSessionRequest(
            @NotNull UUID customerId,
            @NotNull SessionType sessionType,
            @NotBlank String channel
    ) {}

    public record JoinSessionRequest(
            @NotNull UUID participantId,
            @NotNull ParticipantRole role
    ) {}

    public record GenerateJitsiJoinInfoRequest(
            @NotNull UUID participantId,
            @NotNull ParticipantRole role,
            @NotBlank String displayName
    ) {}

    public record ParticipantResponse(
            UUID id,
            UUID participantId,
            String role,
            Instant joinedAt,
            Instant leftAt
    ) {}

    public record SessionResponse(
            UUID id,
            UUID tenantId,
            UUID customerId,
            String sessionType,
            String roomId,
            String status,
            String channel,
            String jitsiRoomName,
            List<ParticipantResponse> participants,
            Instant createdAt,
            Instant updatedAt,
            String createdBy,
            String updatedBy,
            String correlationId
    ) {}
}
