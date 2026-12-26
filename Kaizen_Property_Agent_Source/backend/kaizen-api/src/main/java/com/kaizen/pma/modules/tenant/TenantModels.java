package com.kaizen.pma.modules.tenant;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

public final class TenantModels {
    private TenantModels() {}
    public record TenantProfile(String displayName, String email) {}
    public record ProfileInput(@NotBlank @Size(max=120) String displayName,
                               @NotBlank @Email @Size(max=180) String email) {}
    public record Lease(UUID id, String propertyCode, String residence, String unit, String contract, String currency,
                        BigDecimal monthlyRent, LocalDate startOn, LocalDate endOn, String status) {}
    public record Entry(LocalDate postedOn, String description, String kind, BigDecimal amount) {}
    public record Statement(String currency, BigDecimal openingBalance, BigDecimal charged, BigDecimal paid,
                            BigDecimal closingBalance, List<Entry> entries) {}
    public record Document(UUID id, String title) {}
    public record DocumentContent(String title, String body) {}
    public record Ticket(UUID id, String title, String category, String description, String status, OffsetDateTime createdAt,
                         UUID vendorId, String vendorName, String vendorCompany, String vendorTrade, String vendorPhone,
                         String vendorEmail, BigDecimal vendorRating, Boolean vendorVerified, OffsetDateTime scheduledFor,
                         OffsetDateTime resolvedAt, Integer attachmentCount) {}
    public record MaintenanceAssignment(UUID workId, String title, String propertyName, String unit, String status,
                                        String vendorName, String vendorCompany, String vendorTrade, String vendorPhone,
                                        String vendorEmail, BigDecimal vendorRating, Boolean vendorVerified,
                                        LocalDate slaDueOn, OffsetDateTime assignedAt) {}
    public record Attachment(UUID id, String fileName, String contentType, long sizeBytes, OffsetDateTime uploadedAt) {}
    public record AttachmentContent(String fileName, String contentType, byte[] content) {}
    public record Condition(UUID id, String room, String observation, String response) {}
    public record LifecycleEvent(UUID id, String eventType, OffsetDateTime eventAt, String status, String note) {}
    public record ContactRequest(UUID id, String recipientType, String recipientName, String category, String subject,
                                 String message, String urgency, String status, UUID ticketId, OffsetDateTime createdAt) {}
    public record TenantNotice(UUID id, String title, String message, boolean seen) {}
    public record Listing(UUID id, String code, String title, String area, int beds, String currency, BigDecimal rent,
                          double latitude, double longitude, String amenities, String brokerName, boolean saved, boolean held) {}
    public record TenantBroker(UUID id, String name, String agency, String license, String market) {}
    public record Reservation(UUID id, UUID listingId, String title, String code, String status, OffsetDateTime expiresAt, boolean applicationSubmitted) {}
    public record Reference(UUID id, String label, double latitude, double longitude) {}
    public record Feedback(UUID id, int rating, String comment, OffsetDateTime createdAt) {}
    public record ViewingRequest(UUID id, UUID listingId, String listingTitle, String listingCode, String brokerName,
                                 LocalDate preferredDate, String preferredWindow, String note, String status,
                                 OffsetDateTime createdAt) {}
    public record Overview(TenantProfile profile, Lease lease, List<Document> documents, List<Ticket> tickets,
                           List<MaintenanceAssignment> maintenanceAssignments,
                           List<Condition> conditions, List<TenantNotice> notices, List<Reservation> reservations,
                           List<Reference> references, List<Feedback> feedback, List<LifecycleEvent> lifecycle,
                           List<ContactRequest> contactRequests, List<ViewingRequest> viewings) {}
    public record SaveInput(boolean saved) {}
    public record TicketInput(@NotBlank @Size(max=120) String title,
                              @NotNull Category category, @NotBlank @Size(max=1800) String description) {}
    public enum Category { HVAC, PLUMBING, ELECTRICAL, GENERAL }
    public enum ConditionResponse { ACKNOWLEDGED, FOLLOW_UP }
    public record ConditionInput(@NotNull ConditionResponse response) {}
    public record FeedbackInput(@NotNull @Min(1) @Max(5) Integer rating, @NotBlank @Size(max=1200) String comment) {}
    public record ReferenceInput(@NotBlank @Size(max=70) String label, @NotNull @DecimalMin("-90") @DecimalMax("90") Double latitude,
                                 @NotNull @DecimalMin("-180") @DecimalMax("180") Double longitude) {}
    public enum ViewingWindow { MORNING, AFTERNOON, EVENING }
    public record ViewingInput(@NotNull UUID listingId, @NotNull @FutureOrPresent LocalDate preferredDate,
                               @NotNull ViewingWindow preferredWindow, @Size(max=600) String note) {}
    public enum RecipientType { PROPERTY_AGENT, PROPERTY_OWNER }
    public enum ContactCategory { MAINTENANCE, LEASING, PAYMENTS, MOVE_OUT, GENERAL }
    public enum ContactUrgency { NORMAL, URGENT }
    public record ContactRequestInput(@NotNull RecipientType recipientType, @NotNull ContactCategory category,
                                      @NotNull ContactUrgency urgency, UUID ticketId,
                                      @NotBlank @Size(max=140) String subject,
                                      @NotBlank @Size(max=1800) String message) {}
}
