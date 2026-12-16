package com.kaizen.pma.modules.agent;

import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.context.annotation.Profile;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.util.UUID;
import static com.kaizen.pma.modules.agent.AgentModels.*;

@RestController
@RequestMapping("/api/v1/agent-review")
@Profile("demo")
@Tag(name="Local owner and administrator fixtures")
class DemoReviewController {
    private final AgentStore store;
    private final PortfolioService portfolio;
    private final WorkflowService workflow;

    DemoReviewController(AgentStore store,PortfolioService portfolio,WorkflowService workflow) {
        this.store=store;
        this.portfolio=portfolio;
        this.workflow=workflow;
    }

    @GetMapping("/work/{id}") Work inspect(Authentication actor,@PathVariable UUID id) {
        return store.workForReviewer(actor.getName(),owner(actor),id);
    }
    @PutMapping("/work/{id}/status")
    Work review(Authentication actor,@PathVariable UUID id,@Valid @RequestBody Transition input) {
        return workflow.review(actor.getName(),owner(actor),id,input);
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

    private boolean owner(Authentication actor) {
        return actor.getAuthorities().stream().anyMatch(role -> role.getAuthority().equals("ROLE_OWNER"));
    }
}
