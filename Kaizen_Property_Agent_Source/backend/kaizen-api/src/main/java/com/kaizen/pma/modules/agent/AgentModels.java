package com.kaizen.pma.modules.agent;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

public final class AgentModels {
    private AgentModels() {}

    public enum Market { QATAR, DUBAI }
    public enum Type { RESIDENTIAL, COMMERCIAL, MIXED }
    public enum Purpose { RENT, SALE, UPCOMING }
    public enum Kind {
        MANDATE, LISTING, ENQUIRY, VIEWING, OFFER, ONBOARDING, LEASE, WORK_ORDER, DOCUMENT,
        BUILDING_ASSET, COMPLIANCE, FINANCE, CONDITION
    }
    public enum DraftMode {
        LISTING, ENQUIRY_SUMMARY, VIEWING_CHECKLIST, EXPIRY_FOLLOW_UP, OWNER_UPDATE, VACANCY_ACTIONS
    }

    public record Broker(String username, String displayName, String agency, String brokerage,
                         Market market, String region, String licenceNo, LocalDate licenceExpires,
                         LocalDate licenceChecked, boolean verified, int completedCount,
                         BigDecimal ownerRating, BigDecimal tenantRating) {}
    public record Vendor(UUID id, String name, String company, String trade, String phone,
                         String email, BigDecimal rating, boolean verified) {}
    public record MaintenanceEvent(String actor, String eventType, String note, OffsetDateTime createdAt) {}
    public record MaintenanceWorkOrder(UUID workId, String title, String propertyName, String currency,
                                       String workStatus, int version, UUID vendorId, String vendorName,
                                       String vendorCompany, String vendorTrade, String vendorPhone,
                                       String vendorEmail, BigDecimal vendorRating, Boolean vendorVerified,
                                       BigDecimal quoteAmount, LocalDate slaDueOn, String approvalStatus,
                                       String assignmentStatus, String closureStatus, String proposalNote,
                                       String ownerNote, String closureNote, String approvedBy,
                                       OffsetDateTime approvedAt, OffsetDateTime assignedAt, String closedBy,
                                       OffsetDateTime closedAt,
                                       List<MaintenanceEvent> events) {}
    public record MaintenanceWorkOrderRow(UUID workId, String title, String propertyName, String currency,
                                          String workStatus, int version, UUID vendorId, String vendorName,
                                          String vendorCompany, String vendorTrade, String vendorPhone,
                                          String vendorEmail, BigDecimal vendorRating, Boolean vendorVerified,
                                          BigDecimal quoteAmount, LocalDate slaDueOn, String approvalStatus,
                                          String assignmentStatus, String closureStatus, String proposalNote,
                                          String ownerNote, String closureNote, String approvedBy,
                                          OffsetDateTime approvedAt, OffsetDateTime assignedAt, String closedBy,
                                          OffsetDateTime closedAt) {}
    public record Licence(Market market, String licenceNo, LocalDate expiresOn, LocalDate checkedOn, boolean verified) {}
    public record Me(Broker broker, List<Licence> licences, boolean crmEnabled) {}
    public record ProfilePhotoStatus(boolean hasPhoto, String visibility, boolean adminConsent,
                                     OffsetDateTime uploadedAt, OffsetDateTime updatedAt) {}
    public record ProfilePhotoReview(String username, String displayName, String agency, String visibility,
                                     boolean adminConsent, OffsetDateTime uploadedAt,
                                     OffsetDateTime updatedAt) {}
    public record ProfilePhotoContent(String fileName, String contentType, byte[] content) {}
    public record ProfilePhotoConsentInput(boolean approved) {}
    public record Property(UUID id, String code, String name, String district, Market market, Type type,
                           Purpose purpose, double latitude, double longitude, String address, String currency,
                           int totalUnits, int occupiedUnits, int availableUnits, BigDecimal startingRent, boolean saved) {}
    public record Unit(UUID id, UUID propertyId, String label, int beds, BigDecimal areaSqm, BigDecimal monthlyRent,
                       String occupancy, LocalDate vacantSince, boolean cleaning, boolean mep, boolean inspection, int version) {}
    public record Work(UUID id, UUID propertyId, UUID unitId, Kind kind, String title, String note, String status,
                       LocalDate dueOn, OffsetDateTime appointmentAt, BigDecimal amount, String source,
                       UUID parentId, int version, OffsetDateTime updatedAt, String propertyName, String currency) {}
    public record Notice(UUID workId, int version, String title, Kind kind, LocalDate dueOn, boolean read) {}
    public record TenantContactRequest(UUID id, String tenantName, String propertyCode, String unit,
                                       String recipientType, String category, String subject, String message,
                                       String urgency, String status, UUID ticketId, OffsetDateTime createdAt) {}
    public enum ContactStatus { OPEN, IN_REVIEW, RESPONDED, CLOSED }
    public record ContactRequestStatusInput(@NotNull ContactStatus status) {}
    public record Audit(String actor, String action, OffsetDateTime createdAt) {}
    public record Dashboard(int properties, int units, int occupied, int vacancies, int activeMandates,
                            int activeEnquiries, int expiringLeases, List<Work> pipeline, List<Work> maintenance) {}
    public record PropertyInput(@NotBlank @Size(max=96) String name, @NotBlank @Size(max=80) String district,
                                @NotNull Market market, @NotNull Type type, @NotNull Purpose purpose,
                                @NotNull @DecimalMin("-90") @DecimalMax("90") BigDecimal latitude,
                                @NotNull @DecimalMin("-180") @DecimalMax("180") BigDecimal longitude,
                                @NotBlank @Size(max=220) String address) {}
    public record UnitInput(@NotBlank @Size(max=45) String label, @NotNull @Min(0) @Max(50) Integer beds,
                            @NotNull @DecimalMin("0.01") @Digits(integer=8,fraction=2) BigDecimal areaSqm,
                            @NotNull @PositiveOrZero @Digits(integer=12,fraction=2) BigDecimal monthlyRent) {}
    public record ReadinessInput(@NotNull @PositiveOrZero Integer version, @NotNull Boolean cleaning,
                                 @NotNull Boolean mep, @NotNull Boolean inspection) {}
    public record WorkInput(@NotNull UUID propertyId, UUID unitId, UUID parentId,
                            @NotBlank @Size(max=140) String title, @Size(max=1800) String note,
                            LocalDate dueOn, OffsetDateTime appointmentAt,
                            @Positive @Digits(integer=12,fraction=2) BigDecimal amount,
                            @Size(max=120) String source) {}
    public record Transition(@NotBlank @Size(max=35) String status, @NotNull @PositiveOrZero Integer version) {}
    public record MaintenanceProposalInput(@NotNull UUID vendorId,
                                           @NotNull @Positive @Digits(integer=12,fraction=2) BigDecimal quoteAmount,
                                           @NotNull @FutureOrPresent LocalDate slaDueOn,
                                           @Size(max=1200) String note,
                                           @NotNull @PositiveOrZero Integer version) {}
    public record MaintenanceApprovalInput(@NotBlank @Pattern(regexp="APPROVED|REJECTED") String decision,
                                           @Size(max=1200) String note,
                                           @NotNull @PositiveOrZero Integer version) {}
    public record MaintenanceStatusInput(@NotBlank @Pattern(regexp="IN_PROGRESS|AWAITING_CLOSURE") String status,
                                         @NotNull @PositiveOrZero Integer version) {}
    public record SavedInput(@NotNull Boolean saved) {}
    public record LicenceInput(@NotBlank @Size(max=60) String licenceNo, @NotNull @FutureOrPresent LocalDate expiresOn) {}
    public record DraftInput(@NotNull DraftMode mode, @NotNull UUID propertyId, UUID unitId, UUID workId,
                             @Pattern(regexp="en|ar") String language) {}
    public record Draft(String text, String provider, List<String> sources) {}
}
