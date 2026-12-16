package com.kaizen.pma.modules.agent;

import org.springframework.context.annotation.Profile;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import static com.kaizen.pma.modules.agent.AgentModels.*;
import static com.kaizen.pma.modules.agent.AgentErrors.*;

@Service
@Profile("demo")
class WorkflowService {
    private static final Map<Kind,String> AGENT_CREATES = Map.of(
        Kind.LISTING,"DRAFT", Kind.ENQUIRY,"NEW", Kind.VIEWING,"SCHEDULED", Kind.OFFER,"DRAFT",
        Kind.ONBOARDING,"IN_PREPARATION", Kind.DOCUMENT,"REFERENCE", Kind.COMPLIANCE,"SUBMITTED"
    );
    private static final Map<Kind,Map<String,Set<String>>> AGENT_MOVES = Map.of(
        Kind.MANDATE, Map.of("OFFERED",Set.of("ACTIVE","DECLINED")),
        Kind.LISTING, Map.of("DRAFT",Set.of("IN_REVIEW","WITHDRAWN"),"RETURNED",Set.of("IN_REVIEW","WITHDRAWN"),
            "IN_REVIEW",Set.of("WITHDRAWN"),"PUBLISHED",Set.of("WITHDRAWN")),
        Kind.ENQUIRY, Map.of("NEW",Set.of("QUALIFIED","LOST"),"QUALIFIED",Set.of("LOST","CLOSED")),
        Kind.VIEWING, Map.of("SCHEDULED",Set.of("COMPLETED","NO_SHOW","CANCELLED")),
        Kind.OFFER, Map.of("DRAFT",Set.of("SUBMITTED","WITHDRAWN"),"SUBMITTED",Set.of("WITHDRAWN")),
        Kind.ONBOARDING, Map.of("IN_PREPARATION",Set.of("READY_FOR_LEASING","CANCELLED"))
    );
    private final AgentStore store;

    WorkflowService(AgentStore store) {
        this.store = store;
    }

    @Transactional
    Work create(String actor, Kind kind, WorkInput input) {
        Property property = store.property(actor, input.propertyId());
        String initial = AGENT_CREATES.get(kind);
        if (initial == null) throw forbidden("This register is owned by another Kaizen module.");
        if (Set.of(Kind.LISTING,Kind.OFFER,Kind.ONBOARDING,Kind.COMPLIANCE).contains(kind)) {
            store.requireLicence(actor, property.market());
        }

        boolean leasing = Set.of(Kind.LISTING,Kind.ENQUIRY,Kind.VIEWING,Kind.OFFER,Kind.ONBOARDING).contains(kind);
        Unit unit = input.unitId() == null ? null : store.unit(property.id(), input.unitId(), false);
        if (leasing && unit == null) throw invalid("Select a unit.");
        if (leasing && property.purpose() != Purpose.RENT) throw invalid("The local leasing pipeline supports rental units.");
        if (leasing && !"VACANT".equals(unit.occupancy())) throw conflict("Select a vacant unit.");
        if (kind == Kind.VIEWING && (input.appointmentAt() == null || input.appointmentAt().isBefore(OffsetDateTime.now()))) {
            throw invalid("Choose a future viewing date and time.");
        }
        if (kind == Kind.OFFER && (input.amount() == null || !current(input.dueOn()))) {
            throw invalid("Provide an offer amount and a current or future validity date.");
        }
        if (input.amount() != null && kind != Kind.OFFER) throw invalid("Amount is supported only on offers.");
        if (input.appointmentAt() != null && kind != Kind.VIEWING) throw invalid("Appointment is supported only on viewings.");
        if (kind == Kind.COMPLIANCE && (input.source() == null || input.source().isBlank() || !current(input.dueOn()))) {
            throw invalid("Enter a reference and a current or future expiry date.");
        }
        verifyParent(actor, kind, input);
        return insert(actor, kind, initial, input);
    }

    private void verifyParent(String actor, Kind kind, WorkInput input) {
        Kind parentKind = switch (kind) {
            case VIEWING, OFFER -> Kind.ENQUIRY;
            case ONBOARDING -> Kind.OFFER;
            default -> null;
        };
        if (parentKind == null) {
            if (input.parentId() != null) throw invalid("A parent is not supported for this record.");
            return;
        }
        if (input.parentId() == null) throw invalid("Select a related " + parentKind.name().toLowerCase(java.util.Locale.ROOT) + ".");
        Work parent = store.workForAgent(actor, input.parentId());
        if (parent.kind()!=parentKind || !parent.propertyId().equals(input.propertyId()) || !parent.unitId().equals(input.unitId())) {
            throw invalid("The related record must be for the same unit and workflow.");
        }
        if (parentKind == Kind.ENQUIRY && !parent.status().equals("QUALIFIED")) throw conflict("Qualify the enquiry first.");
        if (parentKind == Kind.OFFER && (!parent.status().equals("ACCEPTED") || !current(parent.dueOn()))) {
            throw conflict("The owner must accept an in-date offer first.");
        }
    }

    @Transactional
    Work offerMandate(String actor, WorkInput input) {
        String assignee = store.jdbc().sql("""
            select agent_username from pa_property where id=:id and owner_username=:actor and company_id='kaizen-demo'
            """).param("id", input.propertyId()).param("actor", actor).query(String.class).optional()
            .orElseThrow(AgentErrors::missing);
        if (input.unitId()!=null || input.parentId()!=null || input.amount()!=null || input.appointmentAt()!=null
                || !current(input.dueOn())) throw invalid("Provide property-level instructions and a valid expiry date.");
        Work saved = insert(actor, Kind.MANDATE, "OFFERED", input);
        return store.workForAgent(assignee, saved.id());
    }

    private Work insert(String actor, Kind kind, String initial, WorkInput input) {
        UUID id = UUID.randomUUID();
        LocalDate due = input.appointmentAt() == null ? input.dueOn()
            : input.appointmentAt().withOffsetSameInstant(ZoneOffset.UTC).toLocalDate();
        store.jdbc().sql("""
            insert into pa_work(id,property_id,unit_id,kind,title,note,status,due_on,appointment_at,amount,source,parent_id)
            values(:id,:property,:unit,:kind,:title,:note,:status,:due,:appointment,:amount,:source,:parent)
            """).param("id", id).param("property", input.propertyId()).param("unit", input.unitId())
            .param("kind", kind.name()).param("title", input.title().strip()).param("note", input.note()==null ? "" : input.note().strip())
            .param("status", initial).param("due", due).param("appointment", input.appointmentAt())
            .param("amount", input.amount()).param("source", input.source()).param("parent", input.parentId()).update();
        store.audit(input.propertyId(),id,actor,kind.name()+"_"+initial);
        return store.jdbc().sql(AgentStore.WORK_COLUMNS+" where w.id=:id").param("id",id).query(Work.class).single();
    }

    @Transactional
    Work move(String actor, UUID id, Transition input) {
        Work row = store.workForAgent(actor, id);
        Property property = store.property(actor,row.propertyId());
        if (!AGENT_MOVES.getOrDefault(row.kind(),Map.of()).getOrDefault(row.status(),Set.of()).contains(input.status())) {
            throw forbidden("This transition is unavailable to a Property Agent.");
        }
        if (Set.of("ACTIVE","IN_REVIEW","SUBMITTED","READY_FOR_LEASING").contains(input.status())) {
            store.requireLicence(actor,property.market());
        }
        if (row.kind()==Kind.MANDATE && input.status().equals("ACTIVE") && !current(row.dueOn())) {
            throw conflict("The owner mandate has expired.");
        }
        if (row.kind()==Kind.LISTING && input.status().equals("IN_REVIEW")) guardListing(row);
        if (row.kind()==Kind.OFFER && input.status().equals("SUBMITTED") && !current(row.dueOn())) {
            throw conflict("The offer has expired.");
        }
        if (row.kind()==Kind.ONBOARDING && input.status().equals("READY_FOR_LEASING")) {
            Work offer = store.workForAgent(actor, row.parentId());
            if (!offer.status().equals("ACCEPTED") || !current(offer.dueOn())) throw conflict("The accepted offer has changed or expired.");
        }
        return apply(actor,row,input);
    }

    @Transactional
    Work review(String actor, boolean owner, UUID id, Transition input) {
        Work row = store.workForReviewer(actor, owner, id);
        String next = input.status();
        boolean valid = owner
            ? row.kind()==Kind.OFFER && ((row.status().equals("SUBMITTED") && Set.of("ACCEPTED","REJECTED").contains(next))
                || (row.status().equals("ACCEPTED") && next.equals("RELEASED")))
              || row.kind()==Kind.MANDATE && Set.of("ACTIVE","OFFERED").contains(row.status()) && next.equals("REVOKED")
            : row.kind()==Kind.LISTING && row.status().equals("IN_REVIEW") && Set.of("PUBLISHED","RETURNED").contains(next)
              || row.kind()==Kind.COMPLIANCE && row.status().equals("SUBMITTED") && Set.of("VERIFIED","REJECTED").contains(next);
        if (!valid) throw forbidden("This review action is unavailable to your role.");
        if (next.equals("PUBLISHED") || next.equals("ACCEPTED")) {
            String agent = store.jdbc().sql("select agent_username from pa_property where id=:id")
                .param("id",row.propertyId()).query(String.class).single();
            store.requireLicence(agent, "QAR".equals(row.currency()) ? Market.QATAR : Market.DUBAI);
        }
        if (next.equals("PUBLISHED")) guardListing(row);
        if (next.equals("ACCEPTED")) {
            Unit unit = store.unit(row.propertyId(), row.unitId(), true);
            if (!current(row.dueOn()) || !ready(unit)) throw conflict("An in-date offer and a ready, vacant unit are required.");
            requireMandate(row.propertyId());
        }
        if (next.equals("VERIFIED") && !current(row.dueOn())) throw conflict("This reference has expired.");
        if (next.equals("REVOKED")) {
            // Serialize against new publication/acceptance and remove active local publication.
            lockProperty(row.propertyId());
            var withdrawn = store.jdbc().sql("""
                update pa_work set status='WITHDRAWN',version=version+1,updated_at=now()
                 where property_id=:id and kind='LISTING' and status='PUBLISHED'
                 returning id
                """).param("id",row.propertyId()).query(UUID.class).list();
            withdrawn.forEach(item -> store.audit(row.propertyId(),item,actor,"LISTING_WITHDRAWN_MANDATE_REVOKED"));
        }
        return apply(actor,row,input);
    }

    private Work apply(String actor, Work row, Transition input) {
        try {
            int changed = store.jdbc().sql("""
                update pa_work set status=:status,version=version+1,updated_at=now()
                 where id=:id and version=:version
                """).param("status",input.status()).param("id",row.id()).param("version",input.version()).update();
            if (changed==0 || row.version()!=input.version()) throw conflict("Record changed. Reload before retrying.");
        } catch (DuplicateKeyException ex) {
            throw conflict("This unit already has an accepted offer or a published listing.");
        }
        store.audit(row.propertyId(),row.id(),actor,row.kind().name()+"_"+input.status());
        return store.jdbc().sql(AgentStore.WORK_COLUMNS+" where w.id=:id").param("id",row.id()).query(Work.class).single();
    }

    private void guardListing(Work row) {
        if (!ready(store.unit(row.propertyId(),row.unitId(),true))) {
            throw conflict("Cleaning, MEP and inspection must be complete on a vacant unit.");
        }
        requireMandate(row.propertyId());
        boolean verified = store.jdbc().sql("""
            select exists(select 1 from pa_work where property_id=:id
                and kind='COMPLIANCE' and status='VERIFIED' and due_on>=current_date
                and (unit_id is null or unit_id=:unit))
            """).param("id",row.propertyId()).param("unit",row.unitId()).query(Boolean.class).single();
        if (!verified) throw conflict("A current, verified advertisement reference is required.");
    }

    private void requireMandate(UUID propertyId) {
        lockProperty(propertyId);
        boolean mandate = store.jdbc().sql("""
            select exists(select 1 from pa_work where property_id=:id
                and kind='MANDATE' and status='ACTIVE' and due_on>=current_date)
            """).param("id",propertyId).query(Boolean.class).single();
        if (!mandate) throw conflict("An active owner mandate is required.");
    }

    private void lockProperty(UUID propertyId) {
        store.jdbc().sql("select id from pa_property where id=:id for no key update")
            .param("id",propertyId).query(UUID.class).single();
    }

    private static boolean current(LocalDate date) {
        return date!=null && !date.isBefore(LocalDate.now(ZoneOffset.UTC));
    }

    private static boolean ready(Unit unit) {
        return unit.occupancy().equals("VACANT") && unit.cleaning() && unit.mep() && unit.inspection();
    }
}
