package com.kaizen.pma.modules.tenant;

import static com.kaizen.pma.modules.tenant.TenantModels.*;

import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import java.security.Principal;
import java.util.List;
import java.util.UUID;
import org.springframework.context.annotation.Profile;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.bind.annotation.*;

@Profile("demo")
@Tag(name = "Tenant")
@RestController
@RequestMapping("/api/v1/tenant")
class TenantController {
    private final TenantService service;

    TenantController(TenantService service) {
        this.service = service;
    }

    @GetMapping("/overview") Overview overview(Principal user) { return service.overview(user.getName()); }
    @PutMapping("/profile") TenantProfile profile(Principal user, @Valid @RequestBody ProfileInput input) {
        return service.updateProfile(user.getName(),input);
    }
    @GetMapping("/listings") List<Listing> listings(Principal user) { return service.listings(user.getName()); }
    @GetMapping("/brokers") List<TenantBroker> brokers() { return service.brokers(); }
    @GetMapping("/statement")
    Statement statement(Principal user, @RequestParam @Min(2000) @Max(2100) int year,
                        @RequestParam(required=false) @Min(1) @Max(12) Integer month) {
        return service.statement(user.getName(),year,month);
    }

    @GetMapping("/documents/{id}")
    DocumentContent document(Principal user, @PathVariable UUID id) { return service.document(user.getName(),id); }

    @PutMapping("/saved/{id}") @ResponseStatus(HttpStatus.NO_CONTENT)
    void save(Principal user, @PathVariable UUID id, @Valid @RequestBody SaveInput input) {
        service.save(user.getName(),id,input.saved());
    }

    @PostMapping("/reservations/{id}") @ResponseStatus(HttpStatus.NO_CONTENT)
    void reserve(Principal user, @PathVariable UUID id) { service.reserve(user.getName(),id); }
    @PostMapping("/reservations/{id}/application") @ResponseStatus(HttpStatus.NO_CONTENT)
    void applyForLease(Principal user, @PathVariable UUID id) { service.applyForLease(user.getName(),id); }

    @DeleteMapping("/reservations/{id}") @ResponseStatus(HttpStatus.NO_CONTENT)
    void cancel(Principal user, @PathVariable UUID id) { service.cancel(user.getName(),id); }

    @GetMapping("/viewings") List<ViewingRequest> viewings(Principal user) { return service.viewings(user.getName()); }
    @PostMapping("/viewings") @ResponseStatus(HttpStatus.NO_CONTENT)
    void requestViewing(Principal user, @Valid @RequestBody ViewingInput input) { service.requestViewing(user.getName(),input); }
    @DeleteMapping("/viewings/{id}") @ResponseStatus(HttpStatus.NO_CONTENT)
    void cancelViewing(Principal user, @PathVariable UUID id) { service.cancelViewing(user.getName(),id); }

    @PostMapping("/tickets") @ResponseStatus(HttpStatus.NO_CONTENT)
    void ticket(Principal user, @Valid @RequestBody TicketInput input) { service.ticket(user.getName(),input); }
    @PutMapping("/tickets/{id}/confirmation") @ResponseStatus(HttpStatus.NO_CONTENT)
    void confirm(Principal user, @PathVariable UUID id) { service.confirm(user.getName(),id); }
    @GetMapping("/tickets/{id}/attachments")
    List<Attachment> attachments(Principal user, @PathVariable UUID id) { return service.attachments(user.getName(),id); }
    @PostMapping(path="/tickets/{id}/attachments", consumes=MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void attachment(Principal user, @PathVariable UUID id, @RequestPart("file") MultipartFile file) {
        service.attachment(user.getName(),id,file);
    }
    @GetMapping("/tickets/{id}/attachments/{attachmentId}")
    ResponseEntity<byte[]> attachment(Principal user, @PathVariable UUID id, @PathVariable UUID attachmentId) {
        AttachmentContent content=service.attachment(user.getName(),id,attachmentId);
        MediaType mediaType=MediaType.parseMediaType(content.contentType());
        return ResponseEntity.ok().contentType(mediaType)
            .header("Content-Disposition","inline; filename=\""+content.fileName()+"\"")
            .body(content.content());
    }

    @PutMapping("/condition/{id}") @ResponseStatus(HttpStatus.NO_CONTENT)
    void condition(Principal user, @PathVariable UUID id, @Valid @RequestBody ConditionInput input) {
        service.condition(user.getName(),id,input.response());
    }

    @PostMapping("/feedback") @ResponseStatus(HttpStatus.NO_CONTENT)
    void feedback(Principal user, @Valid @RequestBody FeedbackInput input) { service.feedback(user.getName(),input); }

    @PostMapping("/contact-requests") @ResponseStatus(HttpStatus.NO_CONTENT)
    void contact(Principal user, @Valid @RequestBody ContactRequestInput input) { service.contact(user.getName(),input); }

    @PostMapping("/references") @ResponseStatus(HttpStatus.NO_CONTENT)
    void reference(Principal user, @Valid @RequestBody ReferenceInput input) { service.reference(user.getName(),input); }
    @DeleteMapping("/references/{id}") @ResponseStatus(HttpStatus.NO_CONTENT)
    void removeReference(Principal user, @PathVariable UUID id) { service.removeReference(user.getName(),id); }

    @PutMapping("/notifications/{id}/read") @ResponseStatus(HttpStatus.NO_CONTENT)
    void seen(Principal user, @PathVariable UUID id) { service.seen(user.getName(),id); }
}
