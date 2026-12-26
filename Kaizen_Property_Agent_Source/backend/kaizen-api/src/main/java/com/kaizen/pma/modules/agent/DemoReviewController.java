package com.kaizen.pma.modules.agent;

import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.context.annotation.Profile;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.util.UUID;
import java.util.List;
import static com.kaizen.pma.modules.agent.AgentModels.*;

@RestController
@RequestMapping("/api/v1/agent-review")
@Profile("demo")
@Tag(name="Local owner and administrator fixtures")
class DemoReviewController {
    private final AgentStore store;
    private final PortfolioService portfolio;
    private final WorkflowService workflow;
    private final MaintenanceService maintenance;

    DemoReviewController(AgentStore store,PortfolioService portfolio,WorkflowService workflow,MaintenanceService maintenance) {
        this.store=store;
        this.portfolio=portfolio;
        this.workflow=workflow;
        this.maintenance=maintenance;
    }

    @GetMapping("/work/{id}") Work inspect(Authentication actor,@PathVariable UUID id) {
        return store.workForReviewer(actor.getName(),owner(actor),id);
    }
    @GetMapping("/contact-requests") List<TenantContactRequest> contactRequests(Authentication actor) {
        if (!owner(actor)) throw AgentErrors.forbidden("Only the assigned owner can read tenant contact requests.");
        return portfolio.ownerContactRequests(actor.getName());
    }
    @PutMapping("/contact-requests/{id}") @ResponseStatus(HttpStatus.NO_CONTENT)
    void contactStatus(Authentication actor,@PathVariable UUID id,@Valid @RequestBody ContactRequestStatusInput input) {
        if (!owner(actor)) throw AgentErrors.forbidden("Only the assigned owner can update tenant contact requests.");
        portfolio.updateContactStatus(actor.getName(),id,input.status(),true);
    }
    @PutMapping("/work/{id}/status")
    Work review(Authentication actor,@PathVariable UUID id,@Valid @RequestBody Transition input) {
        return workflow.review(actor.getName(),owner(actor),id,input);
    }
    @GetMapping("/maintenance")
    List<MaintenanceWorkOrder> maintenance(Authentication actor) {
        boolean isOwner=owner(actor);
        if (!isOwner&&!admin(actor)) throw AgentErrors.forbidden("Only the property owner or Company Admin can review maintenance proposals.");
        return maintenance.pending(actor.getName(),isOwner);
    }
    @PutMapping("/work/{id}/maintenance/approval")
    MaintenanceWorkOrder maintenanceApproval(Authentication actor,@PathVariable UUID id,
                                             @Valid @RequestBody MaintenanceApprovalInput input) {
        boolean isOwner=owner(actor);
        if (!isOwner&&!admin(actor)) throw AgentErrors.forbidden("Only the property owner or Company Admin can approve maintenance vendors.");
        return maintenance.approve(actor.getName(),isOwner,id,input);
    }
    @PostMapping("/mandates") @ResponseStatus(HttpStatus.CREATED)
    Work offer(Authentication actor,@Valid @RequestBody WorkInput input) {
        if (!owner(actor)) throw AgentErrors.forbidden("Only the assigned owner can offer a mandate.");
        return workflow.offerMandate(actor.getName(),input);
    }
    @PutMapping("/licences/{username}/{market}/verify")
    Licence verify(Authentication actor,@PathVariable String username,@PathVariable Market market) {
        if (owner(actor)) throw AgentErrors.forbidden("Only Company Admin can review licences.");
        return portfolio.verifyDemoLicence(username,market);
    }

    @GetMapping("/profile-photos")
    List<ProfilePhotoReview> profilePhotos(Authentication actor) {
        if (!admin(actor)) throw AgentErrors.forbidden("Only Company Admin can review profile photos.");
        return portfolio.profilePhotoReviews();
    }

    @PutMapping("/profile-photos/{username}/admin-consent")
    ProfilePhotoStatus adminPhotoConsent(Authentication actor,@PathVariable String username,
                                         @RequestBody ProfilePhotoConsentInput input) {
        if (!admin(actor)) throw AgentErrors.forbidden("Only Company Admin can provide admin consent.");
        return portfolio.consentProfilePhoto(username,input.approved());
    }

    private boolean owner(Authentication actor) {
        return actor.getAuthorities().stream().anyMatch(role -> role.getAuthority().equals("ROLE_OWNER"));
    }

    private boolean admin(Authentication actor) {
        return actor.getAuthorities().stream().anyMatch(role -> role.getAuthority().equals("ROLE_COMPANY_ADMIN"));
    }
}
