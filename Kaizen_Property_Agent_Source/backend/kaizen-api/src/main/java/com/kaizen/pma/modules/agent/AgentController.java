package com.kaizen.pma.modules.agent;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.PositiveOrZero;
import org.springframework.context.annotation.Profile;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import java.security.Principal;
import java.util.List;
import java.util.UUID;
import static com.kaizen.pma.modules.agent.AgentModels.*;

@RestController
@RequestMapping("/api/v1/agent")
@Tag(name="Property Agent")
@Profile("demo")
class AgentController {
    private final AgentStore store;
    private final PortfolioService portfolio;
    private final WorkflowService workflow;
    private final AgentAssistant assistant;

    AgentController(AgentStore store, PortfolioService portfolio, WorkflowService workflow, AgentAssistant assistant) {
        this.store=store;
        this.portfolio=portfolio;
        this.workflow=workflow;
        this.assistant=assistant;
    }

    @GetMapping("/me") Me me(Principal principal) { return portfolio.me(principal.getName()); }
    @GetMapping("/dashboard") Dashboard dashboard(Principal principal) { return portfolio.dashboard(principal.getName()); }
    @GetMapping("/brokers") List<Broker> brokers(Principal principal) { return portfolio.brokers(principal.getName()); }
    @PutMapping("/licences/{market}")
    Licence submitLicence(Principal principal, @PathVariable Market market, @Valid @RequestBody LicenceInput input) {
        return portfolio.submitLicence(principal.getName(),market,input);
    }

    @GetMapping("/properties") List<Property> properties(Principal principal) { return store.properties(principal.getName()); }
    @GetMapping("/properties/{id}") Property property(Principal principal, @PathVariable UUID id) {
        return store.property(principal.getName(),id);
    }
    @PostMapping("/properties") @ResponseStatus(HttpStatus.CREATED)
    Property createProperty(Principal principal, @Valid @RequestBody PropertyInput input) {
        return portfolio.create(principal.getName(),input);
    }
    @GetMapping("/units") List<Unit> units(Principal principal) { return store.units(principal.getName()); }
    @PostMapping("/properties/{id}/units") @ResponseStatus(HttpStatus.CREATED)
    Unit createUnit(Principal principal, @PathVariable UUID id, @Valid @RequestBody UnitInput input) {
        return portfolio.createUnit(principal.getName(),id,input);
    }
    @PutMapping("/properties/{propertyId}/units/{unitId}/readiness")
    Unit readiness(Principal principal, @PathVariable UUID propertyId, @PathVariable UUID unitId,
                   @Valid @RequestBody ReadinessInput input) {
        return portfolio.readiness(principal.getName(),propertyId,unitId,input);
    }
    @PutMapping("/properties/{id}/saved") @ResponseStatus(HttpStatus.NO_CONTENT)
    void save(Principal principal, @PathVariable UUID id, @Valid @RequestBody SavedInput input) {
        portfolio.save(principal.getName(),id,input.saved());
    }

    @GetMapping("/work") List<Work> work(Principal principal) { return store.work(principal.getName()); }
    @PostMapping("/work/{kind}") @ResponseStatus(HttpStatus.CREATED)
    Work createWork(Principal principal, @PathVariable Kind kind, @Valid @RequestBody WorkInput input) {
        return workflow.create(principal.getName(),kind,input);
    }
    @PutMapping("/work/{id}/status")
    Work move(Principal principal, @PathVariable UUID id, @Valid @RequestBody Transition input) {
        return workflow.move(principal.getName(),id,input);
    }
    @GetMapping("/work/{id}/history")
    List<Audit> history(Principal principal,@PathVariable UUID id) {
        Work row = store.workForAgent(principal.getName(),id);
        return store.jdbc().sql("""
            select actor,action,created_at from pa_audit where property_id=:property and target_id=:id order by id desc
            """).param("property",row.propertyId()).param("id",id).query(Audit.class).list();
    }

    @GetMapping("/notifications") List<Notice> notifications(Principal principal) {
        return portfolio.notices(principal.getName());
    }
    @PutMapping("/notifications/{id}/{version}") @ResponseStatus(HttpStatus.NO_CONTENT)
    void markRead(Principal principal, @PathVariable UUID id, @PathVariable @PositiveOrZero int version) {
        portfolio.markRead(principal.getName(),id,version);
    }
    @PostMapping("/assistant/draft")
    @Operation(summary="Preview a draft grounded in a scoped property, unit or work record")
    Draft draft(Principal principal,@Valid @RequestBody DraftInput input) {
        return assistant.draft(principal.getName(),input);
    }
}
